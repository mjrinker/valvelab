-- 1. Folders for saved designs: a design sits in at most one folder, named freely by
--    its owner. Folders exist only through the designs in them. The existing owner-only
--    policies already cover the new column.
alter table public.designs
  add column folder text check (folder is null or char_length(trim(folder)) between 1 and 100);

comment on column public.designs.folder is 'Owner''s folder name for grouping designs; null = not in a folder.';

-- 2. Maintainers: add a new catalog entry (e.g. promoted from a design). It starts at
--    revision 1, not yet committed to the repo, so it shows up under "edits not yet in
--    repo" until `npm run catalog:pull` snapshots it.
create function public.admin_create_amp(p_entry jsonb, p_summary text default null)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_slug text := p_entry ->> 'slug';
begin
  if not public.is_admin() then
    raise exception 'Only maintainers can add to the catalog' using errcode = '42501';
  end if;
  if v_slug is null or v_slug !~ '^[a-z0-9][a-z0-9-]{0,119}$' then
    raise exception 'Slug must be lowercase letters, digits and dashes';
  end if;
  if exists (select 1 from public.amps where slug = v_slug) then
    raise exception 'A catalog entry % already exists', v_slug using errcode = '23505';
  end if;
  if jsonb_typeof(p_entry -> 'schematic') is distinct from 'object' then
    raise exception 'The entry needs a schematic';
  end if;
  perform public._amp_write(p_entry, 1, 'admin', left(coalesce(nullif(trim(p_summary), ''), 'Added'), 500), (select auth.uid()), false);
  return v_slug;
end;
$$;

revoke execute on function public.admin_create_amp(jsonb, text) from public, anon;
grant execute on function public.admin_create_amp(jsonb, text) to authenticated;
