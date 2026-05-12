create table public.game_opposition_ratings (
  id uuid primary key default gen_random_uuid(),
  game_id uuid not null references public.games(id) on delete cascade,
  rater_id uuid not null references public.profiles(id) on delete cascade,
  rated_user_id uuid not null references public.profiles(id) on delete cascade,
  rating text not null check (rating in ('soft', 'balanced', 'strong')),
  delta numeric(4, 2) not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (game_id, rater_id, rated_user_id),
  check (rater_id <> rated_user_id)
);

create table public.rating_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  source_game_id uuid references public.games(id) on delete cascade,
  reason text not null,
  delta numeric(4, 2) not null,
  note text not null default '',
  created_at timestamptz not null default now()
);

create index game_opposition_ratings_game_id_idx on public.game_opposition_ratings (game_id);
create index game_opposition_ratings_rated_user_id_idx on public.game_opposition_ratings (rated_user_id);
create index rating_events_user_id_created_at_idx on public.rating_events (user_id, created_at);

create trigger game_opposition_ratings_set_updated_at
before update on public.game_opposition_ratings
for each row execute function public.set_updated_at();

alter table public.game_opposition_ratings enable row level security;
alter table public.rating_events enable row level security;

create policy "Participants can view opposition ratings"
on public.game_opposition_ratings for select
to authenticated
using (
  exists (
    select 1
    from public.game_players
    where game_players.game_id = game_opposition_ratings.game_id
      and game_players.user_id = auth.uid()
  )
);

create policy "Users can view their rating events"
on public.rating_events for select
to authenticated
using (auth.uid() = user_id);

create or replace function public.rating_delta_from_opposition(p_rating text)
returns numeric
language sql
immutable
as $$
  select case p_rating
    when 'soft' then -0.05
    when 'strong' then 0.05
    else 0
  end;
$$;

create or replace function public.submit_opposition_rating(p_game_id uuid, p_rating text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_game_status public.game_status;
  v_new_delta numeric(4, 2);
  v_old_delta numeric(4, 2);
  v_adjustment numeric(4, 2);
  v_rated_user_id uuid;
  v_count integer := 0;
begin
  if auth.uid() is null then
    raise exception 'You must be signed in to rate a game';
  end if;

  if p_rating not in ('soft', 'balanced', 'strong') then
    raise exception 'Invalid opposition rating';
  end if;

  select status
  into v_game_status
  from public.games
  where id = p_game_id;

  if not found then
    raise exception 'Game not found';
  end if;

  if v_game_status <> 'completed' then
    raise exception 'Only completed games can be rated';
  end if;

  if not exists (
    select 1
    from public.game_players
    where game_id = p_game_id
      and user_id = auth.uid()
  ) then
    raise exception 'Only participants can rate this game';
  end if;

  v_new_delta := public.rating_delta_from_opposition(p_rating);

  for v_rated_user_id in
    select user_id
    from public.game_players
    where game_id = p_game_id
      and user_id <> auth.uid()
  loop
    select delta
    into v_old_delta
    from public.game_opposition_ratings
    where game_id = p_game_id
      and rater_id = auth.uid()
      and rated_user_id = v_rated_user_id;

    v_adjustment := v_new_delta - coalesce(v_old_delta, 0);

    insert into public.game_opposition_ratings (game_id, rater_id, rated_user_id, rating, delta)
    values (p_game_id, auth.uid(), v_rated_user_id, p_rating, v_new_delta)
    on conflict (game_id, rater_id, rated_user_id) do update
    set rating = excluded.rating,
        delta = excluded.delta;

    if v_adjustment <> 0 then
      update public.profiles
      set rating = greatest(1, least(5, rating + v_adjustment))
      where id = v_rated_user_id;

      insert into public.rating_events (user_id, source_game_id, reason, delta, note)
      values (v_rated_user_id, p_game_id, 'opposition_rating', v_adjustment, p_rating);
    end if;

    v_count := v_count + 1;
  end loop;

  if v_count = 0 then
    raise exception 'No opposition players found';
  end if;

  return jsonb_build_object(
    'game_id', p_game_id,
    'rated_players', v_count,
    'rating', p_rating,
    'delta', v_new_delta
  );
end;
$$;

grant execute on function public.submit_opposition_rating(uuid, text) to authenticated;
