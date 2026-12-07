import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  ElementRef,
  EventEmitter,
  Input,
  NgZone,
  Output,
  ViewChild,
} from '@angular/core';
import type { AfterViewInit, OnChanges, OnDestroy } from '@angular/core';
import type RealtimeKitClient from '@cloudflare/realtimekit';
import { AudioEffectsService } from './audio-effects.service';
import { getAudioAccessMessage, getVideoAccessMessage } from './media-access';
import { VideoEffectsService } from './video-effects.service';
import type { Touchup, VideoBackground } from './video-effects.service';

@Component({
  selector: 'app-effects-dialog',
  templateUrl: './effects-dialog.component.html',
  styleUrls: ['./effects-dialog.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EffectsDialogComponent
  implements AfterViewInit, OnChanges, OnDestroy
{
  @Input() meeting?: RealtimeKitClient;
  @Input() open = false;
  @Output() closed = new EventEmitter<void>();

  @ViewChild('dialog')
  private dialogElement?: ElementRef<HTMLDialogElement>;

  readonly backgrounds: ReadonlyArray<VideoBackground> = [1, 2, 3, 4, 5, 6].map(
    (n) => `https://rtk-assets.realtime.cloudflare.com/backgrounds/bg_${n}.jpg`
  );
  private listeningMeeting: RealtimeKitClient | undefined;

  videoEnabled = false;
  previewStream: MediaStream | null = null;
  // Explain why the camera or microphone controls are hidden, when they are
  videoAccessMessage: string | null = null;
  audioAccessMessage: string | null = null;

  constructor(
    private readonly zone: NgZone,
    private readonly changeDetector: ChangeDetectorRef,
    private readonly videoEffects: VideoEffectsService,
    private readonly audioEffects: AudioEffectsService
  ) {}

  get background(): VideoBackground {
    return this.videoEffects.background;
  }

  get touchup(): Touchup {
    return this.videoEffects.touchup;
  }

  get reframe(): boolean {
    return this.videoEffects.reframe;
  }

  get denoise(): boolean {
    return this.audioEffects.denoise;
  }

  get hasAnyAccess(): boolean {
    return !this.videoAccessMessage || !this.audioAccessMessage;
  }

  ngOnChanges(): void {
    this.removeListeners();
    const meeting = this.meeting;
    if (meeting) {
      this.listeningMeeting = meeting;
      meeting.self.on('videoUpdate', this.refresh);
      meeting.stage?.on('stageStatusUpdate', this.refresh);
      meeting.self.permissions.on('permissionsUpdate', this.refresh);
    }
    this.syncDialog();
    this.updateMeetingState();
  }

  ngAfterViewInit(): void {
    this.syncDialog();
  }

  ngOnDestroy(): void {
    this.removeListeners();
  }

  closeDialog(): void {
    this.zone.run(() => this.closed.emit());
  }

  handleDialogClick(event: MouseEvent): void {
    // A click on the <dialog> element itself is a click on the backdrop
    if (event.target === this.dialogElement?.nativeElement) this.closeDialog();
  }

  backgroundImage(url: VideoBackground): string {
    return `url("${url}")`;
  }

  selectBackground(background: VideoBackground): Promise<void> {
    return this.apply(this.videoEffects.setBackground(background));
  }

  setTouchupEnabled(event: Event): Promise<void> {
    const { checked: enabled } = event.target as HTMLInputElement;
    return this.apply(this.videoEffects.setTouchup({ enabled }));
  }

  setTouchupStrength(event: Event): Promise<void> {
    const strength = Number((event.target as HTMLInputElement).value);
    return this.apply(this.videoEffects.setTouchup({ strength }));
  }

  setReframe(event: Event): Promise<void> {
    const { checked } = event.target as HTMLInputElement;
    return this.apply(this.videoEffects.setReframe(checked));
  }

  setDenoise(event: Event): Promise<void> {
    const { checked } = event.target as HTMLInputElement;
    return this.apply(this.audioEffects.setDenoise(checked));
  }

  async turnOnCamera(): Promise<void> {
    try {
      await this.meeting?.self.enableVideo();
    } catch (cause) {
      console.warn('Could not turn on the camera', cause);
    }
  }

  private async apply(change: Promise<void>): Promise<void> {
    // The services update their settings synchronously, so show them right away
    this.changeDetector.markForCheck();
    try {
      await change;
    } catch (cause) {
      console.warn('Could not apply the effect', cause);
    } finally {
      this.changeDetector.markForCheck();
    }
  }

  private readonly refresh = (): void => {
    // SDK callbacks can run outside Angular's change-detection zone.
    this.zone.run(() => {
      this.updateMeetingState();
      this.changeDetector.markForCheck();
    });
  };

  private updateMeetingState(): void {
    const meeting = this.meeting;
    this.videoAccessMessage = meeting ? getVideoAccessMessage(meeting) : null;
    this.audioAccessMessage = meeting ? getAudioAccessMessage(meeting) : null;
    this.videoEnabled = meeting?.self.videoEnabled ?? false;
    this.previewStream =
      this.open &&
      !this.videoAccessMessage &&
      meeting?.self.videoEnabled &&
      meeting.self.videoTrack
        ? new MediaStream([meeting.self.videoTrack])
        : null;
  }

  private syncDialog(): void {
    const dialog = this.dialogElement?.nativeElement;
    if (!dialog) return;

    if (this.open && !dialog.open) dialog.showModal();
    if (!this.open && dialog.open) dialog.close();
  }

  private removeListeners(): void {
    const meeting = this.listeningMeeting;
    if (!meeting) return;

    meeting.self.removeListener('videoUpdate', this.refresh);
    meeting.stage?.removeListener('stageStatusUpdate', this.refresh);
    meeting.self.permissions.removeListener('permissionsUpdate', this.refresh);
    this.listeningMeeting = undefined;
  }
}
