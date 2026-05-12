create or replace function public.respond_game_invite(p_invite_id uuid, p_status text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_invite public.game_invites%rowtype;
begin
  if auth.uid() is null then
    raise exception 'You must be signed in';
  end if;

  if p_status not in ('accepted', 'declined') then
    raise exception 'Invalid invite response';
  end if;

  select *
  into v_invite
  from public.game_invites
  where id = p_invite_id
    and invitee_id = auth.uid()
  for update;

  if not found then
    raise exception 'Invite not found';
  end if;

  if v_invite.status <> 'pending' then
    raise exception 'Invite has already been handled';
  end if;

  if p_status = 'accepted' then
    if not exists (
      select 1
      from public.game_players
      where game_id = v_invite.game_id
        and user_id = auth.uid()
    ) then
      perform public.join_game(v_invite.game_id);
    end if;

    update public.game_invites
    set status = 'accepted'
    where id = p_invite_id
    returning * into v_invite;
  else
    update public.game_invites
    set status = 'declined'
    where id = p_invite_id
    returning * into v_invite;
  end if;

  return to_jsonb(v_invite);
end;
$$;

grant execute on function public.respond_game_invite(uuid, text) to authenticated;
