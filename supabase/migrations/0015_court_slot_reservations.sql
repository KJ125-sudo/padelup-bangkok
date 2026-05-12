create type public.court_slot_status as enum ('reserved', 'released', 'cancelled');

create table public.game_court_slots (
  id uuid primary key default gen_random_uuid(),
  venue_id text not null references public.venues(id) on delete restrict,
  game_id uuid not null unique references public.games(id) on delete cascade,
  court_number integer not null check (court_number > 0),
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  status public.court_slot_status not null default 'reserved',
  created_by uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (ends_at > starts_at)
);

create index game_court_slots_venue_time_idx on public.game_court_slots (venue_id, starts_at, ends_at);
create index game_court_slots_game_id_idx on public.game_court_slots (game_id);

create trigger game_court_slots_set_updated_at
before update on public.game_court_slots
for each row execute function public.set_updated_at();

alter table public.game_court_slots enable row level security;

create policy "Court slots are viewable by signed-in users"
on public.game_court_slots for select
to authenticated
using (true);

create or replace function public.create_hosted_game(
  p_venue_id text,
  p_starts_at timestamptz,
  p_duration_mins integer,
  p_skill public.player_level,
  p_player_rating_required numeric,
  p_max_players integer,
  p_notes text default ''
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_courts integer;
  v_court_number integer;
  v_ends_at timestamptz;
  v_game public.games%rowtype;
  v_participant public.game_players%rowtype;
  v_slot public.game_court_slots%rowtype;
begin
  if auth.uid() is null then
    raise exception 'You must be signed in';
  end if;

  if p_duration_mins not in (60, 90, 120) then
    raise exception 'Duration is not supported';
  end if;

  if p_max_players < 2 or p_max_players > 4 then
    raise exception 'Player count is not supported';
  end if;

  select courts
  into v_courts
  from public.venues
  where id = p_venue_id
    and is_active = true
  for update;

  if not found then
    raise exception 'Venue is not available';
  end if;

  v_ends_at := p_starts_at + make_interval(mins => p_duration_mins);

  select candidate.court_number
  into v_court_number
  from generate_series(1, v_courts) as candidate(court_number)
  where not exists (
    select 1
    from public.game_court_slots
    where game_court_slots.venue_id = p_venue_id
      and game_court_slots.court_number = candidate.court_number
      and game_court_slots.status = 'reserved'
      and game_court_slots.starts_at < v_ends_at
      and game_court_slots.ends_at > p_starts_at
  )
  order by candidate.court_number
  limit 1;

  if v_court_number is null then
    raise exception 'No courts are available for this time';
  end if;

  insert into public.games (
    venue_id,
    host_id,
    starts_at,
    duration_mins,
    skill,
    player_rating_required,
    max_players,
    notes
  )
  values (
    p_venue_id,
    auth.uid(),
    p_starts_at,
    p_duration_mins,
    p_skill,
    p_player_rating_required,
    p_max_players,
    coalesce(p_notes, '')
  )
  returning * into v_game;

  insert into public.game_players (game_id, user_id, role, payment_status)
  values (v_game.id, auth.uid(), 'host', 'not_required')
  returning * into v_participant;

  insert into public.game_court_slots (
    venue_id,
    game_id,
    court_number,
    starts_at,
    ends_at,
    created_by
  )
  values (
    p_venue_id,
    v_game.id,
    v_court_number,
    p_starts_at,
    v_ends_at,
    auth.uid()
  )
  returning * into v_slot;

  return jsonb_build_object(
    'game', to_jsonb(v_game),
    'participant', to_jsonb(v_participant),
    'slot', to_jsonb(v_slot)
  );
end;
$$;

create or replace function public.cancel_game(p_game_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_game public.games%rowtype;
begin
  if auth.uid() is null then
    raise exception 'You must be signed in';
  end if;

  select *
  into v_game
  from public.games
  where id = p_game_id
  for update;

  if not found then
    raise exception 'Game not found';
  end if;

  if v_game.host_id <> auth.uid() then
    raise exception 'Only the host can cancel this game';
  end if;

  if v_game.status = 'completed' then
    raise exception 'Completed games cannot be cancelled';
  end if;

  update public.games
  set status = 'cancelled'
  where id = p_game_id
  returning * into v_game;

  update public.game_court_slots
  set status = 'cancelled'
  where game_id = p_game_id
    and status = 'reserved';

  return to_jsonb(v_game);
end;
$$;

grant execute on function public.create_hosted_game(text, timestamptz, integer, public.player_level, numeric, integer, text) to authenticated;
grant execute on function public.cancel_game(uuid) to authenticated;
