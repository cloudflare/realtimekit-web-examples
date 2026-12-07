# Longpipe Media Effects Example (HTML)

This example adds background blur, virtual backgrounds, touch up, auto-frame,
and microphone noise removal to the default `<rtk-meeting>` UI using
[Longpipe](https://longpipe.dev/), a third-party open source media effects SDK.
It adds an **Effects** button to the control bar that opens a dialog with a live
preview.

The camera track from `meeting.self.rawVideoTrack` is processed by a Longpipe
`EffectsPipeline`, and the processed track is published with
`meeting.self.enableVideo(track)`. See
[Media Acquisition Approaches](https://developers.cloudflare.com/realtime/realtimekit/humans/core/media-acquisition-approaches/).

Source files:

- [`index.html`](./index.html): meeting setup, dialog markup, and the
  control-bar button.
- [`effects.js`](./effects.js): the Longpipe video pipeline (backgrounds, touch
  up, auto-frame) and the `videoUpdate` handling.
- [`audio-effects.js`](./audio-effects.js): Longpipe noise removal for the
  microphone, published with `meeting.self.enableAudio(track)`.
- [`effects-dialog.js`](./effects-dialog.js): the effects dialog behavior.
- [`media-access.js`](./media-access.js): checks whether the participant can use
  the camera and microphone, and explains why not (for example, a viewer who is
  off stage).
- [`style.css`](./style.css): the effects dialog styles.

## Development

From `html-examples/`:

```sh
pnpm install
pnpm run prebuild
pnpm exec serve examples --listen 3000
```

Create a meeting and participant following the
[RealtimeKit documentation](https://developers.cloudflare.com/realtime/realtimekit/),
then open the app with the participant's `authToken`:

```text
http://localhost:3000/longpipe-integration/?authToken=YOUR_PARTICIPANT_TOKEN
```

Join the meeting, open **Effects**, and choose **Blur** or a background. Under
**Enhancements** you can turn on **Touch up**, **Auto-frame**, and **Noise
removal**.

Optional query parameters:

- `baseURI`: overrides the SDK base URL.
- `logInConsole=true`: enables SDK console logging.

## Notes

- Longpipe is loaded from jsDelivr at a pinned version. Its model weights are
  downloaded from `cdn.longpipe.dev` on first use.
- Each time the camera turns on, video is turned off and on once more to publish
  the processed track, so other participants see a short blip.
- Noise removal swaps the microphone track the same way, so audio drops briefly
  when it is turned on or off and each time the microphone is unmuted.
- The dialog hides the controls a participant cannot use, such as a viewer who
  is off stage, and explains why.

## Build

From `html-examples/`, run `pnpm run build` to prepare the HTML examples for
deployment. The build scripts set the SDK base URL and CDN package tags and copy
the examples into `dist/`.
