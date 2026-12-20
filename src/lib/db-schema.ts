// Tables for the label platform. Safe to run on every cold start (everything is "if not exists").
export const SCHEMA_SQL = `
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
`;
