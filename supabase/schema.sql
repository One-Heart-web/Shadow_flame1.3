create extension if not exists pgcrypto;

create table if not exists public.participants (
  id uuid primary key default gen_random_uuid(),
  username text not null unique,
  created_at timestamptz not null default now()
);

create table if not exists public.draws (
  id uuid primary key default gen_random_uuid(),
  winner_username text not null,
  participant_count integer not null,
  created_at timestamptz not null default now()
);

alter table public.participants enable row level security;
alter table public.draws enable row level security;

-- All database access is performed server-side with the Supabase service-role key.
-- Do not expose that key in browser code or commit it to GitHub.
