-- Maintainers: change one part's fields without sending the whole entry. Only ref,
-- value, rating, panel, role and label can be set; null removes the field. Same
-- stale-revision check and history as admin_save_amp.
create function public.admin_update_part(p_slug text, p_part_id text, p_set jsonb, p_base_revision integer, p_summary text default null)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_rev integer;
  v_entry jsonb;
  v_idx integer;
  v_part jsonb;
  v_key text;
begin
  if not public.is_admin() then
    raise exception 'Only maintainers can edit the catalog' using errcode = '42501';
  end if;
  if jsonb_typeof(p_set) is distinct from 'object' or exists (
    select 1 from jsonb_object_keys(p_set) k where k not in ('ref', 'value', 'rating', 'panel', 'role', 'label')
  ) then
    raise exception 'Only ref, value, rating, panel, role and label can be changed here';
  end if;
  select revision, entry into v_rev, v_entry from public.amps where slug = p_slug for update;
  if not found then
    raise exception 'No catalog entry %', p_slug;
  end if;
  if v_rev <> p_base_revision then
    raise exception 'This entry changed since you opened it (now r%, you edited r%). Reload and try again.', v_rev, p_base_revision
      using errcode = '40001';
  end if;
  select i - 1, p into v_idx, v_part
  from jsonb_array_elements(v_entry -> 'schematic' -> 'parts') with ordinality as t(p, i)
  where p ->> 'id' = p_part_id;
  if v_part is null then
    raise exception 'No part % in %', p_part_id, p_slug;
  end if;
  for v_key in select jsonb_object_keys(p_set) loop
    if jsonb_typeof(p_set -> v_key) = 'null' then
      v_part := v_part - v_key;
    elsif jsonb_typeof(p_set -> v_key) = 'string' and char_length(p_set ->> v_key) <= 2000 then
      v_part := jsonb_set(v_part, array[v_key], p_set -> v_key);
    else
      raise exception 'Bad value for %', v_key;
    end if;
  end loop;
  v_entry := jsonb_set(v_entry, array['schematic', 'parts', v_idx::text], v_part);
  perform public._amp_write(v_entry, v_rev + 1, 'admin', left(coalesce(nullif(trim(p_summary), ''), 'Edited'), 500), (select auth.uid()), false);
  return v_rev + 1;
end;
$$;

revoke execute on function public.admin_update_part(text, text, jsonb, integer, text) from public, anon;
grant execute on function public.admin_update_part(text, text, jsonb, integer, text) to authenticated;
