create table public.game_scores (
  id uuid primary key default gen_random_uuid(),
  game_id uuid not null references public.games(id) on delete cascade,
  submitted_by uuid not null references public.profiles(id) on delete cascade,
  score_text text not null check (length(trim(score_text)) > 0 and length(score_text) <= 120),
  format text not null check (format in ('best-of-3', 'one-set', 'tie-break')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (game_id, submitted_by)
);

create index game_scores_game_id_idx on public.game_scores (game_id);
create index game_scores_submitted_by_idx on public.game_scores (submitted_by);

create trigger game_scores_set_updated_at
before update on public.game_scores
for each row execute function public.set_updated_at();

alter table public.game_scores enable row level security;

create policy "Participants can view game scores"
on public.game_scores for select
to authenticated
using (
  exists (
    select 1
    from public.game_players
    where game_players.game_id = game_scores.game_id
      and game_players.user_id = auth.uid()
  )
);

create policy "Participants can insert game scores"
on public.game_scores for insert
to authenticated
with check (
  auth.uid() = submitted_by
  and exists (
    select 1
    from public.game_players
    where game_players.game_id = game_scores.game_id
      and game_players.user_id = auth.uid()
  )
);

create policy "Users can update their own game scores"
on public.game_scores for update
to authenticated
using (auth.uid() = submitted_by)
with check (auth.uid() = submitted_by);
