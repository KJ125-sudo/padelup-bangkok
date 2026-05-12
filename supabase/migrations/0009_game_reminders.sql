create table public.game_reminders (
  id uuid primary key default gen_random_uuid(),
  game_id uuid not null references public.games(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  minutes_before integer not null default 45 check (minutes_before between 0 and 1440),
  enabled boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (game_id, user_id)
);

create index game_reminders_game_id_idx on public.game_reminders (game_id);
create index game_reminders_user_id_idx on public.game_reminders (user_id);

create trigger game_reminders_set_updated_at
before update on public.game_reminders
for each row execute function public.set_updated_at();

alter table public.game_reminders enable row level security;

create policy "Users can view their own reminders"
on public.game_reminders for select
to authenticated
using (auth.uid() = user_id);

create or replace function public.set_game_reminder(p_game_id uuid, p_enabled boolean, p_minutes_before integer default 45)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_reminder public.game_reminders%rowtype;
begin
  if auth.uid() is null then
    raise exception 'You must be signed in';
  end if;

  if p_minutes_before < 0 or p_minutes_before > 1440 then
    raise exception 'Reminder window is invalid';
  end if;

  if not exists (
    select 1
    from public.game_players
    where game_id = p_game_id
      and user_id = auth.uid()
  ) then
    raise exception 'Only participants can set reminders';
  end if;

  insert into public.game_reminders (game_id, user_id, minutes_before, enabled)
  values (p_game_id, auth.uid(), p_minutes_before, p_enabled)
  on conflict (game_id, user_id) do update
  set enabled = excluded.enabled,
      minutes_before = excluded.minutes_before
  returning * into v_reminder;

  return to_jsonb(v_reminder);
end;
$$;

grant execute on function public.set_game_reminder(uuid, boolean, integer) to authenticated;
