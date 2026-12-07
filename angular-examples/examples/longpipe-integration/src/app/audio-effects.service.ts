import { Injectable } from '@angular/core';
import type { OnDestroy } from '@angular/core';
import type RealtimeKitClient from '@cloudflare/realtimekit';
import { AudioDenoiser } from 'longpipe/audio';

// Runs the microphone through Longpipe's noise removal and publishes the result
// with meeting.self.enableAudio(track).
@Injectable({ providedIn: 'root' })
export class AudioEffectsService implements OnDestroy {
  private meeting: RealtimeKitClient | undefined;
  private denoiser: AudioDenoiser | undefined;
  private micTrack: MediaStreamTrack | undefined;
  private denoisedTrack: MediaStreamTrack | undefined;
  private publishing = false;
  private applyAgain = false;

  denoise = false;

  start(meeting: RealtimeKitClient): void {
    this.stop();
    this.meeting = meeting;
    meeting.self.on('audioUpdate', this.handleAudioUpdate);
  }

  stop(): void {
    this.meeting?.self.removeListener('audioUpdate', this.handleAudioUpdate);
    this.meeting = undefined;
    this.stopDenoiser();
  }

  async setDenoise(denoise: boolean): Promise<void> {
    this.denoise = denoise;
    await this.applyEffects();
  }

  ngOnDestroy(): void {
    this.stop();
  }

  private readonly handleAudioUpdate = (): void => {
    this.applyEffects().catch((cause: unknown) => {
      console.warn('Could not apply audio effects', cause);
    });
  };

  private stopDenoiser(): void {
    this.denoiser?.destroy();
    this.micTrack?.stop();
    this.denoiser = undefined;
    this.micTrack = undefined;
    this.denoisedTrack = undefined;
  }

  private async applyEffects(): Promise<void> {
    // audioUpdate is emitted while the SDK is still inside enableAudio/disableAudio.
    // Wait for that call to finish before calling them again.
    await new Promise((resolve) => setTimeout(resolve));

    // Do not start a second track swap while one is running
    if (this.publishing) {
      this.applyAgain = true;
      return;
    }

    await this.syncAudioTrack();

    // A toggle or audioUpdate arrived during the track swap: check the result once more
    if (this.applyAgain) {
      this.applyAgain = false;
      await this.applyEffects();
    }
  }

  private async syncAudioTrack(): Promise<void> {
    const meeting = this.meeting;
    if (!meeting) return;

    const { audioEnabled, rawAudioTrack, audioTrack } = meeting.self;

    if (!audioEnabled) {
      this.stopDenoiser();
      return;
    }

    if (!this.denoise) {
      if (!this.denoisedTrack || audioTrack !== this.denoisedTrack) return;

      // Noise removal was turned off: go back to the SDK's own microphone track
      this.publishing = true;
      try {
        await meeting.self.disableAudio();
        this.stopDenoiser();
        await meeting.self.enableAudio();
      } finally {
        this.publishing = false;
      }
      return;
    }

    // Noise removal is already applied
    if (audioTrack === this.denoisedTrack) return;

    // audioTrack is the raw microphone track: run it through Longpipe.
    // Longpipe reads from a clone, because enableAudio(track) below stops the SDK's own microphone track.
    this.stopDenoiser();
    const micTrack = rawAudioTrack.clone();
    const denoiser = new AudioDenoiser(micTrack, {
      onError: (message) => console.warn('[longpipe audio]', message),
    });
    const denoisedTrack = denoiser.outputTrack;
    this.denoiser = denoiser;
    this.micTrack = micTrack;
    this.denoisedTrack = denoisedTrack;

    await denoiser.ready;
    // Stop if noise removal was turned off, or the microphone changed, while the model was loading
    if (this.denoiser !== denoiser) return;
    if (!this.denoise) {
      this.stopDenoiser();
      return;
    }

    // enableAudio(track) does nothing while audio is already enabled,
    // so turn audio off first and then turn it on with the Longpipe track.
    this.publishing = true;
    try {
      await meeting.self.disableAudio();
      await meeting.self.enableAudio(denoisedTrack);
    } finally {
      this.publishing = false;
    }
    if (!meeting.self.audioEnabled) this.stopDenoiser();
  }
}
