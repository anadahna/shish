-- SHISH — initial schema
-- All writes go through the Next.js API (service role). Clients can only READ,
-- and Row Level Security makes sure nobody can peek at secrets in dev tools.

-- ─── Rooms ──────────────────────────────────────────────────────────────────
create table public.rooms (
  id           uuid primary key default gen_random_uuid(),
  code         text not null unique,
  game         text not null default 'shish',
  host_id      uuid not null references auth.users(id) on delete cascade,
  phase        text not null default 'lobby'
               check (phase in ('lobby', 'clues', 'voting', 'guess', 'reveal')),
  round        int  not null default 0,
  topic_name   text,
  topic_words  text[],
  turn_order   uuid[] not null default '{}',
  -- filled in only when the round is revealed (or when the impostor is guessing)
  result       jsonb,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

-- ─── Players in a room ──────────────────────────────────────────────────────
create table public.room_players (
  room_id    uuid not null references public.rooms(id) on delete cascade,
  user_id    uuid not null references auth.users(id) on delete cascade,
  username   text not null,
  avatar_url text,
  score      int  not null default 0,
  joined_at  timestamptz not null default now(),
  primary key (room_id, user_id)
);

-- ─── Secret roles (each player can only ever read their OWN row) ────────────
create table public.round_roles (
  room_id     uuid not null references public.rooms(id) on delete cascade,
  round       int  not null,
  user_id     uuid not null references auth.users(id) on delete cascade,
  is_impostor boolean not null,
  secret_word text,               -- null for the impostor
  primary key (room_id, round, user_id)
);

-- ─── Clues & votes ──────────────────────────────────────────────────────────
create table public.clues (
  room_id    uuid not null references public.rooms(id) on delete cascade,
  round      int  not null,
  user_id    uuid not null references auth.users(id) on delete cascade,
  clue       text not null check (char_length(clue) between 1 and 40),
  created_at timestamptz not null default now(),
  primary key (room_id, round, user_id)
);

create table public.votes (
  room_id    uuid not null references public.rooms(id) on delete cascade,
  round      int  not null,
  voter_id   uuid not null references auth.users(id) on delete cascade,
  target_id  uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (room_id, round, voter_id)
);

create index on public.room_players (user_id);

-- ─── Row Level Security ─────────────────────────────────────────────────────
alter table public.rooms        enable row level security;
alter table public.room_players enable row level security;
alter table public.round_roles  enable row level security;
alter table public.clues        enable row level security;
alter table public.votes        enable row level security;

create or replace function public.is_room_member(rid uuid)
returns boolean
language sql
security definer
stable
set search_path = ''
as $$
  select exists (
    select 1 from public.room_players
    where room_id = rid and user_id = (select auth.uid())
  );
$$;

revoke execute on function public.is_room_member(uuid) from anon, public;
grant execute on function public.is_room_member(uuid) to authenticated;

create policy "members read their rooms" on public.rooms
  for select to authenticated using (public.is_room_member(id));

create policy "members read players" on public.room_players
  for select to authenticated using (public.is_room_member(room_id));

create policy "read only your own role" on public.round_roles
  for select to authenticated using (user_id = (select auth.uid()));

create policy "members read clues" on public.clues
  for select to authenticated using (public.is_room_member(room_id));

create policy "members read votes" on public.votes
  for select to authenticated using (public.is_room_member(room_id));

-- No insert/update/delete policies on purpose: only the server (service role) writes.

-- ─── Realtime ───────────────────────────────────────────────────────────────
alter publication supabase_realtime add table public.rooms;
alter publication supabase_realtime add table public.room_players;
alter publication supabase_realtime add table public.clues;
alter publication supabase_realtime add table public.votes;
alter publication supabase_realtime add table public.round_roles;
