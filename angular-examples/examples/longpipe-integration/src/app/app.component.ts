import { Component, ElementRef, NgZone, ViewChild } from '@angular/core';
import type { AfterViewInit } from '@angular/core';
import { registerAddons } from '@cloudflare/realtimekit-angular-ui';
import type { States } from '@cloudflare/realtimekit-angular-ui';
import RealtimeKitClient from '@cloudflare/realtimekit';
import CustomControlbarButton from '@cloudflare/realtimekit-ui-addons/custom-controlbar-button';
import { environment } from '../environments/environment';
import { AudioEffectsService } from './audio-effects.service';
import { VideoEffectsService } from './video-effects.service';

const effectsIcon =
  '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M10 3l1.8 4.7L16.5 9.5l-4.7 1.8L10 16l-1.8-4.7L3.5 9.5l4.7-1.8L10 3z" /><path d="M18 14l.9 2.1L21 17l-2.1.9L18 20l-.9-2.1L15 17l2.1-.9L18 14z" /></svg>';

@Component({
  selector: 'app-root',
  templateUrl: './app.component.html',
})
export class AppComponent implements AfterViewInit {
  @ViewChild('meetingUI', { read: ElementRef })
  private meetingElement?: ElementRef<HTMLRtkMeetingElement>;

  meeting?: RealtimeKitClient;
  effectsOpen = false;

  constructor(
    private readonly zone: NgZone,
    private readonly videoEffects: VideoEffectsService,
    private readonly audioEffects: AudioEffectsService
  ) {}

  ngAfterViewInit(): void {
    this.initMeeting().catch((cause: unknown) => {
      console.error('Unable to initialize the meeting', cause);
    });
  }

  closeDialog(): void {
    this.zone.run(() => {
      this.effectsOpen = false;
    });
  }

  handleMeetingStateChange(states: States): void {
    if (states.meeting && states.meeting !== 'joined') this.closeDialog();
  }

  private async initMeeting(): Promise<void> {
    const meetingElement = this.meetingElement?.nativeElement;
    if (!meetingElement) return;

    // Mount before initialization so preset loading precedes the addon config.
    await meetingElement.componentOnReady();
    const searchParams = new URL(window.location.href).searchParams;
    const authToken = searchParams.get('authToken');
    if (!authToken) {
      alert(
        "An authToken wasn't passed, please pass an authToken in the URL query to join a meeting."
      );
      return;
    }
    const baseURI = searchParams.get('baseURI') || environment.baseUrl;
    const logInConsole = searchParams.get('logInConsole') === 'true';

    const meeting = await RealtimeKitClient.init({
      authToken,
      baseURI,
      modules: { devTools: { logs: logInConsole } },
    });

    Object.assign(window, { meeting });

    this.videoEffects.start(meeting);
    this.audioEffects.start(meeting);

    const effectsButton = new CustomControlbarButton({
      position: 'left',
      label: 'Effects',
      icon: effectsIcon,
      onClick: () => {
        this.zone.run(() => {
          this.effectsOpen = true;
        });
      },
      attributes: { 'aria-haspopup': 'dialog' },
    });

    meetingElement.meeting = meeting;
    meetingElement.config = registerAddons([effectsButton], meeting);
    this.meeting = meeting;
  }
}
