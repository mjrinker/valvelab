-- Reviews can report a part as wrong in the wiring diagram (placement or wires).
do $$
declare c text;
begin
  select conname into c from pg_constraint
  where conrelid = 'public.part_reviews'::regclass and contype = 'c' and pg_get_constraintdef(oid) like '%field%connection%';
  if c is not null then
    execute format('alter table public.part_reviews drop constraint %I', c);
  end if;
end $$;

alter table public.part_reviews
  add constraint part_reviews_field_check
  check (field is null or field in ('value', 'rating', 'connection', 'missing', 'layout', 'other'));
