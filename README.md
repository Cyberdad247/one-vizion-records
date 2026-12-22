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
| `BIFROST_URL` | `https://<hub>/bifrost` | Server only; Studio song generator |
| `BIFROST_KEY_ID`, `BIFROST_SECRET` | One entry of `BIFROST_KEYS` on the hub | **Secret, server only** |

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

- `/api/vote` POST: 30 writes per IP per minute. `/api/leaderboard` POST: 20 writes per IP per minute. `/api/admin/login` POST: 10 attempts per IP per 5 minutes. `/api/booth/media` GET: 30 requests per IP per minute. Extra requests get HTTP 429 with `Retry-After`. Counters live in server memory (per instance).
- All responses send `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy` and `Permissions-Policy` headers (`next.config.ts`). Pages send `X-Frame-Options: DENY`; `/booth/*` sends `SAMEORIGIN` and `frame-ancestors 'self'` so only this site can embed the booth.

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
| `/api/booth-config` | `GET` | public | Rhythm booth settings |
| `/api/admin/booth-config` | `PUT` | admin token | Save rhythm booth settings |
| `/api/booth/media/[id]` | `GET` | public (rate-limited) | Same-origin copy of a catalog track's audio for beat analysis |

Admin routes require `Authorization: Bearer <admin session token>`.

## Rhythm booth

The home page booth is a self-contained page, `public/booth/index.html`, embedded in a same-origin iframe by `src/app/components/booth/BoothFrame.tsx`. The page does all network calls; the booth only talks to it with `postMessage`.

- **Settings:** stored as the `ovr:booth-config` note and read from `/api/booth-config`. `src/lib/booth-config.ts` holds the schema, defaults and the sanitizer. The booth applies the same rules (`cleanCfg`), so a bad value falls back to its default.
- **Developer segment:** admin → **Booth** tab. It runs the live booth with its Developer panel open: theme (follow the date or fixed), which themes visitors can pick, header, banner and menu wording, default level, speed and no-fail, feature switches (upload, Chart Studio, Watch, Practice, export, WebGPU, stats badges), hit window, graduation thresholds, and which catalog songs appear. Changes preview immediately; **Save to site** publishes them.
- **Songs:** the booth lists tracks from `/api/tracks`. It fetches a track's `audio_url` directly; when the host sends no CORS headers it falls back to `/api/booth/media/[id]`, which only serves tracks in the catalog. A track's `video_url` plays on the booth's screen and its cover shows when there is no video.
- **Scores:** a finished set (not Watch mode, practice or a Chart Studio chart) offers **Post to Billboard**, which goes through `/api/leaderboard` with the visitor's guest id (`ovr_guest_id`).
- **Default theme by date:** Christmas Dec 1–26, New Year's Eve Dec 27–Jan 1, Vizion Crimson (the label's logo theme) otherwise. A visitor's own pick lasts until the season changes. A fixed theme in settings overrides both.

Messages (same origin only):

| Direction | Type | Payload |
|---|---|---|
| booth → page | `ovr:ready` | `{ version }` |
| page → booth | `ovr:init` | `{ role: 'player' \| 'admin', config, tracks }` |
| booth → page | `ovr:result` | score, accuracy, stars, rank, maxCombo, hit counts, level, theme, trackId, watch, studio |
| booth → page | `ovr:submitScore` | `{ result, display_name }` → page replies `ovr:scoreSaved { ok, error? }` |
| booth → page | `ovr:saveConfig` | `{ config }` (admin role) → page replies `ovr:saved { ok, error? }` |

To update the booth, replace `public/booth/index.html` with the new single-file build. Opened on its own (outside the site), the booth keeps Developer settings in that browser only, which is handy for trying ideas before saving them here.

The earlier React port (`src/app/components/booth/RhythmBooth.tsx`, `boothDraw.ts`, `src/lib/rhythm-booth/`) is no longer used by any page and can be removed in a later change.
| `/api/artists` | `GET` | public | Artist roster, including artists created from Suno playlists |
| `/api/admin/suno/import` | `POST` | admin token | Import a Suno song or playlist link |
| `/api/admin/studio/songs` | `GET`, `POST` | admin token | List or start Studio songs (through Bifrost) |
| `/api/admin/studio/songs/[id]` | `GET` | admin token | One Studio song; `/audio` streams it, `/stop` stops it, `/publish` adds it to the catalog |

Admin routes require `Authorization: Bearer <admin session token>`.

## Suno and YouTube

