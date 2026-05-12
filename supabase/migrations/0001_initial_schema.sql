create extension if not exists "pgcrypto";

create type public.player_level as enum ('Beginner', 'Intermediate', 'Advanced', 'Pro');
create type public.game_status as enum ('open', 'full', 'completed', 'cancelled');
create type public.game_player_role as enum ('host', 'player');
create type public.payment_status as enum ('not_required', 'pending', 'paid', 'failed', 'refunded');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null,
  initials text not null,
  level public.player_level not null default 'Intermediate',
  rating numeric(4, 2) not null default 4.50,
  games_played integer not null default 0,
  preferred_court_id text,
  avatar jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.venues (
  id text primary key,
  name text not null,
  area text not null,
  courts integer not null check (courts > 0),
  price_per_hour integer not null check (price_per_hour >= 0),
  lat numeric(9, 6) not null,
  lng numeric(9, 6) not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles
  add constraint profiles_preferred_court_id_fkey
  foreign key (preferred_court_id) references public.venues(id) on delete set null;

create table public.games (
  id uuid primary key default gen_random_uuid(),
  venue_id text not null references public.venues(id) on delete restrict,
  host_id uuid not null references public.profiles(id) on delete cascade,
  starts_at timestamptz not null,
  duration_mins integer not null check (duration_mins in (60, 90, 120)),
  skill public.player_level not null,
  player_rating_required numeric(4, 2) not null default 4.00,
  max_players integer not null default 4 check (max_players between 2 and 4),
  status public.game_status not null default 'open',
  notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.game_players (
  id uuid primary key default gen_random_uuid(),
  game_id uuid not null references public.games(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  role public.game_player_role not null default 'player',
  payment_status public.payment_status not null default 'pending',
  checked_in_at timestamptz,
  joined_at timestamptz not null default now(),
  unique (game_id, user_id)
);

create index games_starts_at_idx on public.games (starts_at);
create index games_venue_id_idx on public.games (venue_id);
create index games_status_idx on public.games (status);
create index game_players_user_id_idx on public.game_players (user_id);
create index game_players_game_id_idx on public.game_players (game_id);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger profiles_set_updated_at
before update on public.profiles
for each row execute function public.set_updated_at();

create trigger venues_set_updated_at
before update on public.venues
for each row execute function public.set_updated_at();

create trigger games_set_updated_at
before update on public.games
for each row execute function public.set_updated_at();

alter table public.profiles enable row level security;
alter table public.venues enable row level security;
alter table public.games enable row level security;
alter table public.game_players enable row level security;

create policy "Profiles are viewable by signed-in users"
on public.profiles for select
to authenticated
using (true);

create policy "Users can insert their own profile"
on public.profiles for insert
to authenticated
with check (auth.uid() = id);

create policy "Users can update their own profile"
on public.profiles for update
to authenticated
using (auth.uid() = id)
with check (auth.uid() = id);

create policy "Venues are public to signed-in users"
on public.venues for select
to authenticated
using (is_active = true);

create policy "Games are public to signed-in users"
on public.games for select
to authenticated
using (true);

create policy "Users can host games"
on public.games for insert
to authenticated
with check (auth.uid() = host_id);

create policy "Hosts can update their games"
on public.games for update
to authenticated
using (auth.uid() = host_id)
with check (auth.uid() = host_id);

create policy "Participants are viewable by signed-in users"
on public.game_players for select
to authenticated
using (true);

create policy "Users can join as themselves"
on public.game_players for insert
to authenticated
with check (auth.uid() = user_id);

create policy "Users can update their own participant state"
on public.game_players for update
to authenticated
using (auth.uid() = user_id)
with check (auth.uid() = user_id);
