# angular-examples

## OVERVIEW

6 Angular example apps demonstrating Cloudflare RealtimeKit. Deployed as a single Cloudflare Worker, same sub-path pattern as react-examples.

## STRUCTURE

```
angular-examples/
├── examples/
│   ├── default-meeting-ui/    # Drop-in <rtk-meeting> web component — minimal integration
│   ├── create-your-own-ui/    # Full custom Angular UI with services, sidebar, setup screen
│   ├── with-noise-cancellation/ # Default UI + automatic noise cancellation after init
│   ├── manual-subscription/   # Select participant streams to receive
│   ├── longpipe-integration/ # Default UI + Longpipe (third party) video effects and noise removal with an effects dialog
│   └── with-video-transformer/ # Default UI + background blur via realtimekit-ui-addons
├── update-cloudflare-realtime-deps.sh
├── postbuild.sh
├── worker.js
└── wrangler.jsonc
```

## CONVENTIONS

- **NgModule-based** — all examples use `@NgModule` with traditional module architecture. Do NOT use standalone components or `bootstrapApplication`.
- `useDefineForClassFields: false` in `tsconfig.json` — required for Angular decorators; do not change
- `experimentalDecorators: true` + `strictTemplates: true` enforced across all examples
- Build uses Angular CLI (`ng build` via `@angular-devkit/build-angular:browser`) — no Vite
- Bundle budgets are high: 4 MB initial warning / 5 MB error — expected for SDK-heavy apps
- `npm run format` runs Oxfmt (`vp fmt`), with the options from the root `vite.config.ts`

## SDK PACKAGES

- `@cloudflare/realtimekit-angular-ui` — Angular-specific wrapper exposing `<rtk-meeting>` and other components as Angular directives
- `@cloudflare/realtimekit-ui` — underlying web components (loaded via `@cloudflare/realtimekit-angular-ui`)
- `@cloudflare/realtimekit-noise-cancellation` — `with-noise-cancellation`; default `autoManage: true`, initialized without awaiting after attaching the meeting UI
- `@cloudflare/realtimekit-ui-addons` — background transformer (`with-video-transformer` only)
- `longpipe` — third-party media effects (`longpipe-integration` only); `VideoEffectsService` (`EffectsPipeline`) and `AudioEffectsService` (`AudioDenoiser`) run clones of the raw tracks through Longpipe and publish with `meeting.self.enableVideo(track)` / `enableAudio(track)`

## ANTI-PATTERNS

- Do NOT add `vite.config.ts` — Angular examples use `ng build`, not Vite
- Do NOT switch to standalone components without updating all examples consistently

## NOTES

- `create-your-own-ui/angular.json` has a copy-paste error: project `name` field is `"default-meeting-ui"` — do not "fix" without verifying the build still passes
- `create-your-own-ui` has the most comprehensive architecture (services, sidebar with custom tabs, media preview modal, Tailwind) — use as reference for Angular SDK integration
- Angular 15 era (`@angular/*` ^15.0.0); `rxjs ~7.5.0`, `zone.js ~0.12.0`
