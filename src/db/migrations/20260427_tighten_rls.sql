-- ═══════════════════════════════════════════════════════════════════════════
-- ONE VIZION RECORDS — Migration: tighten Row Level Security
-- Run once in Supabase SQL Editor on the existing project.
--
-- Changes:
--   * Adds the admins table (service-role managed, no public policies).
--   * Drops every permissive write policy (anyone could write tokens, votes,
--     scores) and the authenticated write policies on tracks.
--   * Keeps public SELECT on tracks, track_votes, user_scores.
--   * Removes public SELECT on user_tokens.
--
-- After this migration:
--   * All writes come from the Next.js server using the service-role key.
--   * Promote the owner account:
--       INSERT INTO admins (user_id)
--       SELECT id FROM auth.users WHERE email = 'REPLACE_WITH_OWNER_EMAIL'
--       ON CONFLICT DO NOTHING;
-- ═══════════════════════════════════════════════════════════════════════════

-- ── Admins table ──────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS admins (
    user_id     uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    created_at  timestamptz DEFAULT now()
);
ALTER TABLE admins ENABLE ROW LEVEL SECURITY;
-- No policies: only the service-role key can read or write admins.

-- ── Drop old permissive policies ──────────────────────────────────────────────
DROP POLICY IF EXISTS "Public read tracks"   ON tracks;
DROP POLICY IF EXISTS "Public read votes"    ON track_votes;
DROP POLICY IF EXISTS "Public read scores"   ON user_scores;
DROP POLICY IF EXISTS "Public read tokens"   ON user_tokens;

DROP POLICY IF EXISTS "Auth insert tracks"   ON tracks;
DROP POLICY IF EXISTS "Auth update tracks"   ON tracks;
DROP POLICY IF EXISTS "Auth delete tracks"   ON tracks;

DROP POLICY IF EXISTS "Anyone vote"          ON track_votes;
DROP POLICY IF EXISTS "Anyone update vote"   ON track_votes;
DROP POLICY IF EXISTS "Anyone score"         ON user_scores;
DROP POLICY IF EXISTS "Anyone update score"  ON user_scores;
DROP POLICY IF EXISTS "Anyone token"         ON user_tokens;

-- ── Ensure RLS is on for every table ──────────────────────────────────────────
ALTER TABLE tracks       ENABLE ROW LEVEL SECURITY;
ALTER TABLE track_votes  ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_tokens  ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_scores  ENABLE ROW LEVEL SECURITY;

-- ── Public read-only policies ─────────────────────────────────────────────────
CREATE POLICY "Public read tracks"   ON tracks       FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Public read votes"    ON track_votes  FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Public read scores"   ON user_scores  FOR SELECT TO anon, authenticated USING (true);

-- Verify after running (should show only the 3 SELECT policies above):
--   SELECT tablename, policyname, cmd, roles
--   FROM pg_policies
--   WHERE schemaname = 'public'
--   ORDER BY tablename, policyname;
--
-- Also check Supabase Dashboard → Storage → one-vizion-assets → Policies and
-- remove any write policy that allows anon or authenticated to upload.
