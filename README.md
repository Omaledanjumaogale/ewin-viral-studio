# E-WIN Viral Studio

A skills-driven, model-agnostic content operating system built with SvelteKit, Tailwind CSS, Convex (optional) and Cloudflare Workers.

One brief becomes a complete, multi-format, multi-angle campaign with traceable sources, repeatable workflows and human control over consequential actions.

## Features

- **Command Centre** — 3D hero, live KPIs, brief form that creates a real campaign and opens it.
- **Campaigns** — status filters, stage actions (start, review, approve, export), campaign workspace with research angles, rights-gate status, hooks, assets and ZIP export.
- **Source Library** — add URLs, register uploads, manage rights status; only `cleared` sources pass the rights gate.
- **Hook Laboratory** — heuristic hook scoring with dimension breakdown, add candidates and re-run detection.
- **Creative Studio** — visual template families, brand presence levels, editable overlay layers, aspect-ratio preview and render-to-library.
- **Asset Library** — select assets, approve/revoke, and export a campaign ZIP (`manifest.json`, rights summary, source attributions, summaries).
- **Publishing** — connect platforms, schedule approved assets, human approval queue for unapproved assets.
- **Analytics** — derived from live application state (assets by QC status, pipeline activity, rights distribution, cost estimate).
- **Skills & Pipelines** — skill catalogue and runnable pipelines with checkpoint progress and completion tracking.
- **Administration Console** — protected by super admin login. Manage users and roles, organizations, brand profiles, quotas, governance policies and the audit log.

All work, rights changes, renders, exports and admin actions are recorded in an audit trail. Demo data persists in `localStorage`; use **Administration → Overview → Reset demo data** to restore seeds.

## Super admin access

Open `/admin`. You are redirected to `/admin/login` when signed out.

- Email: `Omaledanjumaogale@gmail.com`
- Password: the super admin password configured for this deployment.

The password is not stored in the repository. Only a PBKDF2-SHA256 hash (100,000 iterations, random salt) is stored in `src/lib/server/auth.ts`. Sessions use an HMAC-signed, HTTP-only, SameSite=Lax cookie valid for 8 hours. Server-side checks live in `src/hooks.server.ts`. Failed logins return HTTP 400; the protected area returns 303 to the login page without a valid cookie.

> This is a demo-grade auth layer. For production, connect E-WIN Central Hub identity or a managed auth provider and set a secret from the platform environment.

## Development

```sh
npm install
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

The existing Cloudflare Workers Builds command `npx wrangler deploy` works without a hand-written config change. `build` command: `npm run build`. `deploy` command: `npx wrangler deploy`.

Do not use `@sveltejs/adapter-cloudflare@10+` with `wrangler deploy`: v10 writes Cloudflare CLI (`cf`) output to `.cloudflare/output`, which makes Wrangler refuse to deploy unless the deploy command is changed to `cf deploy`.

## Convex

Convex is optional. Set `VITE_CONVEX_URL` in `.env` to connect the client. The schema and functions live in `convex/` (`schema.ts`, `campaigns.ts`). Without a URL, the app runs on local mock state.

## Environment

`.env.example` lists the optional variables. No secret is required to run or deploy the demo.

## Known limitations

- Media processing, model gateway calls and actual video rendering are deterministic simulations in this build; there is no FFmpeg worker or AI provider connected yet.
- Admin data and campaign state are stored in the browser (`localStorage`); there is no server-side multi-tenant database in this deployment.
- Auth is a single super admin account with a static signing key; move the secret to platform env and integrate real identity for production.
- Convex functions are not deployed.
