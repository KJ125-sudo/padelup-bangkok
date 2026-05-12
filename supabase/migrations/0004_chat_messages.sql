create table public.chat_messages (
  id uuid primary key default gen_random_uuid(),
  game_id uuid not null references public.games(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  body text not null check (length(trim(body)) > 0 and length(body) <= 1000),
  created_at timestamptz not null default now()
);

create index chat_messages_game_id_created_at_idx on public.chat_messages (game_id, created_at);

alter table public.chat_messages enable row level security;

create policy "Participants can view match messages"
on public.chat_messages for select
to authenticated
using (
  exists (
    select 1
    from public.game_players
    where game_players.game_id = chat_messages.game_id
      and game_players.user_id = auth.uid()
  )
);

create policy "Participants can send match messages"
on public.chat_messages for insert
to authenticated
with check (
  auth.uid() = user_id
  and exists (
    select 1
    from public.game_players
    where game_players.game_id = chat_messages.game_id
      and game_players.user_id = auth.uid()
  )
);
