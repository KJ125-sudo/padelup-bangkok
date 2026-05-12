create or replace function public.complete_game(p_game_id uuid)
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
    raise exception 'Only the host can complete this game';
  end if;

  if v_game.status = 'cancelled' then
    raise exception 'Cancelled games cannot be completed';
  end if;

  update public.games
  set status = 'completed'
  where id = p_game_id
  returning * into v_game;

  return to_jsonb(v_game);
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

  return to_jsonb(v_game);
end;
$$;

create or replace function public.save_game_score(p_game_id uuid, p_score_text text, p_format text default 'best-of-3')
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_game_status public.game_status;
  v_score public.game_scores%rowtype;
begin
  if auth.uid() is null then
    raise exception 'You must be signed in';
  end if;

  if length(trim(p_score_text)) = 0 or length(p_score_text) > 120 then
    raise exception 'Score is invalid';
  end if;

  if p_format not in ('best-of-3', 'one-set', 'tie-break') then
    raise exception 'Score format is invalid';
  end if;

  select status
  into v_game_status
  from public.games
  where id = p_game_id;

  if not found then
    raise exception 'Game not found';
  end if;

  if v_game_status <> 'completed' then
    raise exception 'Only completed games can be scored';
  end if;

  if not exists (
    select 1
    from public.game_players
    where game_id = p_game_id
      and user_id = auth.uid()
  ) then
    raise exception 'Only participants can score this game';
  end if;

  insert into public.game_scores (game_id, submitted_by, score_text, format)
  values (p_game_id, auth.uid(), trim(p_score_text), p_format)
  on conflict (game_id, submitted_by) do update
  set score_text = excluded.score_text,
      format = excluded.format
  returning * into v_score;

  return to_jsonb(v_score);
end;
$$;

drop policy if exists "Participants can insert game scores" on public.game_scores;
drop policy if exists "Users can update their own game scores" on public.game_scores;

create policy "Participants can insert completed game scores"
on public.game_scores for insert
to authenticated
with check (
  auth.uid() = submitted_by
  and exists (
    select 1
    from public.game_players
    join public.games on games.id = game_players.game_id
    where game_players.game_id = game_scores.game_id
      and game_players.user_id = auth.uid()
      and games.status = 'completed'
  )
);

create policy "Users can update their own completed game scores"
on public.game_scores for update
to authenticated
using (auth.uid() = submitted_by)
with check (
  auth.uid() = submitted_by
  and exists (
    select 1
    from public.games
    where games.id = game_scores.game_id
      and games.status = 'completed'
  )
);

grant execute on function public.complete_game(uuid) to authenticated;
grant execute on function public.cancel_game(uuid) to authenticated;
grant execute on function public.save_game_score(uuid, text, text) to authenticated;
