-- Display preferences (value notation, viewer defaults), kept with the account so they
-- follow the user between devices. Users may update only their own row (existing policy)
-- and, with this grant, only these columns.
alter table public.profiles
  add column preferences jsonb not null default '{}'::jsonb
    check (jsonb_typeof(preferences) = 'object' and pg_column_size(preferences) < 8000);

grant update (display_name, avatar_url, preferences) on table public.profiles to authenticated;
