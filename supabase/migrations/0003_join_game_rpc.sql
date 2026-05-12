create or replace function public.join_game(p_game_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_game public.games%rowtype;
  v_player_count integer;
  v_next_status public.game_status;
begin
  if auth.uid() is null then
    raise exception 'You must be signed in to join a game';
  end if;

  select *
  into v_game
  from public.games
  where id = p_game_id
  for update;

  if not found then
    raise exception 'Game not found';
  end if;

  if v_game.status not in ('open', 'full') then
    raise exception 'This game is not open for joining';
  end if;

  if exists (
    select 1
    from public.game_players
    where game_id = p_game_id
      and user_id = auth.uid()
  ) then
    raise exception 'You are already in this game';
  end if;

  select count(*)
  into v_player_count
  from public.game_players
  where game_id = p_game_id;

  if v_player_count >= v_game.max_players then
    update public.games
    set status = 'full'
    where id = p_game_id;

    raise exception 'This game is full';
  end if;

  insert into public.game_players (game_id, user_id, role, payment_status)
  values (p_game_id, auth.uid(), 'player', 'pending');

  v_next_status := case
    when v_player_count + 1 >= v_game.max_players then 'full'::public.game_status
    else 'open'::public.game_status
  end;

  update public.games
  set status = v_next_status
  where id = p_game_id;

  return jsonb_build_object(
    'game_id', p_game_id,
    'player_count', v_player_count + 1,
    'status', v_next_status
  );
end;
$$;

grant execute on function public.join_game(uuid) to authenticated;
