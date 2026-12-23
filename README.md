# E-WIN Viral Studio

A skills-driven, rights-aware content production workspace built with SvelteKit, Tailwind CSS, Cloudflare Workers and optional Convex.

One brief or source becomes a downloadable package: WebM videos, PNG posters, SRT/VTT captions, a Markdown copy pack and a full ZIP with manifest.

## What is in the app

- **Landing page (`/`)** — hero, pipeline overview, visual reference images, product sections and FAQs.
- **How-to guide (`/guide`)** — step-by-step instructions for every dashboard section, every dropdown option, example inputs, admin, deploy and troubleshooting.
- **Production workflow (`/studio`)** — one dashboard, six linked sections:
  1. **Source library** — upload real video/audio/image/transcript files (metadata, poster frame, waveform peaks and text are read in the browser) or add permitted links. Set rights status and tick the sources to use.
  2. **Production settings** — brief, objective, pipeline, franchise, audience, brand, visual family, brand presence, ratio, duration, variants, hooks, CTA, destination, autonomy, captions, brand identifier, auto-approve and auto-publish. Every section has an inline toolkit explaining its options with examples.
  3. **Run pipeline** — one click runs a real sequence: validate, rights gate, load sources, research angles, generate and score hooks, build the campaign matrix, render PNG posters and record WebM videos with canvas + MediaRecorder, write SRT/VTT/copy files, run quality checks and package outputs. Live step status, progress and log.
  4. **Outputs & download** — previews of real files, approve/revoke, single-file download, complete ZIP export, and a hook lab for scoring candidates.
  5. **Publish & schedule** — platform toggles, approval queue and downloadable publish kits.
  6. **Insights & skills** — live counts, quality-status chart, rights distribution, skill invocations and run history.
- **Administration console (`/admin`)** — protected by super admin sign-in. Users and roles, organizations, brands, quotas and policies, audit log.
- Legacy routes (`/campaigns`, `/sources`, `/hooks`, `/assets`, `/publishing`, `/analytics`, `/skills`) redirect to the matching section of `/studio`.

Sample records ship with the app so the flow can be tried immediately. The first real source replaces sample sources and hooks automatically; the first real run replaces sample assets and campaigns. "Remove sample records" in section 01 and "Reset sample data" in Administration are also available.

## Real processing and current limits

- Uploaded files and rendered outputs are stored as Blobs in IndexedDB on this device. Workspace state is in `localStorage`.
- Rendering is real: posters are drawn on an HTML canvas and saved as PNG; videos are captured from the canvas with `MediaRecorder` (WebM, or MP4 where supported). If a browser cannot record video, the run note says so and posters, captions and copy are still produced.
- Hook scoring, keyword extraction and research angles use a local deterministic analysis engine (not an external model). Convex or a model provider can be connected later.
- Publishing prepares and tracks a queue and publish kits. Direct posting needs each platform's API credentials and OAuth approval.
- Admin users, organizations, brands and policies live in browser state. Auth is a single super admin account.

## Super admin access

Open `/admin`. When signed out you are redirected to `/admin/login`.

- Email: `Omaledanjumaogale@gmail.com`
- Password: the super admin password configured for this deployment (not stored in the repository).

The server stores only a PBKDF2-SHA256 hash of the password (100,000 iterations, random salt). Sessions are signed with HMAC-SHA256 and stored in an HTTP-only, SameSite=Lax cookie for 8 hours.

### Session signing secret

The signing key is **not** in the code. It is read at runtime from the environment variable `ADMIN_SESSION_SECRET` through `src/env.ts` and `$app/env/private`.

- **Cloudflare (production):** add a Worker **Secret** named `ADMIN_SESSION_SECRET` with 32+ random characters. Dashboard: Worker → Settings → Variables and Secrets → Add → Secret. CLI: `npx wrangler secret put ADMIN_SESSION_SECRET`.
- **Local development:** set `ADMIN_SESSION_SECRET` in `.env` (copy `.env.example`).

If the secret is missing or shorter than 16 characters, sign-in returns a clear setup error and existing sessions are rejected.

## Development

```sh
npm ci
npm run dev -- --host 0.0.0.0 --port 3000
```

Other scripts:

```sh
npm run check     # svelte-check types and a11y
npm run build     # production build (Cloudflare adapter)
npm run preview   # preview production build locally
npm run deploy    # wrangler deploy (after build)
```

## Deployment (Cloudflare Workers)

The project uses `@sveltejs/adapter-cloudflare@^9.1.0`, which writes Wrangler-compatible output:

- `.svelte-kit/cloudflare/worker/wrangler.json`
- `.svelte-kit/cloudflare/client` (static assets)
- `.wrangler/deploy/config.json` (Wrangler redirect config)

Cloudflare Workers Builds keeps its existing commands: build `npm run build`, deploy `npx wrangler deploy`. No dashboard change is required.

Do not switch to `@sveltejs/adapter-cloudflare@10+` while using `wrangler deploy`: v10 writes Cloudflare CLI (`cf`) output to `.cloudflare/output`, and Wrangler refuses to deploy it.

## Environment

`.env.example` lists the variables:

| Variable | Where to set it | Purpose |
| --- | --- | --- |
| `ADMIN_SESSION_SECRET` | Cloudflare Worker secret / local `.env` | Signs admin session cookies. Required for admin sign-in. |
| `VITE_CONVEX_URL` | Cloudflare build variables / local `.env` | Optional Convex deployment URL. |

## Reference images

`static/images/architecture.webp` and `static/images/creative-output.webp` are optimised versions of the two visual references from the project zip. They are used on the landing page and the guide with descriptions.

## Convex

Convex is optional. Set `VITE_CONVEX_URL` to connect the client. The schema and functions live in `convex/` (`schema.ts`, `campaigns.ts`). Without a URL, the app runs on browser state.
