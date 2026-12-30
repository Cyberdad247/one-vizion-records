-- Holiday Booth leaderboard.
-- Scores live in one table that nobody can read or write directly (RLS on, no policies, no grants).
-- The site calls two functions instead: booth_submit_score (checks every value, max 10 runs a minute per player)
-- and booth_top_scores (best run per player, per song or across all songs).
-- Preview and production scores are kept apart by the env column.

create table if not exists public.booth_scores (
    id bigint generated always as identity primary key,
    env text not null check (env in ('production', 'preview')),
    song text not null check (song ~ '^[a-z0-9-]{1,40}$'),
    song_title text check (char_length(song_title) <= 80),
    player_id uuid not null,
    display_name text not null check (char_length(display_name) between 1 and 24),
    score integer not null check (score between 0 and 10000000),
    accuracy numeric(5,2) check (accuracy between 0 and 100),
    max_combo integer not null default 0 check (max_combo between 0 and 100000),
    perfect integer not null default 0 check (perfect between 0 and 100000),
    level smallint check (level between 0 and 3),
    grade text check (grade in ('S', 'A', 'B', 'C')),
    created_at timestamptz not null default now()
);

create index if not exists booth_scores_song_idx on public.booth_scores (env, song, score desc);
create index if not exists booth_scores_all_idx on public.booth_scores (env, score desc);
create index if not exists booth_scores_player_idx on public.booth_scores (player_id, created_at desc);

alter table public.booth_scores enable row level security;
revoke all on table public.booth_scores from public, anon, authenticated;

create or replace function public.booth_submit_score(
    p_env text,
    p_song text,
    p_song_title text,
    p_player uuid,
    p_name text,
    p_score integer,
    p_accuracy numeric,
    p_max_combo integer,
    p_perfect integer,
    p_level integer,
    p_grade text
) returns jsonb
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
declare
    v_name text;
    v_title text;
    v_recent integer;
    v_best integer;
    v_place integer;
begin
    if p_player is null then
        raise exception 'invalid player' using errcode = '22023';
    end if;
    v_name := left(nullif(btrim(regexp_replace(coalesce(p_name, ''), '[[:cntrl:]<>]', '', 'g')), ''), 24);
    v_title := left(nullif(btrim(regexp_replace(coalesce(p_song_title, ''), '[[:cntrl:]<>]', '', 'g')), ''), 80);

    select count(*) into v_recent
    from booth_scores
    where player_id = p_player and created_at > now() - interval '1 minute';
    if v_recent >= 10 then
        raise exception 'rate_limited' using errcode = 'P0001';
    end if;

    insert into booth_scores (env, song, song_title, player_id, display_name, score, accuracy, max_combo, perfect, level, grade)
    values (p_env, p_song, v_title, p_player, coalesce(v_name, 'Guest'), p_score, p_accuracy,
            coalesce(p_max_combo, 0), coalesce(p_perfect, 0), p_level, p_grade);

    select max(score) into v_best
    from booth_scores
    where env = p_env and song = p_song and player_id = p_player;

    select count(*) + 1 into v_place
    from (
        select max(score) as best
        from booth_scores
        where env = p_env and song = p_song
        group by player_id
    ) t
    where t.best > v_best;

    return jsonb_build_object('ok', true, 'best', v_best, 'place', v_place, 'new_best', p_score >= v_best);
end;
$$;

create or replace function public.booth_top_scores(
    p_env text,
    p_song text default null,
    p_limit integer default 10
) returns table (
    place integer,
    player_tag text,
    display_name text,
    score integer,
    accuracy numeric,
    max_combo integer,
    perfect integer,
    grade text,
    song text,
    song_title text,
    created_at timestamptz
)
language sql
stable
security definer
set search_path = public, pg_catalog
as $$
    with best as (
        select distinct on (s.player_id)
            s.player_id, s.display_name, s.score, s.accuracy, s.max_combo, s.perfect, s.grade,
            s.song, s.song_title, s.created_at
        from booth_scores s
        where s.env = p_env and (p_song is null or s.song = p_song)
        order by s.player_id, s.score desc, s.created_at asc
    )
    select
        (row_number() over (order by b.score desc, b.created_at asc))::integer,
        left(md5(b.player_id::text), 8),
        b.display_name, b.score, b.accuracy, b.max_combo, b.perfect, b.grade,
        b.song, b.song_title, b.created_at
    from best b
    order by b.score desc, b.created_at asc
    limit least(greatest(coalesce(p_limit, 10), 1), 100);
$$;

revoke all on function public.booth_submit_score(text, text, text, uuid, text, integer, numeric, integer, integer, integer, text) from public;
revoke all on function public.booth_top_scores(text, text, integer) from public;
grant execute on function public.booth_submit_score(text, text, text, uuid, text, integer, numeric, integer, integer, integer, text) to anon, authenticated, service_role;
grant execute on function public.booth_top_scores(text, text, integer) to anon, authenticated, service_role;
