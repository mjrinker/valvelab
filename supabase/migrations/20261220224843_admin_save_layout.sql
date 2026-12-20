-- Maintainers: replace an entry's wiring layout without sending the whole entry.
-- Same stale-revision check and history as admin_save_amp.
create function public.admin_save_layout(p_slug text, p_layout jsonb, p_base_revision integer, p_summary text default null)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_rev integer;
  v_entry jsonb;
begin
  if not public.is_admin() then
    raise exception 'Only maintainers can edit the catalog' using errcode = '42501';
  end if;
  if jsonb_typeof(p_layout) is distinct from 'object' or jsonb_typeof(p_layout -> 'chassis') is distinct from 'object' then
    raise exception 'That isn''t a wiring layout';
  end if;
  select revision, entry into v_rev, v_entry from public.amps where slug = p_slug for update;
  if not found then
    raise exception 'No catalog entry %', p_slug;
  end if;
  if v_rev <> p_base_revision then
    raise exception 'This entry changed since you opened it (now r%, you edited r%). Reload and try again.', v_rev, p_base_revision
      using errcode = '40001';
  end if;
  v_entry := jsonb_set(v_entry, '{layout}', p_layout);
  perform public._amp_write(v_entry, v_rev + 1, 'admin', left(coalesce(nullif(trim(p_summary), ''), 'Wiring layout edited'), 500), (select auth.uid()), false);
  return v_rev + 1;
end;
$$;

revoke execute on function public.admin_save_layout(text, jsonb, integer, text) from public, anon;
grant execute on function public.admin_save_layout(text, jsonb, integer, text) to authenticated;
