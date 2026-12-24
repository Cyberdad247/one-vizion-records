// Tables for the label platform. Safe to run on every cold start (everything is "if not exists").
export const SCHEMA_SQL = `
create table if not exists label_documents (
    title text primary key,
    content text not null,
    updated_at timestamptz not null default now()
);
create table if not exists artist_applications (
    id uuid primary key default gen_random_uuid(),
    created_at timestamptz not null default now(),
    status text not null default 'pending' check (status in ('pending','approved','declined','waitlist')),
    artist_name text not null,
    contact_name text not null,
    email text not null,
    genre text not null,
    tagline text,
    bio text not null,
    ai_tools jsonb not null default '[]'::jsonb,
    links jsonb not null default '{}'::jsonb,
    sample_urls jsonb not null default '[]'::jsonb,
    wants_human_musician boolean not null default false,
    has_human_collaborator boolean not null default false,
    rights_confirmed boolean not null,
    ai_disclosed boolean not null,
    terms_version text not null,
    ip_hash text,
    admin_notes text,
    reviewed_at timestamptz,
    reviewed_by text,
    artist_slug text
);
create index if not exists artist_applications_status_idx on artist_applications (status, created_at desc);
create unique index if not exists artist_applications_open_uq on artist_applications (lower(email), lower(artist_name)) where status in ('pending','waitlist');
create table if not exists label_artists (
    slug text primary key,
    name text not null,
    tagline text not null default '',
    genre text not null default '',
    bio text not null default '',
    accent text not null default '#C9A84C',
    links jsonb not null default '{}'::jsonb,
    wants_human_musician boolean not null default false,
    published boolean not null default true,
    joined_at timestamptz not null default now(),
    application_id uuid references artist_applications(id)
);
create table if not exists chart_votes (
    song_id text not null,
    voter text not null,
    week text not null,
    created_at timestamptz not null default now(),
    primary key (song_id, voter, week)
);
create index if not exists chart_votes_week_idx on chart_votes (week, song_id);
create table if not exists musicians (
    id uuid primary key default gen_random_uuid(),
    created_at timestamptz not null default now(),
    status text not null default 'pending' check (status in ('pending','approved','declined')),
    name text not null,
    email text not null,
    instruments jsonb not null default '[]'::jsonb,
    styles jsonb not null default '[]'::jsonb,
    bio text not null,
    sample_url text not null,
    availability text not null default 'open',
    rate_note text,
    ip_hash text,
    admin_notes text,
    reviewed_at timestamptz,
    reviewed_by text
);
create index if not exists musicians_status_idx on musicians (status, created_at desc);
create unique index if not exists musicians_email_uq on musicians (lower(email)) where status in ('pending','approved');
create table if not exists collab_requests (
    id uuid primary key default gen_random_uuid(),
    created_at timestamptz not null default now(),
    musician_id uuid not null references musicians(id) on delete cascade,
    from_name text not null,
    from_email text not null,
    artist_name text,
    message text not null,
    status text not null default 'new' check (status in ('new','passed_on','closed')),
    ip_hash text,
    handled_at timestamptz,
    handled_by text
);
create index if not exists collab_requests_status_idx on collab_requests (status, created_at desc);
`;
