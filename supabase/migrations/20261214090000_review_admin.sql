-- Maintainer triage of community reviews.
--
-- Reported issues stay "open" until a maintainer marks them fixed (the catalog
-- entry was corrected) or declined (the drawing was right after all), with a
-- note the reporter can see.
--
-- Make someone a maintainer in the Supabase SQL editor:
--   update public.profiles set is_admin = true
--   where id = (select id from auth.users where email = 'you@example.com');

-- ---------------------------------------------------------------------------
-- Maintainer flag. Users may still edit their name/avatar, but not this column.
-- ---------------------------------------------------------------------------
alter table public.profiles add column is_admin boolean not null default false;

revoke update on table public.profiles from authenticated;
grant update (display_name, avatar_url) on table public.profiles to authenticated;

create function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((select p.is_admin from public.profiles p where p.id = (select auth.uid())), false);
$$;

revoke execute on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated;

-- ---------------------------------------------------------------------------
-- Resolution of reported issues.
-- ---------------------------------------------------------------------------
alter table public.part_reviews
  add column resolution text check (resolution is null or resolution in ('fixed', 'declined')),
  add column resolution_note text check (resolution_note is null or char_length(resolution_note) <= 2000),
  add column resolved_by uuid references public.profiles (id) on delete set null,
  add column resolved_at timestamptz;

-- Authors may not write the resolution columns themselves.
revoke insert, update on table public.part_reviews from authenticated;
grant insert (amp_slug, part_id, user_id, status, field, suggestion, comment) on table public.part_reviews to authenticated;
-- PostgREST upserts set every column they send, so the key columns need update too (RLS still pins user_id).
grant update (amp_slug, part_id, user_id, status, field, suggestion, comment) on table public.part_reviews to authenticated;

-- If the author changes what they reported, it's a new report: reopen it.
create function public.part_reviews_reopen_on_edit()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if (new.status, new.field, new.suggestion) is distinct from (old.status, old.field, old.suggestion)
     and new.resolved_at is not distinct from old.resolved_at then
    new.resolution = null;
    new.resolution_note = null;
    new.resolved_by = null;
    new.resolved_at = null;
  end if;
  return new;
end;
$$;

create trigger part_reviews_reopen_on_edit
  before update on public.part_reviews
  for each row execute function public.part_reviews_reopen_on_edit();

-- Maintainers resolve (or reopen, with p_resolution null) an issue through this function only.
create function public.resolve_part_review(p_id uuid, p_resolution text, p_note text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'Only maintainers can resolve reviews' using errcode = '42501';
  end if;
  if p_resolution is not null and p_resolution not in ('fixed', 'declined') then
    raise exception 'Resolution must be fixed, declined or null';
  end if;
  update public.part_reviews
  set resolution = p_resolution,
      resolution_note = case when p_resolution is null then null else nullif(left(trim(p_note), 2000), '') end,
      resolved_by = case when p_resolution is null then null else (select auth.uid()) end,
      resolved_at = case when p_resolution is null then null else now() end
  where id = p_id and status = 'issue';
  if not found then
    raise exception 'No reported issue with that id';
  end if;
end;
$$;

revoke execute on function public.resolve_part_review(uuid, text, text) from public, anon;
grant execute on function public.resolve_part_review(uuid, text, text) to authenticated;

create index part_reviews_open_issues_idx on public.part_reviews (updated_at desc)
  where status = 'issue' and resolution is null;
