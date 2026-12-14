-- The amp catalog lives in the database.
--
-- Each catalog entry (schematic, layout, build guide, biasing, mods…) is one row
-- in public.amps, stored as JSON in the shape of the app's AmpEntry type.
--
-- How content gets here:
--   * Migrations call public.import_amp(entry, revision, base_revision). New
--     transcriptions arrive this way (generated from src/data/amps/**.amp.ts
--     by `npm run catalog:migration`), and so do snapshots of edits made in the
--     app (downloaded from the maintainer inbox and committed).
--   * Maintainers edit live through admin_save_amp() and apply reviewers'
--     suggested corrections through apply_part_suggestion(). Every change is
--     kept in amp_revisions.
--
-- Revisions: each row has a revision number. committed_revision is the newest
-- revision that is also recorded in a migration; anything newer was edited in
-- the app and should be exported. An imported update that was based on an older
-- revision than the live one (someone edited it here in the meantime) is not
-- applied: it is parked in amp_import_conflicts for a maintainer to resolve.

create table public.amps (
  slug text primary key check (slug ~ '^[a-z0-9][a-z0-9-]{0,119}$'),
  maker text not null,
  family text not null,
  name text not null,
  verification text not null default 'needs-review' check (verification in ('needs-review', 'verified')),
  entry jsonb not null,
  revision integer not null default 1 check (revision > 0),
  committed_revision integer not null default 0,
  updated_at timestamptz not null default now(),
  updated_by uuid references public.profiles (id) on delete set null,
  constraint amps_entry_slug check (entry ->> 'slug' = slug),
  constraint amps_entry_size check (pg_column_size(entry) < 2000000)
);

comment on table public.amps is 'Catalog entries (AmpEntry JSON). Edited only through import_amp / admin_save_amp / apply_part_suggestion.';

create index amps_maker_family_idx on public.amps (maker, family);

create table public.amp_revisions (
  id bigint generated always as identity primary key,
  amp_slug text not null references public.amps (slug) on delete cascade,
  revision integer not null,
  entry jsonb not null,
  source text not null check (source in ('import', 'admin', 'suggestion')),
  summary text check (summary is null or char_length(summary) <= 500),
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  unique (amp_slug, revision)
);

comment on table public.amp_revisions is 'Every version of every catalog entry.';

create table public.amp_import_conflicts (
  id bigint generated always as identity primary key,
  amp_slug text not null,
  entry jsonb not null,
  revision integer not null,
  base_revision integer,
  live_revision integer not null,
  created_at timestamptz not null default now(),
  resolved_at timestamptz,
  resolution text check (resolution is null or resolution in ('taken', 'dismissed'))
);

comment on table public.amp_import_conflicts is 'Imported updates that collided with edits made in the app.';

-- ---------------------------------------------------------------------------
-- Access: the catalog is public to read. Nobody writes tables directly.
-- ---------------------------------------------------------------------------
alter table public.amps enable row level security;
alter table public.amp_revisions enable row level security;
alter table public.amp_import_conflicts enable row level security;

create policy "Catalog is public" on public.amps for select to anon, authenticated using (true);
create policy "Revision history is public" on public.amp_revisions for select to anon, authenticated using (true);
create policy "Maintainers see import conflicts" on public.amp_import_conflicts for select to authenticated using ((select public.is_admin()));

revoke insert, update, delete, truncate on public.amps, public.amp_revisions, public.amp_import_conflicts from anon, authenticated;

-- ---------------------------------------------------------------------------
-- Internal: write a new revision of an entry.
-- ---------------------------------------------------------------------------
create function public._amp_write(p_entry jsonb, p_revision integer, p_source text, p_summary text, p_user uuid, p_committed boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_slug text := p_entry ->> 'slug';
  v_verification text := case when p_entry ->> 'verification' = 'verified' then 'verified' else 'needs-review' end;
begin
  if v_slug is null or p_entry ->> 'maker' is null or p_entry ->> 'name' is null or p_entry ->> 'family' is null then
    raise exception 'Catalog entry needs slug, maker, family and name';
  end if;
  insert into public.amps as a (slug, maker, family, name, verification, entry, revision, committed_revision, updated_at, updated_by)
  values (v_slug, p_entry ->> 'maker', p_entry ->> 'family', p_entry ->> 'name', v_verification, p_entry, p_revision,
          case when p_committed then p_revision else 0 end, now(), p_user)
  on conflict (slug) do update
    set maker = excluded.maker,
        family = excluded.family,
        name = excluded.name,
        verification = excluded.verification,
        entry = excluded.entry,
        revision = excluded.revision,
        committed_revision = case when p_committed then excluded.revision else a.committed_revision end,
        updated_at = now(),
        updated_by = excluded.updated_by;
  insert into public.amp_revisions (amp_slug, revision, entry, source, summary, created_by)
  values (v_slug, p_revision, p_entry, p_source, p_summary, p_user)
  on conflict (amp_slug, revision) do update set entry = excluded.entry, source = excluded.source, summary = excluded.summary;
end;
$$;

revoke execute on function public._amp_write(jsonb, integer, text, text, uuid, boolean) from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- Migrations: bring an entry to `p_revision`.
--   p_base_revision null: a snapshot. Applied if the live row is older (or missing).
--   p_base_revision n:    an update written against revision n. Applied only if the
--                         live row is still at n; otherwise parked as a conflict.
-- Not callable from the API: only migrations (run as the database owner) use it.
-- ---------------------------------------------------------------------------
create function public.import_amp(p_entry jsonb, p_revision integer, p_base_revision integer default null)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_slug text := p_entry ->> 'slug';
  v_live public.amps;
begin
  select * into v_live from public.amps where slug = v_slug;

  if not found then
    perform public._amp_write(p_entry, p_revision, 'import', 'Imported', null, true);
    return 'inserted';
  end if;

  -- Already have exactly this version: just record that it's committed.
  if v_live.revision >= p_revision and v_live.entry = p_entry then
    update public.amps set committed_revision = greatest(committed_revision, p_revision) where slug = v_slug;
    return 'unchanged';
  end if;

  if p_base_revision is null then
    if v_live.revision < p_revision then
      perform public._amp_write(p_entry, p_revision, 'import', 'Imported snapshot', null, true);
      return 'updated';
    end if;
    return 'skipped: live revision is newer';
  end if;

  if v_live.revision = p_base_revision then
    perform public._amp_write(p_entry, p_revision, 'import', 'Imported update', null, true);
    return 'updated';
  end if;

  insert into public.amp_import_conflicts (amp_slug, entry, revision, base_revision, live_revision)
  values (v_slug, p_entry, p_revision, p_base_revision, v_live.revision);
  raise notice 'Catalog import conflict for % (update based on r%, live is r%): parked for a maintainer', v_slug, p_base_revision, v_live.revision;
  return 'conflict';
end;
$$;

revoke execute on function public.import_amp(jsonb, integer, integer) from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- Maintainers: save an edited entry. Fails if someone else saved first.
-- ---------------------------------------------------------------------------
create function public.admin_save_amp(p_slug text, p_entry jsonb, p_base_revision integer, p_summary text default null)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_rev integer;
begin
  if not public.is_admin() then
    raise exception 'Only maintainers can edit the catalog' using errcode = '42501';
  end if;
  if p_entry ->> 'slug' is distinct from p_slug then
    raise exception 'The entry''s slug must stay %', p_slug;
  end if;
  select revision into v_rev from public.amps where slug = p_slug for update;
  if not found then
    raise exception 'No catalog entry %', p_slug;
  end if;
  if v_rev <> p_base_revision then
    raise exception 'This entry changed since you opened it (now r%, you edited r%). Reload and try again.', v_rev, p_base_revision
      using errcode = '40001';
  end if;
  perform public._amp_write(p_entry, v_rev + 1, 'admin', left(coalesce(nullif(trim(p_summary), ''), 'Edited'), 500), (select auth.uid()), false);
  return v_rev + 1;
end;
$$;

revoke execute on function public.admin_save_amp(text, jsonb, integer, text) from public, anon;
grant execute on function public.admin_save_amp(text, jsonb, integer, text) to authenticated;

-- ---------------------------------------------------------------------------
-- Maintainers: apply a reviewer's suggested value or rating to the part, and
-- mark the report fixed.
-- ---------------------------------------------------------------------------
create function public.apply_part_suggestion(p_review_id uuid, p_note text default null)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_review public.part_reviews;
  v_amp public.amps;
  v_idx integer;
  v_old text;
  v_entry jsonb;
  v_who text;
begin
  if not public.is_admin() then
    raise exception 'Only maintainers can edit the catalog' using errcode = '42501';
  end if;
  select * into v_review from public.part_reviews where id = p_review_id;
  if not found or v_review.status <> 'issue' then
    raise exception 'No reported issue with that id';
  end if;
  if v_review.field not in ('value', 'rating') or coalesce(trim(v_review.suggestion), '') = '' then
    raise exception 'Only a suggested value or rating can be applied automatically; edit the entry instead';
  end if;
  select * into v_amp from public.amps where slug = v_review.amp_slug for update;
  if not found then
    raise exception 'No catalog entry %', v_review.amp_slug;
  end if;
  select (ord - 1)::integer into v_idx
  from jsonb_array_elements(v_amp.entry -> 'schematic' -> 'parts') with ordinality as t(part, ord)
  where part ->> 'id' = v_review.part_id;
  if v_idx is null then
    raise exception 'Part % is no longer in %', v_review.part_id, v_review.amp_slug;
  end if;
  v_old := v_amp.entry -> 'schematic' -> 'parts' -> v_idx ->> v_review.field;
  v_entry := jsonb_set(v_amp.entry, array['schematic', 'parts', v_idx::text, v_review.field], to_jsonb(trim(v_review.suggestion)), true);
  select coalesce(display_name, 'a reviewer') into v_who from public.profiles where id = v_review.user_id;
  perform public._amp_write(
    v_entry, v_amp.revision + 1, 'suggestion',
    left(format('%s %s: %s → %s (suggested by %s)', v_review.part_id, v_review.field, coalesce(v_old, '(none)'), trim(v_review.suggestion), coalesce(v_who, 'a reviewer')), 500),
    (select auth.uid()), false);
  perform public.resolve_part_review(p_review_id, 'fixed', coalesce(nullif(trim(p_note), ''), 'Applied your suggestion.'));
  return v_amp.revision + 1;
end;
$$;

revoke execute on function public.apply_part_suggestion(uuid, text) from public, anon;
grant execute on function public.apply_part_suggestion(uuid, text) to authenticated;

-- ---------------------------------------------------------------------------
-- Maintainers: settle a parked import conflict (take the incoming version, or dismiss it).
-- ---------------------------------------------------------------------------
create function public.resolve_import_conflict(p_id bigint, p_take boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_c public.amp_import_conflicts;
  v_rev integer;
begin
  if not public.is_admin() then
    raise exception 'Only maintainers can edit the catalog' using errcode = '42501';
  end if;
  select * into v_c from public.amp_import_conflicts where id = p_id and resolved_at is null for update;
  if not found then
    raise exception 'No open import conflict with that id';
  end if;
  if p_take then
    select revision into v_rev from public.amps where slug = v_c.amp_slug for update;
    perform public._amp_write(v_c.entry, coalesce(v_rev, 0) + 1, 'admin', format('Took imported update r%s over local edits', v_c.revision), (select auth.uid()), false);
  end if;
  update public.amp_import_conflicts set resolved_at = now(), resolution = case when p_take then 'taken' else 'dismissed' end where id = p_id;
end;
$$;

revoke execute on function public.resolve_import_conflict(bigint, boolean) from public, anon;
grant execute on function public.resolve_import_conflict(bigint, boolean) to authenticated;
