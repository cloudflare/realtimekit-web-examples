import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import type RealtimeKitClient from '@cloudflare/realtimekit';
import type { AudioEffects } from '../hooks/useAudioEffects';
import type { VideoBackground, VideoEffects } from '../hooks/useVideoEffects';
import { getAudioAccessMessage, getVideoAccessMessage } from '../mediaAccess';

const backgrounds = [1, 2, 3, 4, 5, 6].map(
  (n) => `https://rtk-assets.realtime.cloudflare.com/backgrounds/bg_${n}.jpg`
);

interface EffectsDialogProps {
  meeting: RealtimeKitClient;
  open: boolean;
  video: VideoEffects;
  audio: AudioEffects;
  onClose: () => void;
}

interface EffectOptionProps {
  value: VideoBackground;
  label: string;
  className: string;
  selected: VideoBackground;
  onSelect: (background: VideoBackground) => void;
  children?: ReactNode;
}

interface EffectToggleProps {
  title: string;
  description: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}

const getMeetingState = (meeting: RealtimeKitClient) => ({
  videoEnabled: meeting.self.videoEnabled,
  videoTrack: meeting.self.videoTrack,
  videoAccessMessage: getVideoAccessMessage(meeting),
  audioAccessMessage: getAudioAccessMessage(meeting),
});

const logEffectError = (cause: unknown) => {
  console.warn('Could not apply the effect', cause);
};

function EffectOption({
  value,
  label,
  className,
  selected,
  onSelect,
  children,
}: EffectOptionProps) {
  return (
    <button
      type="button"
      className={`effect-option ${className}`}
      aria-label={label}
      aria-pressed={value === selected}
      style={
        className === 'effect-background'
          ? { backgroundImage: `url("${value}")` }
          : undefined
      }
      onClick={() => onSelect(value)}
    >
      {children}
    </button>
  );
}

function EffectToggle({
  title,
  description,
  checked,
  onChange,
}: EffectToggleProps) {
  return (
    <label className="effects-toggle">
      <span>
        <strong>{title}</strong>
        <small>{description}</small>
      </span>
      <input
        type="checkbox"
        role="switch"
        className="effects-switch"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
      />
    </label>
  );
}

