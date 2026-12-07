import { Injectable } from '@angular/core';
import type { OnDestroy } from '@angular/core';
import type RealtimeKitClient from '@cloudflare/realtimekit';
import { EffectsPipeline } from 'longpipe';

/** 'none', 'blur', or the URL of a background image. */
export type VideoBackground = string;

/** Skin smoothing. `strength` is 0 to 1. */
export interface Touchup {
  enabled: boolean;
  strength: number;
}

// Runs the camera through Longpipe and publishes the result with
// meeting.self.enableVideo(track).
@Injectable({ providedIn: 'root' })
export class VideoEffectsService implements OnDestroy {
  private meeting: RealtimeKitClient | undefined;
  private pipeline: EffectsPipeline | undefined;
  private cameraTrack: MediaStreamTrack | undefined;
  private longpipeTrack: MediaStreamTrack | undefined;
  private publishing = false;

  background: VideoBackground = 'none';
  touchup: Touchup = { enabled: false, strength: 0.6 };
  /** Keeps the subject framed automatically. */
  reframe = false;

  start(meeting: RealtimeKitClient): void {
    this.stop();
    this.meeting = meeting;
    meeting.self.on('videoUpdate', this.handleVideoUpdate);
    // The camera is already acquired during init, before the listener was attached
    this.handleVideoUpdate();
  }

  stop(): void {
    this.meeting?.self.removeListener('videoUpdate', this.handleVideoUpdate);
    this.meeting = undefined;
    this.stopEffects();
  }

  async setBackground(background: VideoBackground): Promise<void> {
    this.background = background;
    await this.pipeline?.setBackground(background);
  }

  async setTouchup(changes: Partial<Touchup>): Promise<void> {
    this.touchup = { ...this.touchup, ...changes };
    await this.pipeline?.setTouchup(
      this.touchup.enabled ? { strength: this.touchup.strength } : null
    );
  }

  async setReframe(reframe: boolean): Promise<void> {
    this.reframe = reframe;
    await this.pipeline?.setReframe(reframe ? true : null);
  }

  ngOnDestroy(): void {
    this.stop();
  }

  private readonly handleVideoUpdate = (): void => {
    this.applyEffects().catch((cause: unknown) => {
      console.warn('Could not apply video effects', cause);
    });
  };

  private stopEffects(): void {
    this.pipeline?.destroy();
    this.cameraTrack?.stop();
    this.pipeline = undefined;
    this.cameraTrack = undefined;
    this.longpipeTrack = undefined;
  }

  private async applyEffects(): Promise<void> {
    const meeting = this.meeting;
    // Ignore the videoUpdate events caused by our own disableVideo/enableVideo below
    if (!meeting || this.publishing) return;

    const { videoEnabled, rawVideoTrack, videoTrack } = meeting.self;

    if (!videoEnabled) {
      this.stopEffects();
      return;
    }

    // Longpipe is already applied
    if (videoTrack === this.longpipeTrack) return;

    // videoTrack is the raw camera track: run it through Longpipe.
    // Longpipe reads from a clone, because disableVideo() below stops the SDK's own camera track.
    this.stopEffects();
    const cameraTrack = rawVideoTrack.clone();
    const pipeline = new EffectsPipeline(new MediaStream([cameraTrack]), {
      background: this.background,
      reframe: this.reframe,
      ...(this.touchup.enabled && {
        touchup: { strength: this.touchup.strength },
      }),
      onError: (error) => console.warn('[longpipe]', error.type, error.message),
    });
    const longpipeTrack = pipeline.stream.getVideoTracks()[0];
    this.pipeline = pipeline;
    this.cameraTrack = cameraTrack;
    this.longpipeTrack = longpipeTrack;

    try {
      await pipeline.ready;
    } catch (cause) {
      console.warn('[longpipe] failed to start', cause);
      // Keep the SDK's own camera track instead of publishing a failed pipeline
      if (this.pipeline === pipeline) this.stopEffects();
      return;
    }
    if (this.pipeline !== pipeline) return;

    // enableVideo(track) does nothing while video is already enabled,
    // so turn video off first and then turn it on with the Longpipe track.
    this.publishing = true;
    try {
      await meeting.self.disableVideo();
      await meeting.self.enableVideo(longpipeTrack);
    } finally {
      this.publishing = false;
    }
    if (!meeting.self.videoEnabled) this.stopEffects();
  }
}
