import { useEffect, useState } from 'react';
import { registerAddons, RtkMeeting } from '@cloudflare/realtimekit-react-ui';
import type { UIConfig } from '@cloudflare/realtimekit-react-ui';
import { useRealtimeKitClient } from '@cloudflare/realtimekit-react';
import CustomControlbarButton from '@cloudflare/realtimekit-ui-addons/custom-controlbar-button';
import EffectsDialog from './components/EffectsDialog';
import { useAudioEffects } from './hooks/useAudioEffects';
import { useVideoEffects } from './hooks/useVideoEffects';

const effectsIcon =
  '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M10 3l1.8 4.7L16.5 9.5l-4.7 1.8L10 16l-1.8-4.7L3.5 9.5l4.7-1.8L10 3z" /><path d="M18 14l.9 2.1L21 17l-2.1.9L18 20l-.9-2.1L15 17l2.1-.9L18 14z" /></svg>';

function App() {
  const [meeting, initMeeting] = useRealtimeKitClient();
  const [config, setConfig] = useState<UIConfig>();
  const [effectsOpen, setEffectsOpen] = useState(false);
  const videoEffects = useVideoEffects(meeting);
  const audioEffects = useAudioEffects(meeting);

  useEffect(() => {
    const searchParams = new URL(window.location.href).searchParams;

    const authToken = searchParams.get('authToken');

    if (!authToken) {
      alert(
        "An authToken wasn't passed, please pass an authToken in the URL query to join a meeting."
      );
      return;
    }

    const baseURI =
      searchParams.get('baseURI') || import.meta.env.VITE_BASE_URL;
    const logInConsole = searchParams.get('logInConsole') === 'true';

    initMeeting({
      authToken,
      ...(baseURI ? { baseURI } : {}),
      modules: { devTools: { logs: logInConsole } },
    })
      .then((meeting) => {
        Object.assign(window, { meeting });
      })
      .catch((cause: unknown) => {
        console.error('Unable to initialize the meeting', cause);
      });
  }, [initMeeting]);

  useEffect(() => {
    if (!meeting) return;

    const effectsButton = new CustomControlbarButton({
      position: 'left',
      label: 'Effects',
      icon: effectsIcon,
      onClick: () => setEffectsOpen(true),
      attributes: { 'aria-haspopup': 'dialog' },
    });

    setConfig(registerAddons([effectsButton], meeting));
  }, [meeting]);

  // By default this component will cover the entire viewport.
  // To avoid that and to make it fill a parent container, pass the prop:
  // `mode="fill"` to the component.
  // Mount before initialization so preset loading precedes the addon config update.
  return (
    <>
      <RtkMeeting
        meeting={meeting}
        {...(config ? { config } : {})}
        onRtkStatesUpdate={({ detail }) => {
          if (detail.meeting && detail.meeting !== 'joined') {
            setEffectsOpen(false);
          }
        }}
      />
      {meeting && (
        <EffectsDialog
          meeting={meeting}
          open={effectsOpen}
          video={videoEffects}
          audio={audioEffects}
          onClose={() => setEffectsOpen(false)}
        />
      )}
    </>
  );
}

export default App;
