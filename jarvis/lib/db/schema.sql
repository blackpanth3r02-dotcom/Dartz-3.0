-- Run this in the Supabase SQL editor (Phase 1 tables only;
-- more are added in docs/CONNECTIONS.md as later phases are built)

create table if not exists users (
  id uuid primary key default gen_random_uuid(),
  email text unique not null,
  created_at timestamptz default now()
);

create table if not exists conversations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references users(id) on delete cascade,
  title text,
  created_at timestamptz default now()
);

create table if not exists messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid references conversations(id) on delete cascade,
  role text not null check (role in ('user','assistant')),
  content text not null,
  created_at timestamptz default now()
);

create table if not exists memories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references users(id) on delete cascade,
  category text not null, -- preference | person | project | business | fact | ...
  content text not null,
  created_at timestamptz default now()
);

create table if not exists tool_calls (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references users(id) on delete cascade,
  tool_name text not null,
  permission_level int not null,
  input_summary text,
  result_summary text,
  success boolean,
  confirmed boolean default false,
  created_at timestamptz default now()
);

create table if not exists audit_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references users(id) on delete cascade,
  tool_name text not null,
  action text not null,
  success boolean not null,
  created_at timestamptz default now()
);

alter table users enable row level security;
alter table conversations enable row level security;
alter table messages enable row level security;
alter table memories enable row level security;
alter table tool_calls enable row level security;
alter table audit_logs enable row level security;

-- Phase 2 tables

create table if not exists oauth_tokens (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references users(id) on delete cascade,
  provider text not null, -- 'google', etc.
  refresh_token_encrypted text not null,
  scope text,
  updated_at timestamptz default now(),
  unique (user_id, provider)
);

create table if not exists websites (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references users(id) on delete cascade,
  repo_full_name text not null,
  repo_url text,
  vercel_project_id text,
  created_at timestamptz default now()
);

create table if not exists deployments (
  id uuid primary key default gen_random_uuid(),
  website_id uuid references websites(id) on delete cascade,
  vercel_deployment_id text not null,
  url text,
  state text, -- BUILDING | READY | ERROR
  created_at timestamptz default now()
);

alter table oauth_tokens enable row level security;
alter table websites enable row level security;
alter table deployments enable row level security;

-- Service role bypasses RLS by design (server-only key). No public policies
-- are created here on purpose — add scoped policies once end-user auth exists.
