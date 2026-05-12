create or replace function public.cancel_game(p_game_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_game public.games%rowtype;
  v_refunded_payments integer := 0;
  v_refunded_participants integer := 0;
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

  update public.payment_records
  set status = 'refunded'
  where game_id = p_game_id
    and status = 'succeeded';

  get diagnostics v_refunded_payments = row_count;

  update public.game_players
  set payment_status = 'refunded'
  where game_id = p_game_id
    and payment_status = 'paid';

  get diagnostics v_refunded_participants = row_count;

  return jsonb_build_object(
    'game', to_jsonb(v_game),
    'refunded_payments', v_refunded_payments,
    'refunded_participants', v_refunded_participants
  );
end;
$$;

grant execute on function public.cancel_game(uuid) to authenticated;