- **Suno import:** admin → Upload → *Import from Suno*. Paste a public song link (`suno.com/song/…`, `/embed/…` or a short `/s/…` link) or a playlist link. A playlist can become **a new artist** (its songs are credited to that name and it gets an artist page), **an album** credited to an existing artist (shown under *Albums* on that artist's page) or just songs. Up to 30 songs per playlist; songs already in the catalog are skipped, and re-importing a playlist adds its new songs.
- Imported songs are regular catalog tracks, so they play in the jukebox and the rhythm booth. Their audio is Suno's CDN file (`cdn1.suno.ai/<id>.mp3`) and artist pages show Suno's player (`suno.com/embed/<id>`) for them.
- Suno has no public API. The importer reads the public song and playlist pages (Open Graph tags and song links) and falls back to Suno's CDN file names when a tag is missing. If Suno changes those pages, playlist import may stop finding songs; single songs still import with the CDN file names.
- Artists and albums created from playlists are stored in the `ovr:collections` note. The fixed roster stays in `src/lib/artists.ts`; `src/lib/roster.ts` merges both.
- **YouTube:** `/watch` lists the newest uploads from the channel feed (`src/lib/youtube.ts`, no API key, cached 30 minutes). Channel links live in `src/lib/label-links.ts` and appear in the nav (Watch), the footer and on artist pages.

## Studio (song generation)

Admin → **Studio** is the label's own song generator. It runs [ACE Music V1 Flash](https://github.com/ACE-Music/ACE-Music-V1-Flash) on the Camelot VPS hub behind **Bifrost** (`services/bifrost`), a signed trust gateway with a health state machine (Heimdall), rate limits, a bounded queue and a hash-chained provenance ledger. Describe a song, add lyrics with section tags, pick a length and optional tempo, key and vocal language, then follow it while it renders, preview it, stop it, and **Add to catalog**: Bifrost publishes the MP3 and the site adds it as a track, so it plays in the jukebox and the booth.

Only signed-in admins can generate. The browser never talks to Bifrost; the site signs every request on the server with `BIFROST_SECRET`. See `services/bifrost/README.md` to deploy the engine and the gateway.

## Theme

The crimson-and-gold design system is forged from the 1VIZION RCRDS logo (`public/brand/ovr-logo.png`; also the favicon and nav mark). Tokens live at the top of `src/app/globals.css`. Page headers use `ParallaxHero`: deco rays, gold dust, an arch, the vector emblem (`VizionEmblem`) and the title sit at different depths, tilt in 3D with the pointer and move at different speeds on scroll. Reduced-motion settings turn the movement off.

## Members and the phone app

`/members` is the Christmas 26 members area; `/app` opens the rhythm booth as an installable phone app
(Add to Home Screen on iPhone, Install on Android).

- **Who gets in:** anyone with a code from `MEMBERS_ACCESS_CODES`. Signing in sets a 30-day, HttpOnly, signed cookie.
  Removing a code signs out everyone who used it. Code attempts are limited to 8 per IP per 10 minutes.
- **What members get:** the locked set list (`src/data/setlist.ts`) in the app with pre-computed beat maps, a
  "Next in the set" button, and audio players on `/members`.
- **Where the media lives:** not in this repository. Full-length files stay in a private folder on the hub and are
  streamed through `/api/members/media/<file>` (member cookie required, set list names only, Range supported).
  Setup: `services/members-media/README.md`.
- **Public parts:** the 24-song running order with cover art and the silent seven-second previews from
  `Cyberdad247/christmas-26-animated-concert` (`public/concert/`), as that repo's RIGHTS.md allows.

| Route | Access |
|---|---|
| `POST /api/members/login`, `POST /api/members/logout` | public, rate limited |
| `GET /api/members/setlist`, `/api/members/beats/:slug`, `/api/members/media/:file` | member cookie |

## Ask Vizion (visitor chat guide)

A chat bubble on every public page (hidden in admin). It helps visitors find their way, introduces artists and
points to the newest songs. It answers from a site brief built on the server every 10 minutes: roster, newest
catalog tracks, latest videos, the Christmas 26 lineup and the members set list. It runs on the Hermes agent
on the hub through its OpenAI-compatible API.

- `HERMES_API_URL` (https only) and `HERMES_API_KEY`; optional `HERMES_MODEL`. The bubble stays hidden until both are set.
- The browser only talks to `/api/concierge`; the key never leaves the server. 20 messages per IP per 10 minutes,
  12 turns of history, 600 characters per message, visitor "system" messages are dropped.
- Replies render as text; only site paths and the label's YouTube and Suno links become links.

## Label platform: artist applications

Other AI artists can apply to join One Vizion Records at `/apply`. An admin reviews each one in **Admin → Applications** and can approve (which publishes their page at `/artists/<slug>` with a "Signed to One Vizion Records" badge), waitlist, or decline. Declining an approved artist takes their page down.

- Applicants confirm they hold the commercial rights to the songs they share and that they are listed as an AI artist. They can also ask to be paired with a real musician (the job board is the next slice).
- Applications are private: emails never appear on a public page or API, and the admin API needs a signed-in admin.
- `/api/apply` is limited to 5 per IP per hour, has a hidden honeypot field, and stores only a salted hash of the IP (salted with `ADMIN_SESSION_SECRET`).

### Setting up the database (free)

1. Create a free project at [supabase.com](https://supabase.com) (Neon or any Postgres also works).
2. Project → **Connect** → copy the **Transaction pooler** connection string and fill in the database password.
3. In Vercel → Settings → Environment Variables, add `DATABASE_URL` (Production), then redeploy.

The tables are created on first use. Tests use an in-memory Postgres: `OVR_TEST_DB=pglite npm run dev`.

## Walking into the label: tour, charts and job board

- **`/inside` (Walk inside):** a three-floor floor plan of the label. Visitors pick "I want to…" or tap a room and a "You" marker walks there. Room names and wording live in `src/lib/rooms.ts`, which also feeds the Ask Vizion guide so they never disagree.
- **`/charts` (Billboard):** the weekly fan chart of the 24 Christmas 26 songs. 10 votes per person per week, one vote per song, fresh chart every Monday (UTC), movement arrows against last week. Needs `DATABASE_URL`; without it the lineup shows and voting says "opens soon".
- **`/jobs` (Job Board):** real musicians list themselves (admin approves), artists tap "Ask to work together". Requests go to **Admin → Job board → Requests**, where the team passes them on. Emails are never shown publicly. There is no payment or contract handling yet.
- **`/terms`:** plain-language draft terms. Have a lawyer review before many artists sign up.
- Everything on these pages is written at a low reading level and uses large tap targets, so a 12-year-old can use it without help.
