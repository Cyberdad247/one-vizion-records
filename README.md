# One Vizion Records — The Grand Experience

Interactive music venue and rhythm game for One Vizion Records. Built with Next.js 16, React 19, Three.js, Tailwind CSS v4 and Supabase.

## Architecture

- **Browser (client components):** reads public data (tracks, votes, scores) from Supabase with the anon key. No client-side database writes.
- **Next.js API routes (server):** every write goes through the server. Admin routes check the `admins` table after verifying the Supabase Auth token. Writes use the service-role key.
- **Supabase:** Postgres with Row Level Security, plus the `one-vizion-assets` storage bucket (public read, signed uploads for admins).

## Getting started

1. Install dependencies:

```bash
npm ci
```

2. Copy `.env.example` to `.env.local` and fill in the values:

| Variable | Where to find it | Notes |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase → Project Settings → API | Public |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase → Project Settings → API | Public, read-only |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase → Project Settings → API | **Secret, server only** |

3. Create the database:
   - New project: run `src/db/schema.sql` in the Supabase SQL Editor.
   - Existing project: run `src/db/migrations/20260427_tighten_rls.sql`.

4. Promote your admin account in the Supabase SQL Editor (replace the email):

```sql
INSERT INTO admins (user_id)
SELECT id FROM auth.users WHERE email = 'owner@example.com'
ON CONFLICT DO NOTHING;
```

5. Disable public signups in Supabase → Authentication → Providers → Email (turn off "Allow new users to sign up"), unless the VIP login page needs them. Only accounts in `admins` can manage the catalog.

6. Start the dev server:

```bash
npm run dev
```

## Scripts

```bash
npm run dev        # development server
npm run build      # production build
npm run lint       # eslint
npm run typecheck  # tsc --noEmit
```

CI (`.github/workflows/ci.yml`) runs lint, typecheck and build on every pull request with placeholder Supabase values. It needs no secrets.

## Limits and headers

- `/api/vote` POST: 30 writes per IP per minute. `/api/leaderboard` POST: 20 writes per IP per minute. Extra requests get HTTP 429 with `Retry-After`. Counters live in server memory (per instance).
- All responses send `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy` and `Permissions-Policy` headers (`next.config.ts`).

## API routes

| Route | Method | Access | Purpose |
|---|---|---|---|
| `/api/vote` | `GET` | public | Vote counts for a track |
| `/api/vote` | `POST` | public (server-validated) | Cast or change a vote |
| `/api/leaderboard` | `GET` | public | Top scores |
| `/api/leaderboard` | `POST` | public (server-validated) | Submit a score |
| `/api/admin/me` | `GET` | admin token | Check admin access |
| `/api/admin/tracks` | `POST`, `DELETE` | admin token | Create or delete a track |
| `/api/admin/upload` | `POST` | admin token | Issue a signed upload URL |
| `/api/onyx/albums` | `GET` | public | Album catalog |

Admin routes require `Authorization: Bearer <Supabase access token>`.
