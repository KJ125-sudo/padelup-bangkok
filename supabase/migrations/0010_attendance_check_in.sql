alter table public.game_players
  add column if not exists attendance_status text not null default 'pending'
  check (attendance_status in ('pending', 'checked_in', 'missed', 'excused'));

alter table public.game_players
  add column if not exists no_show_recorded_at timestamptz;

create index if not exists game_players_attendance_status_idx
on public.game_players (attendance_status);

create or replace function public.set_game_check_in(p_game_id uuid, p_checked_in boolean)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_participant public.game_players%rowtype;
begin
  if auth.uid() is null then
    raise exception 'You must be signed in';
  end if;

  update public.game_players
  set checked_in_at = case when p_checked_in then coalesce(checked_in_at, now()) else null end,
      attendance_status = case when p_checked_in then 'checked_in' else 'pending' end
  where game_id = p_game_id
    and user_id = auth.uid()
    and attendance_status <> 'missed'
  returning * into v_participant;

  if not found then
    raise exception 'Only participants can update check-in';
  end if;

  return to_jsonb(v_participant);
end;
$$;

create or replace function public.record_game_no_show(p_game_id uuid, p_user_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_game public.games%rowtype;
  v_participant public.game_players%rowtype;
  v_delta numeric(4, 2) := -0.10;
  v_already_recorded boolean := false;
begin
  if auth.uid() is null then
    raise exception 'You must be signed in';
  end if;

  select *
  into v_game
  from public.games
  where id = p_game_id;

  if not found then
    raise exception 'Game not found';
  end if;

  if v_game.host_id <> auth.uid() then
    raise exception 'Only the host can record attendance';
  end if;

  select *
  into v_participant
  from public.game_players
  where game_id = p_game_id
    and user_id = p_user_id;

  if not found then
    raise exception 'Player is not in this game';
  end if;

  if v_participant.checked_in_at is not null then
    raise exception 'Checked-in players cannot be marked missed';
  end if;

  v_already_recorded := v_participant.no_show_recorded_at is not null;

  update public.game_players
  set attendance_status = 'missed',
      no_show_recorded_at = coalesce(no_show_recorded_at, now())
  where id = v_participant.id
  returning * into v_participant;

  if not v_already_recorded then
    update public.profiles
    set rating = greatest(1, least(5, rating + v_delta))
    where id = p_user_id;

    insert into public.rating_events (user_id, source_game_id, reason, delta, note)
    values (p_user_id, p_game_id, 'no_show', v_delta, 'Missed game check-in');
  end if;

  return to_jsonb(v_participant);
end;
$$;

grant execute on function public.set_game_check_in(uuid, boolean) to authenticated;
grant execute on function public.record_game_no_show(uuid, uuid) to authenticated;
