-- Maintainers: mark an entry verified (or back to needs review) without sending the
-- whole entry. Same revision check and history as admin_save_amp.
create function public.admin_set_verification(p_slug text, p_verified boolean, p_base_revision integer)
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
  select revision, entry into v_rev, v_entry from public.amps where slug = p_slug for update;
  if not found then
    raise exception 'No catalog entry %', p_slug;
  end if;
  if v_rev <> p_base_revision then
    raise exception 'This entry changed since you opened it (now r%, you edited r%). Reload and try again.', v_rev, p_base_revision
      using errcode = '40001';
  end if;
  v_entry := jsonb_set(v_entry, '{verification}', to_jsonb(case when p_verified then 'verified' else 'needs-review' end));
  perform public._amp_write(v_entry, v_rev + 1, 'admin', case when p_verified then 'Marked verified' else 'Marked needs review' end, (select auth.uid()), false);
  return v_rev + 1;
end;
$$;

revoke execute on function public.admin_set_verification(text, boolean, integer) from public, anon;
grant execute on function public.admin_set_verification(text, boolean, integer) to authenticated;
