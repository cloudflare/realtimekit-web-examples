import { AudioDenoiser } from 'https://cdn.jsdelivr.net/npm/longpipe@0.0.27/audio/+esm';

// Runs the microphone through Longpipe's noise removal and publishes the result
// with meeting.self.enableAudio(track).
export function createAudioEffects(meeting) {
  let denoise = false;
  let denoiser;
  let micTrack;
  let denoisedTrack;
  let publishing = false;
  let applyAgain = false;

  function stopDenoiser() {
    denoiser?.destroy();
    micTrack?.stop();
    denoiser = undefined;
    micTrack = undefined;
    denoisedTrack = undefined;
  }

  async function applyEffects() {
    // audioUpdate is emitted while the SDK is still inside enableAudio/disableAudio.
    // Wait for that call to finish before calling them again.
    await new Promise((resolve) => setTimeout(resolve));

    // Do not start a second track swap while one is running
    if (publishing) {
      applyAgain = true;
      return;
    }

    await syncAudioTrack();

    // A toggle or audioUpdate arrived during the track swap: check the result once more
    if (applyAgain) {
      applyAgain = false;
      await applyEffects();
    }
  }

  async function syncAudioTrack() {
    const { audioEnabled, rawAudioTrack, audioTrack } = meeting.self;

    if (!audioEnabled) {
      stopDenoiser();
      return;
    }

    if (!denoise) {
      if (!denoisedTrack || audioTrack !== denoisedTrack) return;

      // Noise removal was turned off: go back to the SDK's own microphone track
      publishing = true;
      try {
        await meeting.self.disableAudio();
        stopDenoiser();
        await meeting.self.enableAudio();
      } finally {
        publishing = false;
      }
      return;
    }

    // Noise removal is already applied
    if (audioTrack === denoisedTrack) return;

    // audioTrack is the raw microphone track: run it through Longpipe.
    // Longpipe reads from a clone, because enableAudio(track) below stops the SDK's own microphone track.
    stopDenoiser();
    const currentMicTrack = rawAudioTrack.clone();
    const currentDenoiser = new AudioDenoiser(currentMicTrack, {
      onError: (message) => console.warn('[longpipe audio]', message),
    });
    denoiser = currentDenoiser;
    micTrack = currentMicTrack;
    denoisedTrack = currentDenoiser.outputTrack;

    console.log('[longpipe audio] denoising', await currentDenoiser.ready);
    // Stop if noise removal was turned off, or the microphone changed, while the model was loading
    if (denoiser !== currentDenoiser) return;
    if (!denoise) {
      stopDenoiser();
      return;
    }

    // enableAudio(track) does nothing while audio is already enabled,
    // so turn audio off first and then turn it on with the Longpipe track.
    publishing = true;
    try {
      await meeting.self.disableAudio();
      await meeting.self.enableAudio(denoisedTrack);
    } finally {
      publishing = false;
    }
    if (!meeting.self.audioEnabled) stopDenoiser();
  }

  meeting.self.on('audioUpdate', () => {
    applyEffects().catch((e) => {
      console.warn('Could not apply audio effects', e);
    });
  });

  return {
    getDenoise: () => denoise,
    async setDenoise(newDenoise) {
      denoise = newDenoise;
      await applyEffects();
    },
  };
}
