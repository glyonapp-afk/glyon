-- Mon carnet d'insuline : tabelle per la sincronizzazione PC / telefono
-- Da incollare in Supabase > SQL Editor > New query > Run (una sola volta)

create table if not exists public.entries (
  user_id    uuid not null default auth.uid() references auth.users(id) on delete cascade,
  id         text not null,
  data       jsonb not null default '{}'::jsonb,
  deleted    boolean not null default false,
  updated_at timestamptz not null default clock_timestamp(),
  primary key (user_id, id)
);

create table if not exists public.settings (
  user_id    uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  data       jsonb not null,
  updated_at timestamptz not null default clock_timestamp()
);

create or replace function public.touch_updated_at() returns trigger
language plpgsql as $$ begin new.updated_at = clock_timestamp(); return new; end $$;

drop trigger if exists entries_touch on public.entries;
create trigger entries_touch before insert or update on public.entries
  for each row execute function public.touch_updated_at();
drop trigger if exists settings_touch on public.settings;
create trigger settings_touch before insert or update on public.settings
  for each row execute function public.touch_updated_at();

create index if not exists entries_user_updated on public.entries (user_id, updated_at);

-- Ognuno vede e modifica SOLO i propri dati
alter table public.entries  enable row level security;
alter table public.settings enable row level security;

drop policy if exists "own entries" on public.entries;
create policy "own entries" on public.entries for all
  using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "own settings" on public.settings;
create policy "own settings" on public.settings for all
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Accesso tramite l'API per gli utenti collegati (necessario se il progetto
-- è stato creato senza "Grant API access to new tables automatically")
grant usage on schema public to authenticated;
grant select, insert, update, delete on public.entries, public.settings to authenticated;

-- "Elimina il mio account": cancella l'utente collegato e (a cascata) tutti i suoi dati
create or replace function public.delete_my_account() returns void
language sql security definer set search_path = '' as $$
  delete from auth.users where id = auth.uid();
$$;
revoke execute on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
