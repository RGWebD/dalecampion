-- 031: a photo or video clip can sit in a section directly (e.g. a ride clip with no album)
alter table public.photos add column if not exists section_id uuid references public.sections(id) on delete set null;
grant select (section_id) on public.photos to anon, authenticated;
