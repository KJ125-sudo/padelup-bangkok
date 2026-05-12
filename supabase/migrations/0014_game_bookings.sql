create type public.game_booking_status as enum ('held', 'confirmed', 'cancelled');

create table public.game_bookings (
  id uuid primary key default gen_random_uuid(),
  game_id uuid not null references public.games(id) on delete cascade,
  reference text not null unique,
  status public.game_booking_status not null default 'confirmed',
  provider text not null default 'padelup_demo',
  created_by uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (game_id)
);

create index game_bookings_game_id_idx on public.game_bookings (game_id);
create index game_bookings_created_by_idx on public.game_bookings (created_by);

create trigger game_bookings_set_updated_at
before update on public.game_bookings
for each row execute function public.set_updated_at();

alter table public.game_bookings enable row level security;

create policy "Participants can view game bookings"
on public.game_bookings for select
to authenticated
using (
  exists (
    select 1
    from public.game_players
    where game_players.game_id = game_bookings.game_id
      and game_players.user_id = auth.uid()
  )
);

create or replace function public.make_game_booking_reference()
returns text
language plpgsql
as $$
begin
  return 'PU-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8));
end;
$$;

create or replace function public.get_or_create_game_booking(p_game_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_booking public.game_bookings%rowtype;
begin
  if auth.uid() is null then
    raise exception 'You must be signed in';
  end if;

  if not exists (
    select 1
    from public.game_players
    where game_id = p_game_id
      and user_id = auth.uid()
  ) then
    raise exception 'Only participants can view this booking';
  end if;

  select *
  into v_booking
  from public.game_bookings
  where game_id = p_game_id;

  if found then
    return to_jsonb(v_booking);
  end if;

  insert into public.game_bookings (game_id, reference, created_by)
  values (p_game_id, public.make_game_booking_reference(), auth.uid())
  on conflict (game_id) do nothing
  returning * into v_booking;

  if v_booking.id is not null then
    return to_jsonb(v_booking);
  end if;

  select *
  into v_booking
  from public.game_bookings
  where game_id = p_game_id;

  return to_jsonb(v_booking);
end;
$$;

grant execute on function public.make_game_booking_reference() to authenticated;
grant execute on function public.get_or_create_game_booking(uuid) to authenticated;
