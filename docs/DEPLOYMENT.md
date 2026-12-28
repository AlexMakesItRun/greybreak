# Self-Hosting on Cloudflare Pages Free + D1

The game (`web/index.html`) runs standalone from disk or any static host. Follow these steps if you want to host the full site with optional 2K PBR assets, 3D `.glb` landmarks, studio audio pack, feedback form, opt-in play statistics, and owner console on Cloudflare's free tier.

## Files to Upload

| File / Folder | Upload to Pages? | Purpose |
| --- | --- | --- |
| `web/index.html` | Yes | Main WebGL2 game |
| `web/audio-audition.html` | Optional | Sound-pack audition page |
| `web/feedback.html` | Yes | Optional bilingual feedback form and privacy notice |
| `web/admin.html` | Yes | Owner console (requires `ADMIN_TOKEN` at runtime) |
| `web/_worker.js` | Yes | Pages Advanced Mode ES module handling `/api/*` |
| `web/_routes.json` | Yes | Restricts Worker invocations to `/api/*` only |
| `web/_headers` | Yes | Cache-control and security headers for static assets |
| `assets/` & `audio-pack/` | Optional | Full 2K PBR textures, `.glb` heroes, and 341-event audio pack (available in the v1.0.0 Release archive; every file is `< 25 MiB`) |
| `web/schema.sql` | **No** | Run in D1 console to create database tables |

Never place secrets, tokens, or `schema.sql` in the public upload bundle.

## Setup Steps

1. **Create a D1 database** in Cloudflare Dashboard under **Storage & Databases > D1** (for example, `greybreak`).
2. **Initialize tables** by opening the D1 console and executing `web/schema.sql` (or via Wrangler: `npx wrangler d1 execute greybreak --remote --file web/schema.sql`).
3. **Prepare the upload folder or ZIP** containing the root files (`index.html`, `audio-audition.html`, `feedback.html`, `admin.html`, `_worker.js`, `_routes.json`, `_headers`, and optionally `assets/` + `audio-pack/` from the release archive).
4. **Deploy to Cloudflare Pages** via Direct Upload (Dashboard supports up to 1,000 files; Wrangler supports up to 20,000 files on the Free plan, 25 MiB max per single file).
5. **Configure Production bindings and secrets** in Pages **Settings**:

| Name | Type | Description |
| --- | --- | --- |
| `DB` | D1 binding | Bind to the D1 database created in step 1 (required) |
| `ADMIN_TOKEN` | Encrypted secret | Random secret (`>= 24` chars, e.g., `openssl rand -hex 32`) |
| `AGENT_TOKEN` | Encrypted secret | Separate random secret (`>= 24` chars) for read-only `/api/v1/agent/summary` |
| `ENABLE_TROUBLESHOOTING_IP` | Variable (optional) | Leave unset/`false` to never store IPs; `true` stores only when consented (7-day expiry) |
| `TURNSTILE_SITE_KEY` / `TURNSTILE_SECRET_KEY` | Variable / secret (optional) | Enable Cloudflare Turnstile bot protection (set both or neither) |
| `DAILY_REQUEST_BUDGET` / `DAILY_READ_BUDGET` / `DAILY_WRITE_BUDGET` | Variables (optional) | Conservative free-tier caps before graceful 503 degradation |

6. Set **Compatibility date** to `2026-12-01` or newer, and set **Runtime fail mode** to **Fail closed**.
7. **Optional Web Analytics**: `web/index.html` and `web/feedback.html` whitelist `https://static.cloudflareinsights.com` and `https://cloudflareinsights.com` in their Content-Security-Policy meta tags, while `web/admin.html` stays locked down without analytics.

## Verification

- Opening `/` loads the game cleanly with zero 404s.
- `GET /api/v1/config` returns `200 OK` JSON.
- `GET /api/v1/agent/summary` without a token returns `401 Unauthorized`.
- `GET /api/v1/admin/feedback` without a token returns `401 Unauthorized`.

For API endpoints and payload schemas, see [API-DOC.md](API-DOC.md).
