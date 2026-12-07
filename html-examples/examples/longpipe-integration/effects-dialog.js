import {
  getAudioAccessMessage,
  getVideoAccessMessage,
} from './media-access.js';

const BACKGROUNDS = [1, 2, 3, 4, 5, 6].map(
  (n) => `https://rtk-assets.realtime.cloudflare.com/backgrounds/bg_${n}.jpg`
);

const NONE_ICON =
  '<svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="12" cy="12" r="9" /><path d="M5.6 5.6l12.8 12.8" /></svg>';

function createOption({ value, label, className, content = '' }) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = `effect-option ${className}`;
  button.dataset.value = value;
  button.setAttribute('aria-label', label);
  button.innerHTML = content;
  return button;
}

// Wires up the <dialog id="effects-dialog"> markup in index.html.
// Returns a function that opens the dialog.
export function setupEffectsDialog({ meeting, effects, audioEffects }) {
  const dialog = document.getElementById('effects-dialog');
  const preview = dialog.querySelector('.effects-preview video');
  const cameraOff = dialog.querySelector('.effects-camera-off');
  const effectsList = dialog.querySelector('.effects-list');
  const backgroundsList = dialog.querySelector('.backgrounds-list');
  const touchupSwitch = dialog.querySelector('[data-effect="touchup"]');
  const touchupStrength = dialog.querySelector(
    '[data-effect="touchup-strength"]'
  );
  const touchupStrengthRow = dialog.querySelector('.effects-touchup-strength');
  const reframeSwitch = dialog.querySelector('[data-effect="reframe"]');
  const denoiseSwitch = dialog.querySelector('[data-effect="denoise"]');

  effectsList.append(
    createOption({
      value: 'none',
      label: 'None',
      className: 'effect-none',
      content: `${NONE_ICON}<span class="effect-label">None</span>`,
    }),
    createOption({
      value: 'blur',
      label: 'Blur',
      className: 'effect-blur',
      content: '<span class="effect-label">Blur</span>',
    })
  );

  backgroundsList.append(
    ...BACKGROUNDS.map((url, index) => {
      const option = createOption({
        value: url,
        label: `Background ${index + 1}`,
        className: 'effect-background',
      });
      option.style.backgroundImage = `url("${url}")`;
      return option;
    })
  );

  function updateSelection() {
    dialog.querySelectorAll('.effect-option').forEach((option) => {
      option.setAttribute(
        'aria-pressed',
        String(option.dataset.value === effects.getBackground())
      );
    });

    const touchup = effects.getTouchup();
    touchupSwitch.checked = touchup.enabled;
    touchupStrength.value = touchup.strength;
    touchupStrengthRow.hidden =
      !touchup.enabled || Boolean(getVideoAccessMessage(meeting));
    reframeSwitch.checked = effects.getReframe();
    denoiseSwitch.checked = audioEffects.getDenoise();
  }

  // Hide the controls the participant cannot use and explain why
  function updateAccess() {
    const messages = {
      video: getVideoAccessMessage(meeting),
      audio: getAudioAccessMessage(meeting),
    };

    dialog.querySelectorAll('[data-requires]').forEach((element) => {
      const { requires } = element.dataset;
      element.hidden =
        requires === 'any'
          ? Boolean(messages.video && messages.audio)
          : Boolean(messages[requires]);
    });
    dialog.querySelectorAll('[data-notice]').forEach((notice) => {
      const message = messages[notice.dataset.notice];
      notice.textContent = message ?? '';
      notice.hidden = !message;
    });

    updateSelection();
    updatePreview();
  }

  async function applyToggle(input) {
    switch (input.dataset.effect) {
      case 'touchup':
        return effects.setTouchup({ enabled: input.checked });
      case 'touchup-strength':
        return effects.setTouchup({ strength: Number(input.value) });
      case 'reframe':
        return effects.setReframe(input.checked);
      case 'denoise':
        return audioEffects.setDenoise(input.checked);
    }
  }

  // "input" fires for the switches and while the strength slider is dragged
  dialog.addEventListener('input', async (event) => {
    if (!event.target.dataset.effect) return;

    try {
      await applyToggle(event.target);
    } catch (e) {
      console.warn('Could not apply the effect', e);
    }
    updateSelection();
  });

  function updatePreview() {
    const { videoEnabled, videoTrack } = meeting.self;
    preview.srcObject =
      dialog.open && videoEnabled && videoTrack
        ? new MediaStream([videoTrack])
        : null;
    preview.hidden = !videoEnabled;
    cameraOff.hidden = videoEnabled;
  }

  dialog.addEventListener('click', async (event) => {
    // A click on the <dialog> element itself is a click on the backdrop
    if (event.target === dialog || event.target.closest('.effects-close')) {
      dialog.close();
      return;
    }

    if (event.target.closest('.effects-camera-on')) {
      try {
        await meeting.self.enableVideo();
      } catch (e) {
        console.warn('Could not turn on the camera', e);
      }
      return;
    }

    const option = event.target.closest('.effect-option');
    if (!option) return;

    try {
      await effects.setBackground(option.dataset.value);
    } catch (e) {
      console.warn('Could not apply the video effect', e);
    }
    updateSelection();
  });

  dialog.addEventListener('close', updatePreview);
  meeting.self.on('videoUpdate', updatePreview);
  meeting.stage?.on('stageStatusUpdate', updateAccess);
  meeting.self.permissions.on('permissionsUpdate', updateAccess);

  return function openEffectsDialog() {
    dialog.showModal();
    updateAccess();
  };
}