export default function EffectsDialog({
  meeting,
  open,
  video,
  audio,
  onClose,
}: EffectsDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const previewRef = useRef<HTMLVideoElement>(null);
  const [
    { videoEnabled, videoTrack, videoAccessMessage, audioAccessMessage },
    setMeetingState,
  ] = useState(() => getMeetingState(meeting));

  useEffect(() => {
    const refresh = () => setMeetingState(getMeetingState(meeting));

    meeting.self.on('videoUpdate', refresh);
    meeting.stage?.on('stageStatusUpdate', refresh);
    meeting.self.permissions.on('permissionsUpdate', refresh);
    refresh();

    return () => {
      meeting.self.removeListener('videoUpdate', refresh);
      meeting.stage?.removeListener('stageStatusUpdate', refresh);
      meeting.self.permissions.removeListener('permissionsUpdate', refresh);
    };
  }, [meeting]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  const showPreview = open && !videoAccessMessage && videoEnabled;

  useEffect(() => {
    const preview = previewRef.current;
    if (!preview) return;

    preview.srcObject =
      showPreview && videoTrack ? new MediaStream([videoTrack]) : null;
  }, [showPreview, videoTrack]);

  const handleSelect = (background: VideoBackground) => {
    video.setBackground(background).catch(logEffectError);
  };

  const handleTurnOnCamera = () => {
    meeting.self.enableVideo().catch((cause: unknown) => {
      console.warn('Could not turn on the camera', cause);
    });
  };

  // Hide the controls the participant cannot use and explain why
  const hasVideoAccess = !videoAccessMessage;
  const hasAudioAccess = !audioAccessMessage;
  const hasAnyAccess = hasVideoAccess || hasAudioAccess;

  return (
    <dialog
      ref={dialogRef}
      className="effects-dialog"
      aria-labelledby="effects-title"
      onClose={onClose}
      onClick={(event) => {
        // A click on the <dialog> element itself is a click on the backdrop
        if (event.target === dialogRef.current) onClose();
      }}
    >
      <div className="effects-content">
        <header className="effects-header">
          <div>
            <h2 id="effects-title">Effects</h2>
            {hasAnyAccess && <p>Changes apply as soon as you choose.</p>}
          </div>
          <button
            type="button"
            className="effects-close"
            aria-label="Close"
            onClick={onClose}
          >
            &times;
          </button>
        </header>

        <div className="effects-layout">
          <div className="effects-column">
            {videoAccessMessage && (
              <p className="effects-notice">{videoAccessMessage}</p>
            )}
            {audioAccessMessage && (
              <p className="effects-notice">{audioAccessMessage}</p>
            )}
            {hasVideoAccess && (
              <div className="effects-preview">
                <video
                  ref={previewRef}
                  autoPlay
                  muted
                  playsInline
                  hidden={!videoEnabled}
                />
                {!videoEnabled && (
                  <div className="effects-camera-off">
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      width="28"
                      height="28"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <rect x="3" y="6.5" width="12.5" height="11" rx="1.5" />
                      <path d="M15.5 10.5l5-3v9l-5-3" />
                      <path d="M4 4l14 16" />
                    </svg>
                    <p>
                      Your camera is off. Turn it on to see your effect.
                      Everyone in the meeting will see you too.
                    </p>
                    <button
                      type="button"
                      className="effects-camera-on"
                      onClick={handleTurnOnCamera}
                    >
                      Turn on camera
                    </button>
                  </div>
                )}
              </div>
            )}

            {hasAnyAccess && (
              <>
                <p className="effects-section-title">Enhancements</p>
                <div className="effects-toggles">
                  {hasVideoAccess && (
                    <>
                      <EffectToggle
                        title="Touch up"
                        description="Smooths skin and keeps natural texture"
                        checked={video.touchup.enabled}
                        onChange={(enabled) => {
                          video.setTouchup({ enabled }).catch(logEffectError);
                        }}
                      />
                      {video.touchup.enabled && (
                        <label className="effects-toggle">
                          <span>
                            <small>Touch up strength</small>
                          </span>
                          <input
                            type="range"
                            className="effects-slider"
                            min="0"
                            max="1"
                            step="0.05"
                            value={video.touchup.strength}
                            onChange={(event) => {
                              video
                                .setTouchup({
                                  strength: Number(event.target.value),
                                })
                                .catch(logEffectError);
                            }}
                          />
                        </label>
                      )}
                      <EffectToggle
                        title="Auto-frame"
                        description="Crops and zooms to keep you in frame"
                        checked={video.reframe}
                        onChange={(reframe) => {
                          video.setReframe(reframe).catch(logEffectError);
                        }}
                      />
                    </>
                  )}
                  {hasAudioAccess && (
                    <EffectToggle
                      title="Noise removal"
                      description="Removes background noise from your microphone"
                      checked={audio.denoise}
                      onChange={(denoise) => {
                        audio.setDenoise(denoise).catch(logEffectError);
                      }}
                    />
                  )}
                </div>
              </>
            )}
          </div>

          {hasVideoAccess && (
            <div className="effects-column">
              <p className="effects-section-title">Effects</p>
              <div className="effects-list">
                <EffectOption
                  value="none"
                  label="None"
                  className="effect-none"
                  selected={video.background}
                  onSelect={handleSelect}
                >
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    width="28"
                    height="28"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    aria-hidden="true"
                  >
                    <circle cx="12" cy="12" r="9" />
                    <path d="M5.6 5.6l12.8 12.8" />
                  </svg>
                  <span className="effect-label">None</span>
                </EffectOption>
                <EffectOption
                  value="blur"
                  label="Blur"
                  className="effect-blur"
                  selected={video.background}
                  onSelect={handleSelect}
                >
                  <span className="effect-label">Blur</span>
                </EffectOption>
              </div>

              <p className="effects-section-title">Backgrounds</p>
              <div className="backgrounds-list">
                {backgrounds.map((url, index) => (
                  <EffectOption
                    key={url}
                    value={url}
                    label={`Background ${index + 1}`}
                    className="effect-background"
                    selected={video.background}
                    onSelect={handleSelect}
                  />
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </dialog>
  );
}
