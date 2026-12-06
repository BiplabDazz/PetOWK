create extension if not exists pgcrypto;

create table if not exists users (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  password_hash text not null,
  full_name text,
  role text not null default 'user',
  status text not null default 'active',
  created_at timestamptz not null default now(),
  last_active timestamptz
);

create unique index if not exists users_email_lower_idx on users (lower(email));

create table if not exists profiles (
  id uuid primary key references users(id) on delete cascade,
  full_name text,
  plan text default 'Guardian Free',
  preferences jsonb default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create table if not exists sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null,
  ip text,
  user_agent text
);

create index if not exists sessions_user_id_idx on sessions(user_id);

create table if not exists pets (
  id text primary key,
  profile_id uuid not null references profiles(id) on delete cascade,
  name text not null,
  type text not null,
  breed text not null,
  age text not null,
  emoji text,
  notes text,
  created_at timestamptz not null default now()
);

create index if not exists pets_profile_id_idx on pets(profile_id);

create table if not exists chat_sessions (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references profiles(id) on delete cascade,
  pet_id text references pets(id) on delete set null,
  mode text not null,
  title text not null,
  created_at timestamptz not null default now(),
  last_activity timestamptz not null default now()
);

create index if not exists chat_sessions_profile_id_idx on chat_sessions(profile_id);

create table if not exists chat_messages (
  id text primary key,
  session_id uuid not null references chat_sessions(id) on delete cascade,
  role text not null,
  content text not null,
  timestamp timestamptz not null default now()
);

create index if not exists chat_messages_session_id_idx on chat_messages(session_id);

create table if not exists diet_plans (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references profiles(id) on delete cascade,
  pet_name text,
  plan_data jsonb not null,
  form_snapshot jsonb not null,
  created_at timestamptz not null default now()
);

create index if not exists diet_plans_profile_id_idx on diet_plans(profile_id);

create table if not exists exercise_plans (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references profiles(id) on delete cascade,
  pet_name text,
  plan_data jsonb not null,
  form_snapshot jsonb not null,
  created_at timestamptz not null default now()
);

create index if not exists exercise_plans_profile_id_idx on exercise_plans(profile_id);

create table if not exists mental_plans (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references profiles(id) on delete cascade,
  pet_name text,
  plan_data jsonb not null,
  form_snapshot jsonb not null,
  created_at timestamptz not null default now()
);

create index if not exists mental_plans_profile_id_idx on mental_plans(profile_id);

create table if not exists posts (
  id uuid primary key default gen_random_uuid(),
  slug text unique,
  title text not null,
  excerpt text,
  content text not null,
  status text not null default 'draft',
  author_id uuid references users(id) on delete set null,
  updated_at timestamptz not null default now()
);

create table if not exists password_resets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  token text not null,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);

create index if not exists password_resets_user_id_idx on password_resets(user_id);
