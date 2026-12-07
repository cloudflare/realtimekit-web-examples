import { EffectsPipeline } from 'https://cdn.jsdelivr.net/npm/longpipe@0.0.27/+esm';

// Runs the camera through Longpipe and publishes the result with meeting.self.enableVideo(track).
// background: 'none' | 'blur' | image URL
// touchup: { enabled, strength } where strength is 0 to 1
// reframe: true keeps the subject framed automatically
export function createVideoEffects(meeting) {
  let background = 'none';
  let touchup = { enabled: false, strength: 0.6 };
  let reframe = false;
  let pipeline;
  let cameraTrack;
  let longpipeTrack;
  let publishing = false;

  function stopEffects() {
    pipeline?.destroy();
    cameraTrack?.stop();
    pipeline = undefined;
    cameraTrack = undefined;
    longpipeTrack = undefined;
  }

  async function applyEffects() {
    // Ignore the videoUpdate events caused by our own disableVideo/enableVideo below
    if (publishing) return;

    const { videoEnabled, rawVideoTrack, videoTrack } = meeting.self;

    if (!videoEnabled) {
      stopEffects();
      return;
    }

    // Longpipe is already applied
    if (videoTrack === longpipeTrack) return;

    // videoTrack is the raw camera track: run it through Longpipe.
    // Longpipe reads from a clone, because disableVideo() below stops the SDK's own camera track.
    stopEffects();
    const currentCameraTrack = rawVideoTrack.clone();
    const currentPipeline = new EffectsPipeline(
      new MediaStream([currentCameraTrack]),
      {
        background,
        reframe,
        ...(touchup.enabled && { touchup: { strength: touchup.strength } }),
        onError: (e) => console.warn('[longpipe]', e.type, e.message),
      }
    );
    pipeline = currentPipeline;
    cameraTrack = currentCameraTrack;
    longpipeTrack = currentPipeline.stream.getVideoTracks()[0];

    try {
      console.log('[longpipe] ready', await currentPipeline.ready);
    } catch (e) {
      console.warn('[longpipe] failed to start', e);
      // Keep the SDK's own camera track instead of publishing a failed pipeline
      if (pipeline === currentPipeline) stopEffects();
      return;
    }
    if (pipeline !== currentPipeline) return;

    // enableVideo(track) does nothing while video is already enabled,
    // so turn video off first and then turn it on with the Longpipe track.
    publishing = true;
    try {
      await meeting.self.disableVideo();
      await meeting.self.enableVideo(longpipeTrack);
    } finally {
      publishing = false;
    }
    if (!meeting.self.videoEnabled) stopEffects();
  }

  meeting.self.on('videoUpdate', applyEffects);

  // The camera is already acquired during init, before the listener was attached
  applyEffects();

  return {
    getBackground: () => background,
    async setBackground(newBackground) {
      background = newBackground;
      await pipeline?.setBackground(newBackground);
    },
    getTouchup: () => touchup,
    async setTouchup(newTouchup) {
      touchup = { ...touchup, ...newTouchup };
      await pipeline?.setTouchup(
        touchup.enabled ? { strength: touchup.strength } : null
      );
    },
    getReframe: () => reframe,
    async setReframe(newReframe) {
      reframe = newReframe;
      await pipeline?.setReframe(newReframe ? true : null);
    },
  };
}
