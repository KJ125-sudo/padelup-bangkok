create type public.friend_status as enum ('pending', 'accepted', 'removed', 'blocked');
create type public.game_invite_status as enum ('pending', 'accepted', 'declined', 'cancelled');

create table public.friendships (
  id uuid primary key default gen_random_uuid(),
  requester_id uuid not null references public.profiles(id) on delete cascade,
  addressee_id uuid not null references public.profiles(id) on delete cascade,
  status public.friend_status not null default 'pending',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (requester_id, addressee_id),
  check (requester_id <> addressee_id)
);

create table public.game_invites (
  id uuid primary key default gen_random_uuid(),
  game_id uuid not null references public.games(id) on delete cascade,
  inviter_id uuid not null references public.profiles(id) on delete cascade,
  invitee_id uuid not null references public.profiles(id) on delete cascade,
  status public.game_invite_status not null default 'pending',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (game_id, inviter_id, invitee_id),
  check (inviter_id <> invitee_id)
);

create index friendships_requester_id_idx on public.friendships (requester_id);
create index friendships_addressee_id_idx on public.friendships (addressee_id);
create index game_invites_game_id_idx on public.game_invites (game_id);
create index game_invites_invitee_id_idx on public.game_invites (invitee_id);

create trigger friendships_set_updated_at
before update on public.friendships
for each row execute function public.set_updated_at();

create trigger game_invites_set_updated_at
before update on public.game_invites
for each row execute function public.set_updated_at();

alter table public.friendships enable row level security;
alter table public.game_invites enable row level security;

create policy "Users can view their friendships"
on public.friendships for select
to authenticated
using (auth.uid() = requester_id or auth.uid() = addressee_id);

create policy "Users can view their game invites"
on public.game_invites for select
to authenticated
using (auth.uid() = inviter_id or auth.uid() = invitee_id);

create or replace function public.send_friend_request(p_user_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_friendship public.friendships%rowtype;
begin
  if auth.uid() is null then
    raise exception 'You must be signed in';
  end if;

  if auth.uid() = p_user_id then
    raise exception 'You cannot add yourself';
  end if;

  if not exists (select 1 from public.profiles where id = p_user_id) then
    raise exception 'Player not found';
  end if;

  select *
  into v_friendship
  from public.friendships
  where (requester_id = auth.uid() and addressee_id = p_user_id)
     or (requester_id = p_user_id and addressee_id = auth.uid())
  limit 1;

  if found then
    update public.friendships
    set status = case when status = 'blocked' then status else 'pending'::public.friend_status end
    where id = v_friendship.id
    returning * into v_friendship;
  else
    insert into public.friendships (requester_id, addressee_id, status)
    values (auth.uid(), p_user_id, 'pending')
    returning * into v_friendship;
  end if;

  return to_jsonb(v_friendship);
end;
$$;

create or replace function public.respond_friend_request(p_friendship_id uuid, p_status text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_friendship public.friendships%rowtype;
begin
  if auth.uid() is null then
    raise exception 'You must be signed in';
  end if;

  if p_status not in ('accepted', 'declined') then
    raise exception 'Invalid friend response';
  end if;

  select *
  into v_friendship
  from public.friendships
  where id = p_friendship_id
    and addressee_id = auth.uid()
  for update;

  if not found then
    raise exception 'Friend request not found';
  end if;

  if p_status = 'declined' then
    update public.friendships
    set status = 'removed'
    where id = p_friendship_id
    returning * into v_friendship;
  else
    update public.friendships
    set status = 'accepted'
    where id = p_friendship_id
    returning * into v_friendship;
  end if;

  return to_jsonb(v_friendship);
end;
$$;

create or replace function public.set_friendship_removed(p_friend_user_id uuid, p_removed boolean)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_friendship public.friendships%rowtype;
begin
  if auth.uid() is null then
    raise exception 'You must be signed in';
  end if;

  select *
  into v_friendship
  from public.friendships
  where ((requester_id = auth.uid() and addressee_id = p_friend_user_id)
      or (requester_id = p_friend_user_id and addressee_id = auth.uid()))
    and status in ('accepted', 'removed')
  for update;

  if not found then
    raise exception 'Friendship not found';
  end if;

  update public.friendships
  set status = case when p_removed then 'removed'::public.friend_status else 'accepted'::public.friend_status end
  where id = v_friendship.id
  returning * into v_friendship;

  return to_jsonb(v_friendship);
end;
$$;

create or replace function public.send_game_invite(p_game_id uuid, p_invitee_id uuid)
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

  if auth.uid() = p_invitee_id then
    raise exception 'You cannot invite yourself';
  end if;

  if not exists (
    select 1
    from public.game_players
    where game_id = p_game_id
      and user_id = auth.uid()
  ) then
    raise exception 'Only game participants can invite players';
  end if;

  if not exists (select 1 from public.profiles where id = p_invitee_id) then
    raise exception 'Invitee not found';
  end if;

  insert into public.game_invites (game_id, inviter_id, invitee_id, status)
  values (p_game_id, auth.uid(), p_invitee_id, 'pending')
  on conflict (game_id, inviter_id, invitee_id) do update
  set status = 'pending'
  returning * into v_invite;

  return to_jsonb(v_invite);
end;
$$;

grant execute on function public.send_friend_request(uuid) to authenticated;
grant execute on function public.respond_friend_request(uuid, text) to authenticated;
grant execute on function public.set_friendship_removed(uuid, boolean) to authenticated;
grant execute on function public.send_game_invite(uuid, uuid) to authenticated;
