create or replace function public.recalculate_profile_game_totals(p_user_id uuid)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_games_played integer;
begin
  select count(*)
  into v_games_played
  from public.game_players
  join public.games on games.id = game_players.game_id
  where game_players.user_id = p_user_id
    and games.status = 'completed';

  update public.profiles
  set games_played = v_games_played
  where id = p_user_id;

  return v_games_played;
end;
$$;

create or replace function public.recalculate_game_profile_totals(p_game_id uuid)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid;
  v_count integer := 0;
begin
  for v_user_id in
    select user_id
    from public.game_players
    where game_id = p_game_id
  loop
    perform public.recalculate_profile_game_totals(v_user_id);
    v_count := v_count + 1;
  end loop;

  return v_count;
end;
$$;

create or replace function public.complete_game(p_game_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_game public.games%rowtype;
  v_updated_profiles integer := 0;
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
    raise exception 'Only the host can complete this game';
  end if;

  if v_game.status = 'cancelled' then
    raise exception 'Cancelled games cannot be completed';
  end if;

  update public.games
  set status = 'completed'
  where id = p_game_id
  returning * into v_game;

  v_updated_profiles := public.recalculate_game_profile_totals(p_game_id);

  return jsonb_build_object(
    'game', to_jsonb(v_game),
    'updated_profiles', v_updated_profiles
  );
end;
$$;

grant execute on function public.recalculate_profile_game_totals(uuid) to authenticated;
grant execute on function public.recalculate_game_profile_totals(uuid) to authenticated;
grant execute on function public.complete_game(uuid) to authenticated;
