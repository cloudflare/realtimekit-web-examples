import { useCallback, useEffect, useRef, useState } from 'react';
import type RealtimeKitClient from '@cloudflare/realtimekit';
import { EffectsPipeline } from 'longpipe';

/** 'none', 'blur', or the URL of a background image. */
export type VideoBackground = string;

/** Skin smoothing. `strength` is 0 to 1. */
export interface Touchup {
  enabled: boolean;
  strength: number;
}

interface VideoSettings {
  background: VideoBackground;
  touchup: Touchup;
  /** Keeps the subject framed automatically. */
  reframe: boolean;
}

const getTouchupOptions = ({ enabled, strength }: Touchup) =>
  enabled ? { strength } : null;

// Runs the camera through Longpipe and publishes the result with
// meeting.self.enableVideo(track).
export function useVideoEffects(meeting: RealtimeKitClient | undefined) {
  const [settings, setSettings] = useState<VideoSettings>({
    background: 'none',
    touchup: { enabled: false, strength: 0.6 },
    reframe: false,
  });
  const settingsRef = useRef(settings);
  const pipelineRef = useRef<EffectsPipeline>();

  useEffect(() => {
    if (!meeting) return;

    let cameraTrack: MediaStreamTrack | undefined;
    let longpipeTrack: MediaStreamTrack | undefined;
    let publishing = false;

    const stopEffects = () => {
      pipelineRef.current?.destroy();
      cameraTrack?.stop();
      pipelineRef.current = undefined;
      cameraTrack = undefined;
      longpipeTrack = undefined;
    };

    const applyEffects = async () => {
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
      const { background, touchup, reframe } = settingsRef.current;
      const currentCameraTrack = rawVideoTrack.clone();
      const currentPipeline = new EffectsPipeline(
        new MediaStream([currentCameraTrack]),
        {
          background,
          reframe,
          ...(touchup.enabled && { touchup: { strength: touchup.strength } }),
          onError: (error) =>
            console.warn('[longpipe]', error.type, error.message),
        }
      );
      pipelineRef.current = currentPipeline;
      cameraTrack = currentCameraTrack;
      longpipeTrack = currentPipeline.stream.getVideoTracks()[0];

      try {
        await currentPipeline.ready;
      } catch (cause) {
        console.warn('[longpipe] failed to start', cause);
        // Keep the SDK's own camera track instead of publishing a failed pipeline
        if (pipelineRef.current === currentPipeline) stopEffects();
        return;
      }
      if (pipelineRef.current !== currentPipeline) return;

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
    };

    const handleVideoUpdate = () => {
      applyEffects().catch((cause: unknown) => {
        console.warn('Could not apply video effects', cause);
      });
    };

    meeting.self.on('videoUpdate', handleVideoUpdate);
    // The camera is already acquired during init, before the listener was attached
    handleVideoUpdate();

    return () => {
      meeting.self.removeListener('videoUpdate', handleVideoUpdate);
      stopEffects();
    };
  }, [meeting]);

  const updateSettings = useCallback((changes: Partial<VideoSettings>) => {
    settingsRef.current = { ...settingsRef.current, ...changes };
    setSettings(settingsRef.current);
    return settingsRef.current;
  }, []);

  const setBackground = useCallback(
    async (background: VideoBackground) => {
      updateSettings({ background });
      await pipelineRef.current?.setBackground(background);
    },
    [updateSettings]
  );

  const setTouchup = useCallback(
    async (changes: Partial<Touchup>) => {
      const { touchup } = updateSettings({
        touchup: { ...settingsRef.current.touchup, ...changes },
      });
      await pipelineRef.current?.setTouchup(getTouchupOptions(touchup));
    },
    [updateSettings]
  );

  const setReframe = useCallback(
    async (reframe: boolean) => {
      updateSettings({ reframe });
      await pipelineRef.current?.setReframe(reframe ? true : null);
    },
    [updateSettings]
  );

  return { ...settings, setBackground, setTouchup, setReframe };
}

export type VideoEffects = ReturnType<typeof useVideoEffects>;
