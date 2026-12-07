import { useCallback, useEffect, useRef, useState } from 'react';
import type RealtimeKitClient from '@cloudflare/realtimekit';
import { AudioDenoiser } from 'longpipe/audio';

// Runs the microphone through Longpipe's noise removal and publishes the result
// with meeting.self.enableAudio(track).
export function useAudioEffects(meeting: RealtimeKitClient | undefined) {
  const [denoise, setDenoiseState] = useState(false);
  const denoiseRef = useRef(denoise);
  const applyEffectsRef = useRef<() => Promise<void>>();

  useEffect(() => {
    if (!meeting) return;

    let denoiser: AudioDenoiser | undefined;
    let micTrack: MediaStreamTrack | undefined;
    let denoisedTrack: MediaStreamTrack | undefined;
    let publishing = false;
    let applyAgain = false;

    const stopDenoiser = () => {
      denoiser?.destroy();
      micTrack?.stop();
      denoiser = undefined;
      micTrack = undefined;
      denoisedTrack = undefined;
    };

    const syncAudioTrack = async () => {
      const { audioEnabled, rawAudioTrack, audioTrack } = meeting.self;

      if (!audioEnabled) {
        stopDenoiser();
        return;
      }

      if (!denoiseRef.current) {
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

      await currentDenoiser.ready;
      // Stop if noise removal was turned off, or the microphone changed, while the model was loading
      if (denoiser !== currentDenoiser) return;
      if (!denoiseRef.current) {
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
    };

    const applyEffects = async (): Promise<void> => {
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
    };

    const handleAudioUpdate = () => {
      applyEffects().catch((cause: unknown) => {
        console.warn('Could not apply audio effects', cause);
      });
    };

    applyEffectsRef.current = applyEffects;
    meeting.self.on('audioUpdate', handleAudioUpdate);

    return () => {
      meeting.self.removeListener('audioUpdate', handleAudioUpdate);
      applyEffectsRef.current = undefined;
      stopDenoiser();
    };
  }, [meeting]);

  const setDenoise = useCallback(async (newDenoise: boolean) => {
    denoiseRef.current = newDenoise;
    setDenoiseState(newDenoise);
    await applyEffectsRef.current?.();
  }, []);

  return { denoise, setDenoise };
}

export type AudioEffects = ReturnType<typeof useAudioEffects>;
