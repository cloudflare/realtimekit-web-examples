# Longpipe Media Effects Example (Angular)

This example adds background blur, virtual backgrounds, touch up, auto-frame,
and microphone noise removal to the default `<rtk-meeting>` UI using
[Longpipe](https://longpipe.dev/), a third-party open source media effects SDK.
It adds an **Effects** button to the control bar that opens a dialog with a live
preview.

The camera track from `meeting.self.rawVideoTrack` is processed by a Longpipe
`EffectsPipeline`, and the processed track is published with
`meeting.self.enableVideo(track)`. See
[Media Acquisition Approaches](https://developers.cloudflare.com/realtime/realtimekit/humans/core/media-acquisition-approaches/).

See [the video effects service](./src/app/video-effects.service.ts),
[the noise removal service](./src/app/audio-effects.service.ts),
[the effects dialog](./src/app/effects-dialog.component.ts),
[the camera and microphone access checks](./src/app/media-access.ts), and
[the control-bar integration](./src/app/app.component.ts).

## Development

From this directory:

```sh
pnpm install
pnpm run dev
```

Create a meeting and participant following the
[RealtimeKit documentation](https://developers.cloudflare.com/realtime/realtimekit/),
then open the app with the participant's `authToken`:

```text
http://localhost:4200/?authToken=YOUR_PARTICIPANT_TOKEN
```

Join the meeting, open **Effects**, and choose **Blur** or a background. Under
**Enhancements** you can turn on **Touch up**, **Auto-frame**, and **Noise
removal**.

Optional query parameters:

- `baseURI`: overrides the SDK base URL.
- `logInConsole=true`: enables SDK console logging.

## Notes

- Longpipe downloads its model weights from `cdn.longpipe.dev` on first use.
- Each time the camera turns on, video is turned off and on once more to publish
  the processed track, so other participants see a short blip.
- Noise removal swaps the microphone track the same way, so audio drops briefly
  when it is turned on or off and each time the microphone is unmuted.
- The dialog hides the controls a participant cannot use, such as a viewer who
  is off stage, and explains why.

## Build

Run `pnpm run build` to produce `dist/`, configured for deployment at
`/longpipe-integration/`. The development and build scripts generate the SDK
base URL from `VITE_BASE_URL` or the Angular examples' `.env`, defaulting to
`realtime.cloudflare.com`.
