create type public.payment_record_status as enum ('created', 'succeeded', 'failed', 'refunded');

create table public.payment_records (
  id uuid primary key default gen_random_uuid(),
  game_id uuid not null references public.games(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  amount integer not null check (amount >= 0),
  currency text not null default 'THB',
  provider text not null default 'mock',
  provider_reference text not null,
  status public.payment_record_status not null default 'created',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index payment_records_game_id_idx on public.payment_records (game_id);
create index payment_records_user_id_idx on public.payment_records (user_id);

create trigger payment_records_set_updated_at
before update on public.payment_records
for each row execute function public.set_updated_at();

alter table public.payment_records enable row level security;

create policy "Users can view their own payment records"
on public.payment_records for select
to authenticated
using (auth.uid() = user_id);

create or replace function public.confirm_mock_payment(p_game_id uuid, p_amount integer)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_payment public.payment_records%rowtype;
begin
  if auth.uid() is null then
    raise exception 'You must be signed in';
  end if;

  if p_amount < 0 then
    raise exception 'Invalid payment amount';
  end if;

  if not exists (
    select 1
    from public.game_players
    where game_id = p_game_id
      and user_id = auth.uid()
  ) then
    raise exception 'Only participants can pay for this game';
  end if;

  insert into public.payment_records (game_id, user_id, amount, provider_reference, status)
  values (
    p_game_id,
    auth.uid(),
    p_amount,
    'mock_' || replace(gen_random_uuid()::text, '-', ''),
    'succeeded'
  )
  returning * into v_payment;

  update public.game_players
  set payment_status = 'paid'
  where game_id = p_game_id
    and user_id = auth.uid();

  return jsonb_build_object(
    'payment_id', v_payment.id,
    'game_id', p_game_id,
    'amount', p_amount,
    'status', v_payment.status,
    'provider_reference', v_payment.provider_reference
  );
end;
$$;

grant execute on function public.confirm_mock_payment(uuid, integer) to authenticated;
