-- User-saved schematic designs.
-- Every row belongs to exactly one user; Row Level Security ensures a user
-- can only ever see or change their own rows. Signed-out visitors get nothing.

create table public.designs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 200),
  based_on text check (based_on is null or char_length(based_on) <= 200),
  schematic jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- Keep a single design to a sane size (~1 MB) on the free tier.
  constraint designs_schematic_size check (pg_column_size(schematic) < 1000000)
);

comment on table public.designs is 'Schematics saved by users (forked from the catalog or drawn from scratch).';

create index designs_user_id_updated_at_idx on public.designs (user_id, updated_at desc);

-- Row Level Security: on, with owner-only policies.
alter table public.designs enable row level security;

create policy "Users can read their own designs"
  on public.designs for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "Users can create their own designs"
  on public.designs for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy "Users can update their own designs"
  on public.designs for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "Users can delete their own designs"
  on public.designs for delete
  to authenticated
  using ((select auth.uid()) = user_id);

-- The anonymous role has no business with this table at all.
revoke all on table public.designs from anon;

-- Keep updated_at current on every change.
create function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger designs_set_updated_at
  before update on public.designs
  for each row execute function public.set_updated_at();
