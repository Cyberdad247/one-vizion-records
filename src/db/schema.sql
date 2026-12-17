-- ═══════════════════════════════════════════════════════════════════════════
-- ONE VIZION RECORDS — Supabase Schema (secure, full install)
-- Run this in your Supabase SQL Editor (supabase.com → project → SQL Editor)
-- Existing project: run src/db/migrations/20260427_tighten_rls.sql instead.
--
-- Security model:
--   * Browser reads public data (tracks, votes, scores) with the anon key.
--   * Every write goes through the Next.js server, which checks input and
--     (for admin actions) checks the admins table. The server uses the
--     service-role key, which bypasses Row Level Security.
--   * No client role (anon or authenticated) can insert, update or delete.
-- ═══════════════════════════════════════════════════════════════════════════

-- ── Admins ───────────────────────────────────────────────────────────────────
-- One row per Supabase Auth user that may manage the catalog.
-- No public policies: only the service-role key can read or write this table.
CREATE TABLE IF NOT EXISTS admins (
    user_id     uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    created_at  timestamptz DEFAULT now()
);
ALTER TABLE admins ENABLE ROW LEVEL SECURITY;

-- ── Tracks ───────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS tracks (
    id          uuid DEFAULT gen_random_uuid() PRIMARY KEY,
    created_at  timestamptz DEFAULT now(),
    title       text NOT NULL,
    artist      text NOT NULL,
    audio_url   text NOT NULL,
    cover_url   text,
    video_url   text,
    bpm         integer DEFAULT 120,
    duration    text
);

-- Add video_url if upgrading an existing tracks table
ALTER TABLE tracks ADD COLUMN IF NOT EXISTS video_url text;

-- ── Track Votes ───────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS track_votes (
    id          uuid DEFAULT gen_random_uuid() PRIMARY KEY,
    track_id    uuid REFERENCES tracks(id) ON DELETE CASCADE,
    user_id     text NOT NULL,
    vote        text NOT NULL CHECK (vote IN ('up', 'down')),
    created_at  timestamptz DEFAULT now(),
    UNIQUE (track_id, user_id)
);

-- ── User Tokens (earned by voting / playing) ──────────────────────────────────
CREATE TABLE IF NOT EXISTS user_tokens (
    user_id     text PRIMARY KEY,
    tokens      integer DEFAULT 0,
    updated_at  timestamptz DEFAULT now()
);

-- ── User Scores (per track session) ──────────────────────────────────────────
CREATE TABLE IF NOT EXISTS user_scores (
    id              uuid DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id         text NOT NULL,
    display_name    text,
    track_id        uuid REFERENCES tracks(id) ON DELETE SET NULL,
    score           integer DEFAULT 0,
    combo           integer DEFAULT 0,
    perfect         integer DEFAULT 0,
    upvote_ratio    float DEFAULT 0,
    created_at      timestamptz DEFAULT now(),
    UNIQUE (user_id, track_id)
);

-- ── Row Level Security ────────────────────────────────────────────────────────
ALTER TABLE tracks       ENABLE ROW LEVEL SECURITY;
ALTER TABLE track_votes  ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_tokens  ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_scores  ENABLE ROW LEVEL SECURITY;

-- Public reads (catalog, votes, leaderboard). No public read on user_tokens.
CREATE POLICY "Public read tracks"   ON tracks       FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Public read votes"    ON track_votes  FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Public read scores"   ON user_scores  FOR SELECT TO anon, authenticated USING (true);

-- No INSERT/UPDATE/DELETE policies exist for anon or authenticated.
-- All writes are done by server routes with the service-role key.

-- ── Promote an admin ──────────────────────────────────────────────────────────
-- Run this once for the owner account (replace the email):
--   INSERT INTO admins (user_id)
--   SELECT id FROM auth.users WHERE email = 'owner@example.com'
--   ON CONFLICT DO NOTHING;

-- ── Storage Bucket ────────────────────────────────────────────────────────────
-- Create manually in Supabase Dashboard → Storage → New Bucket → "one-vizion-assets" (public read)
-- Or run:
-- INSERT INTO storage.buckets (id, name, public) VALUES ('one-vizion-assets', 'one-vizion-assets', true);
-- Uploads go through /api/admin/upload with the service-role key. Remove any
-- permissive storage write policies for anon/authenticated on this bucket.
