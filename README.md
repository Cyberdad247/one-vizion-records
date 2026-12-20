# One Vizion Records — The Grand Experience

Interactive music venue and rhythm game for One Vizion Records. Built with Next.js 16, React 19, Three.js, Tailwind CSS v4 and Open Notebook.

## Architecture

- **Browser (client components):** reads public data (tracks, votes, scores) through the Next.js API routes only. No database password ever reaches the browser.
- **Next.js API routes (server):** every read and write goes through the server. Data is stored as JSON notes in an Open Notebook notebook on the Camelot-OS VPS hub. Admin routes check a signed admin session token.
- **Open Notebook:** self-hosted notebook API. The app keeps three notes in the `one-vizion-records` notebook: `ovr:tracks`, `ovr:votes`, `ovr:scores`.
- **Admin login:** email + `ADMIN_PASSWORD` on the server. A successful login returns an HMAC-signed token (12 hour lifetime) that the browser stores and sends as `Authorization: Bearer <token>`.

## Getting started

1. Install dependencies:

```bash
npm ci
```

2. Copy `.env.example` to `.env.local` and fill in the values:

| Variable | Where to find it | Notes |
|---|---|---|
| `OPEN_NOTEBOOK_URL` | VPS hub ingress URL | Server only |
| `OPEN_NOTEBOOK_PASSWORD` | `OPEN_NOTEBOOK_PASSWORD` in the hub stack | **Secret, server only** |
| `ADMIN_PASSWORD` | Your choice | **Secret, server only** |
| `ADMIN_SESSION_SECRET` | `openssl rand -hex 32` | **Secret, server only** |

The app creates the `one-vizion-records` notebook and its notes on first use. No SQL setup is needed.

3. Start the dev server:

```bash
npm run dev
```

4. Sign in at `/admin/login` with any email and the `ADMIN_PASSWORD` secret. Add tracks on the Upload tab (public https URLs for audio, cover and video). The player reads them from `/api/tracks`.

## VPS hub service (Camelot-OS)

Open Notebook runs on the hub (`camelot-host`) with Docker:

- Stack: `/opt/ovr-notebook/docker-compose.yml` (SurrealDB 1 GB limit, Open Notebook 2 GB limit).
- API binds to `127.0.0.1:5055` only.
- nginx site `/etc/nginx/sites-available/ovr-notebook.conf` serves HTTPS (`162.35.107.134.sslip.io`) and proxies only `/health`, `/api/notebooks` and `/api/notes`.
- Every API call needs `Authorization: Bearer <OPEN_NOTEBOOK_PASSWORD>`.

## Scripts

```bash
npm run dev        # development server
npm run build      # production build
npm run lint       # eslint
npm run typecheck  # tsc --noEmit
```

CI (`.github/workflows/ci.yml`) runs lint, typecheck and build on every push and pull request with placeholder values. It needs no secrets.

## Limits and headers

- `/api/vote` POST: 30 writes per IP per minute. `/api/leaderboard` POST: 20 writes per IP per minute. `/api/admin/login` POST: 10 attempts per IP per 5 minutes. Extra requests get HTTP 429 with `Retry-After`. Counters live in server memory (per instance).
- All responses send `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy` and `Permissions-Policy` headers (`next.config.ts`).

## API routes

| Route | Method | Access | Purpose |
|---|---|---|---|
| `/api/tracks` | `GET` | public | Track catalog |
| `/api/vote` | `GET` | public | Vote counts for a track |
| `/api/vote` | `POST` | public (server-validated) | Cast or change a vote |
| `/api/leaderboard` | `GET` | public | Top scores |
| `/api/leaderboard` | `POST` | public (server-validated) | Submit a score |
| `/api/admin/login` | `POST` | public (rate-limited) | Exchange admin password for a session token |
| `/api/admin/me` | `GET` | admin token | Check admin access |
| `/api/admin/tracks` | `POST`, `DELETE` | admin token | Create or delete a track |
| `/api/onyx/albums` | `GET` | public | Album catalog |
| `/api/artists` | `GET` | public | Artist roster, including artists created from Suno playlists |
| `/api/admin/suno/import` | `POST` | admin token | Import a Suno song or playlist link |

Admin routes require `Authorization: Bearer <admin session token>`.

## Suno and YouTube

- **Suno import:** admin → Upload → *Import from Suno*. Paste a public song link (`suno.com/song/…`, `/embed/…` or a short `/s/…` link) or a playlist link. A playlist can become **a new artist** (its songs are credited to that name and it gets an artist page), **an album** credited to an existing artist (shown under *Albums* on that artist's page) or just songs. Up to 30 songs per playlist; songs already in the catalog are skipped, and re-importing a playlist adds its new songs.
- Imported songs are regular catalog tracks, so they play in the jukebox and the rhythm booth. Their audio is Suno's CDN file (`cdn1.suno.ai/<id>.mp3`) and artist pages show Suno's player (`suno.com/embed/<id>`) for them.
- Suno has no public API. The importer reads the public song and playlist pages (Open Graph tags and song links) and falls back to Suno's CDN file names when a tag is missing. If Suno changes those pages, playlist import may stop finding songs; single songs still import with the CDN file names.
- Artists and albums created from playlists are stored in the `ovr:collections` note. The fixed roster stays in `src/lib/artists.ts`; `src/lib/roster.ts` merges both.
- **YouTube:** `/watch` lists the newest uploads from the channel feed (`src/lib/youtube.ts`, no API key, cached 30 minutes). Channel links live in `src/lib/label-links.ts` and appear in the nav (Watch), the footer and on artist pages.
