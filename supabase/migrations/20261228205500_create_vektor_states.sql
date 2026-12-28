-- Vektor synced per-user state table with strict RLS and least-privilege grants
create table if not exists public.vektor_states (
  user_id uuid primary key references auth.users (id) on delete cascade,
  schema_version integer not null default 1 check (schema_version >= 1),
  payload jsonb not null default '{}'::jsonb
    check (jsonb_typeof(payload) = 'object' and octet_length(payload::text) <= 2097152),
  client_updated_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace function public.vektor_set_updated_at()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

revoke execute on function public.vektor_set_updated_at() from public, anon;
grant execute on function public.vektor_set_updated_at() to authenticated, service_role;

drop trigger if exists trg_vektor_states_updated_at on public.vektor_states;
create trigger trg_vektor_states_updated_at
  before update on public.vektor_states
  for each row
  execute function public.vektor_set_updated_at();

revoke all on table public.vektor_states from public, anon, authenticated;
grant select, insert, update, delete on table public.vektor_states to authenticated;
grant select, insert, update, delete on table public.vektor_states to service_role;

alter table public.vektor_states enable row level security;

drop policy if exists "vektor_states_select_own" on public.vektor_states;
create policy "vektor_states_select_own"
  on public.vektor_states
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "vektor_states_insert_own" on public.vektor_states;
create policy "vektor_states_insert_own"
  on public.vektor_states
  for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "vektor_states_update_own" on public.vektor_states;
create policy "vektor_states_update_own"
  on public.vektor_states
  for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "vektor_states_delete_own" on public.vektor_states;
create policy "vektor_states_delete_own"
  on public.vektor_states
  for delete
  to authenticated
  using ((select auth.uid()) = user_id);
