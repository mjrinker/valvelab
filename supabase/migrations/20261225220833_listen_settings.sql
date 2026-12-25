-- Control and speaker settings saved from the Listen and Sound pages.
-- Same rules as designs: each row belongs to one user, who alone can see or change it.

create table public.listen_settings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 200),
  data jsonb not null,
  saved_at timestamptz not null default now(),
  constraint listen_settings_size check (pg_column_size(data) < 20000)
);

comment on table public.listen_settings is 'Amp settings saved by users: control positions by role, and speakers.';

create index listen_settings_user_id_idx on public.listen_settings (user_id);

alter table public.listen_settings enable row level security;

create policy "Users can read their own settings"
  on public.listen_settings for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "Users can create their own settings"
  on public.listen_settings for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy "Users can update their own settings"
  on public.listen_settings for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "Users can delete their own settings"
  on public.listen_settings for delete
  to authenticated
  using ((select auth.uid()) = user_id);

revoke all on table public.listen_settings from anon;
grant select, insert, update, delete on table public.listen_settings to authenticated;
