-- Community review of catalog entries.
--
-- Catalog amps are published as "needs review". Signed-in users check each part
-- against their own copy of the original schematic and either confirm it or
-- report an issue, then give the entry an overall sign-off. A maintainer flips
-- an entry to "verified" in the catalog source once the reviews support it.
--
-- Everything here is public to read (reviews are shown to all visitors) and
-- each user can only write their own rows.

-- ---------------------------------------------------------------------------
-- Public profile: the name and avatar shown next to a review.
-- Copied from the Google account at sign-up; nothing else is exposed.
-- ---------------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text check (display_name is null or char_length(display_name) <= 100),
  avatar_url text check (avatar_url is null or char_length(avatar_url) <= 500),
  created_at timestamptz not null default now()
);

comment on table public.profiles is 'Public display name/avatar for reviewers.';

alter table public.profiles enable row level security;

create policy "Profiles are public"
  on public.profiles for select
  to anon, authenticated
  using (true);

create policy "Users can update their own profile"
  on public.profiles for update
  to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

revoke insert, delete on table public.profiles from anon, authenticated;
revoke update on table public.profiles from anon;

create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name, avatar_url)
  values (
    new.id,
    left(coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name'), 100),
    left(new.raw_user_meta_data ->> 'avatar_url', 500)
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

revoke execute on function public.handle_new_user() from public, anon, authenticated;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Existing users.
insert into public.profiles (id, display_name, avatar_url)
select
  id,
  left(coalesce(raw_user_meta_data ->> 'full_name', raw_user_meta_data ->> 'name'), 100),
  left(raw_user_meta_data ->> 'avatar_url', 500)
from auth.users
on conflict (id) do nothing;

-- ---------------------------------------------------------------------------
-- Per-part reviews: one per user per part per amp.
-- ---------------------------------------------------------------------------
create table public.part_reviews (
  id uuid primary key default gen_random_uuid(),
  amp_slug text not null check (char_length(amp_slug) between 1 and 120),
  part_id text not null check (char_length(part_id) between 1 and 60),
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  status text not null check (status in ('ok', 'issue')),
  -- What's wrong, for status = 'issue'
  field text check (field is null or field in ('value', 'rating', 'connection', 'missing', 'other')),
  suggestion text check (suggestion is null or char_length(suggestion) <= 200),
  comment text check (comment is null or char_length(comment) <= 2000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (amp_slug, part_id, user_id),
  constraint part_reviews_issue_has_field check (status = 'ok' or field is not null)
);

comment on table public.part_reviews is 'Community confirmation or issue reports for individual parts of catalog schematics.';

create index part_reviews_amp_idx on public.part_reviews (amp_slug);

alter table public.part_reviews enable row level security;

create policy "Part reviews are public"
  on public.part_reviews for select
  to anon, authenticated
  using (true);

create policy "Users can add their own part reviews"
  on public.part_reviews for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy "Users can update their own part reviews"
  on public.part_reviews for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "Users can delete their own part reviews"
  on public.part_reviews for delete
  to authenticated
  using ((select auth.uid()) = user_id);

revoke insert, update, delete on table public.part_reviews from anon;

create trigger part_reviews_set_updated_at
  before update on public.part_reviews
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Overall sign-off: one per user per amp.
-- ---------------------------------------------------------------------------
create table public.amp_signoffs (
  id uuid primary key default gen_random_uuid(),
  amp_slug text not null check (char_length(amp_slug) between 1 and 120),
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  verdict text not null check (verdict in ('approve', 'changes')),
  comment text check (comment is null or char_length(comment) <= 2000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (amp_slug, user_id)
);

comment on table public.amp_signoffs is 'A reviewer''s overall verdict on a catalog entry.';

create index amp_signoffs_amp_idx on public.amp_signoffs (amp_slug);

alter table public.amp_signoffs enable row level security;

create policy "Sign-offs are public"
  on public.amp_signoffs for select
  to anon, authenticated
  using (true);

create policy "Users can add their own sign-off"
  on public.amp_signoffs for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy "Users can update their own sign-off"
  on public.amp_signoffs for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "Users can delete their own sign-off"
  on public.amp_signoffs for delete
  to authenticated
  using ((select auth.uid()) = user_id);

revoke insert, update, delete on table public.amp_signoffs from anon;

create trigger amp_signoffs_set_updated_at
  before update on public.amp_signoffs
  for each row execute function public.set_updated_at();
