-- Holiday Booth: weekly boards.
-- Boards reset every Monday at 12 AM New York time. The site works out when the week started and passes it in
-- (p_since), so every run stays in the table and past weeks can still be read for shout-outs (p_since + p_until).
-- Apply after 202612300001_booth_scores.sql. The site only uses Supabase when SUPABASE_URL and SUPABASE_ANON_KEY are set.

create index if not exists booth_scores_week_idx on public.booth_scores (env, song, created_at);

drop function if exists public.booth_submit_score(text, text, text, uuid, text, integer, numeric, integer, integer, integer, text);
drop function if exists public.booth_top_scores(text, text, integer);

create or replace function public.booth_submit_score(
    p_env text,
    p_since timestamptz,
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
    v_all_best integer;
    v_all_place integer;
    v_since timestamptz;
begin
    if p_player is null then
        raise exception 'invalid player' using errcode = '22023';
    end if;
    -- The week can't start in the future or more than 8 days ago.
    v_since := coalesce(p_since, now() - interval '7 days');
    if v_since > now() or v_since < now() - interval '8 days' then
        raise exception 'invalid week' using errcode = '22023';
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
    where env = p_env and song = p_song and player_id = p_player and created_at >= v_since;

    select count(*) + 1 into v_place
    from (
        select max(score) as best
        from booth_scores
        where env = p_env and song = p_song and created_at >= v_since
        group by player_id
    ) t
    where t.best > v_best;

    select max(score) into v_all_best
    from booth_scores
    where env = p_env and song = p_song and player_id = p_player;

    select count(*) + 1 into v_all_place
    from (
        select max(score) as best
        from booth_scores
        where env = p_env and song = p_song
        group by player_id
    ) t
    where t.best > v_all_best;

    return jsonb_build_object('ok', true, 'best', v_best, 'place', v_place, 'all_time_place', v_all_place,
                              'new_best', p_score >= v_best);
end;
$$;

create or replace function public.booth_top_scores(
    p_env text,
    p_song text default null,
    p_limit integer default 10,
    p_since timestamptz default null,
    p_until timestamptz default null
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
          and (p_since is null or s.created_at >= p_since)
          and (p_until is null or s.created_at < p_until)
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

revoke all on function public.booth_submit_score(text, timestamptz, text, text, uuid, text, integer, numeric, integer, integer, integer, text) from public;
revoke all on function public.booth_top_scores(text, text, integer, timestamptz, timestamptz) from public;
grant execute on function public.booth_submit_score(text, timestamptz, text, text, uuid, text, integer, numeric, integer, integer, integer, text) to anon, authenticated, service_role;
grant execute on function public.booth_top_scores(text, text, integer, timestamptz, timestamptz) to anon, authenticated, service_role;
