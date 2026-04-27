-- ═══════════════════════════════════════════════════════════════════════════
-- ONE VIZION RECORDS — Supabase Schema
-- Run this in your Supabase SQL Editor (supabase.com → project → SQL Editor)
-- ═══════════════════════════════════════════════════════════════════════════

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

-- Public reads
CREATE POLICY "Public read tracks"   ON tracks       FOR SELECT USING (true);
CREATE POLICY "Public read votes"    ON track_votes   FOR SELECT USING (true);
CREATE POLICY "Public read scores"   ON user_scores   FOR SELECT USING (true);
CREATE POLICY "Public read tokens"   ON user_tokens   FOR SELECT USING (true);

-- Authenticated inserts for tracks
CREATE POLICY "Auth insert tracks"   ON tracks        FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Auth update tracks"   ON tracks        FOR UPDATE TO authenticated USING (true);
CREATE POLICY "Auth delete tracks"   ON tracks        FOR DELETE TO authenticated USING (true);

-- Anyone can vote and score (guest UUID system)
CREATE POLICY "Anyone vote"          ON track_votes   FOR INSERT WITH CHECK (true);
CREATE POLICY "Anyone update vote"   ON track_votes   FOR UPDATE USING (true);
CREATE POLICY "Anyone score"         ON user_scores   FOR INSERT WITH CHECK (true);
CREATE POLICY "Anyone update score"  ON user_scores   FOR UPDATE USING (true);
CREATE POLICY "Anyone token"         ON user_tokens   FOR ALL   USING (true);

-- ── Storage Bucket ────────────────────────────────────────────────────────────
-- Create manually in Supabase Dashboard → Storage → New Bucket → "one-vizion-assets" (public)
-- Or run:
-- INSERT INTO storage.buckets (id, name, public) VALUES ('one-vizion-assets', 'one-vizion-assets', true);
