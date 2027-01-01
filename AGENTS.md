# PROJECT KNOWLEDGE BASE

**Generated:** 2026-02-25  
**Branch:** main

## OVERVIEW

Example gallery for **Cloudflare RealtimeKit** — a real-time video/audio SDK. Contains 21 React, 6 Angular, 8 HTML, and 8 recording SDK examples (4 React + 4 Angular), plus a gallery portal. Live at `examples.realtime.cloudflare.com`. Docs: `developers.cloudflare.com/realtime/realtimekit/`.

## STRUCTURE

```
realtimekit-web-examples/
├── react-examples/            # 21 React+Vite examples → deployed as Cloudflare Worker
├── angular-examples/          # 6 Angular CLI examples → deployed as Cloudflare Worker
├── html-examples/             # 8 vanilla HTML/JS examples → deployed as Cloudflare Worker
├── demo-app/                  # Gallery portal (React Router 7 SSR) → examples.realtime.cloudflare.com
├── recording-sdk-app-examples/ # 8 recording SDK examples (4 React + 4 Angular) → deployed as individual Cloudflare Workers
├── pnpm-workspace.yaml        # Workspace definitions
├── vite.config.ts             # Vite+ config: lint and type check of demo-app, `format` options of the example directories
└── .github/workflows/         # 9 CI/CD workflows (staging + prod per framework)
```

## WHERE TO LOOK

| Task | Location | Notes |
|------|----------|-------|
| Add React example | `react-examples/examples/<name>/` | Also add to `demo-app/app/utils/react.ts` |
| Noise cancellation | `react-examples/examples/with-noise-cancellation/`, `angular-examples/examples/with-noise-cancellation/`, `html-examples/examples/with-noise-cancellation/` | Default meeting UI with `@cloudflare/realtimekit-noise-cancellation`; enabled after init without delaying join |
| Longpipe media effects (third party) | `react-examples/examples/longpipe-integration/`, `angular-examples/examples/longpipe-integration/`, `html-examples/examples/longpipe-integration/` | Default meeting UI + Effects control-bar button; Longpipe processes clones of `meeting.self.rawVideoTrack` / `rawAudioTrack` and the results are published with `meeting.self.enableVideo(track)` / `enableAudio(track)`; listed in the gallery as "Longpipe Media Effects" with a Third Party badge |
| Add Angular example | `angular-examples/examples/<name>/` | Also add to `demo-app/app/utils/angular.ts` |
| Add HTML example | `html-examples/examples/<name>/` | Also add to `demo-app/app/utils/vanilla.ts` |
| Add recording example (React) | `recording-sdk-app-examples/react-examples/<name>/` | Each example has own `wrangler.jsonc`; deploy via `pnpm deploy:staging` / `pnpm deploy:production` |
| Add recording example (Angular) | `recording-sdk-app-examples/angular-examples/<name>/` | Same deploy pattern; uses Angular CLI (`ng build`), not Vite |
| Update SDK versions | `<workspace>/update-cloudflare-realtime-deps.sh` | Fetches from npm; pass `--env staging\|prod` |
| Gallery example catalog | `demo-app/app/utils/react.ts`, `angular.ts`, `vanilla.ts` | Hardcoded; new examples won't appear without editing |
| CI / deploy config | `.github/workflows/` | Per-framework staging + prod deploy workflows |
| API credentials | `demo-app/.dev.vars.example` | `REALTIMEKIT_ORG_ID`, `REALTIMEKIT_API_KEY`, `REALTIMEKIT_BASE_URL` |

## COMMANDS

```bash
# Install all workspaces
pnpm install-all

# Run a specific example
cd react-examples/examples/<name> && pnpm dev

# Build + deploy react examples to production
cd react-examples && npm run build && npm run deploy

# Update SDK to latest for a workspace
cd react-examples && ./update-cloudflare-realtime-deps.sh --env prod

# Lint and type check the gallery (needs an install first, which generates types)
pnpm check

# Format one example directory
cd react-examples && pnpm format

# Run the gallery portal locally (requires .env)
cd demo-app && pnpm dev
```

## CONVENTIONS

- **pnpm only** — `preinstall` hook blocks npm/yarn; CI installs with `vp install --frozen-lockfile`, which runs pnpm
- Each example is **fully self-contained**: own `package.json`, `tsconfig.json`, `vite.config.ts`, `node_modules`. No cross-example sharing.
- React/HTML example Vite configs set `base: '/<example-name>/'` — required for sub-path deployment under shared Cloudflare Worker
- SDK version pins in `package.json` are **not the source of truth** — `update-cloudflare-realtime-deps.sh` overwrites them at build time from npm registry
- Gallery catalog is hardcoded in `demo-app/app/utils/` — new examples are not auto-discovered from the workspace

## ANTI-PATTERNS

- Do NOT use npm or yarn — preinstall hook will abort
- `recording-sdk-app-examples` examples each have their own `wrangler.jsonc` — deploy individually via `pnpm deploy:staging` / `pnpm deploy:production`
- Do NOT add shared packages or libs — every example is intentionally isolated
- Do NOT forget to register new examples in `demo-app/app/utils/` — they won't appear in the gallery

## NOTES

- `demo-app/README.md` contains only "TODO" — consult root `README.md`
- `REALTIMEKIT_BASE_URL=realtime.cloudflare.com` is the server-side API base hostname for production; public SDK example builds use `VITE_BASE_URL` with staging using `staging.realtime.cloudflare.com`
- Node version unspecified in the repo; CI uses Node 24 — match locally
