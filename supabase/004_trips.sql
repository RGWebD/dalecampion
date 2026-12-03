-- 004: park links + trip planner
alter table public.parks add column if not exists website text, add column if not exists maps_url text;
update public.parks p set website = v.u from (values ('acad','https://www.nps.gov/acad/index.htm'), ('npsa','https://www.nps.gov/npsa/index.htm'), ('arch','https://www.nps.gov/arch/index.htm'), ('badl','https://www.nps.gov/badl/index.htm'), ('bibe','https://www.nps.gov/bibe/index.htm'), ('bisc','https://www.nps.gov/bisc/index.htm'), ('blca','https://www.nps.gov/blca/index.htm'), ('brca','https://www.nps.gov/brca/index.htm'), ('cany','https://www.nps.gov/cany/index.htm'), ('care','https://www.nps.gov/care/index.htm'), ('cave','https://www.nps.gov/cave/index.htm'), ('chis','https://www.nps.gov/chis/index.htm'), ('cong','https://www.nps.gov/cong/index.htm'), ('crla','https://www.nps.gov/crla/index.htm'), ('cuva','https://www.nps.gov/cuva/index.htm'), ('deva','https://www.nps.gov/deva/index.htm'), ('dena','https://www.nps.gov/dena/index.htm'), ('drto','https://www.nps.gov/drto/index.htm'), ('ever','https://www.nps.gov/ever/index.htm'), ('gaar','https://www.nps.gov/gaar/index.htm'), ('jeff','https://www.nps.gov/jeff/index.htm'), ('glba','https://www.nps.gov/glba/index.htm'), ('glac','https://www.nps.gov/glac/index.htm'), ('grca','https://www.nps.gov/grca/index.htm'), ('grte','https://www.nps.gov/grte/index.htm'), ('grba','https://www.nps.gov/grba/index.htm'), ('grsa','https://www.nps.gov/grsa/index.htm'), ('grsm','https://www.nps.gov/grsm/index.htm'), ('gumo','https://www.nps.gov/gumo/index.htm'), ('hale','https://www.nps.gov/hale/index.htm'), ('havo','https://www.nps.gov/havo/index.htm'), ('hosp','https://www.nps.gov/hosp/index.htm'), ('indu','https://www.nps.gov/indu/index.htm'), ('isro','https://www.nps.gov/isro/index.htm'), ('jotr','https://www.nps.gov/jotr/index.htm'), ('katm','https://www.nps.gov/katm/index.htm'), ('kefj','https://www.nps.gov/kefj/index.htm'), ('kova','https://www.nps.gov/kova/index.htm'), ('lacl','https://www.nps.gov/lacl/index.htm'), ('lavo','https://www.nps.gov/lavo/index.htm'), ('maca','https://www.nps.gov/maca/index.htm'), ('meve','https://www.nps.gov/meve/index.htm'), ('mora','https://www.nps.gov/mora/index.htm'), ('neri','https://www.nps.gov/neri/index.htm'), ('noca','https://www.nps.gov/noca/index.htm'), ('olym','https://www.nps.gov/olym/index.htm'), ('pefo','https://www.nps.gov/pefo/index.htm'), ('pinn','https://www.nps.gov/pinn/index.htm'), ('redw','https://www.nps.gov/redw/index.htm'), ('romo','https://www.nps.gov/romo/index.htm'), ('sagu','https://www.nps.gov/sagu/index.htm'), ('sequ','https://www.nps.gov/seki/index.htm'), ('kica','https://www.nps.gov/seki/index.htm'), ('shen','https://www.nps.gov/shen/index.htm'), ('thro','https://www.nps.gov/thro/index.htm'), ('viis','https://www.nps.gov/viis/index.htm'), ('voya','https://www.nps.gov/voya/index.htm'), ('whsa','https://www.nps.gov/whsa/index.htm'), ('wica','https://www.nps.gov/wica/index.htm'), ('wrst','https://www.nps.gov/wrst/index.htm'), ('yell','https://www.nps.gov/yell/index.htm'), ('yose','https://www.nps.gov/yose/index.htm'), ('zion','https://www.nps.gov/zion/index.htm')) as v(c,u) where p.code = v.c and p.website is null;

create table if not exists public.trips (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  start_date date,
  end_date date,
  notes text,
  park_ids uuid[] not null default '{}',
  visibility text not null default 'private' check (visibility in ('public','private')),
  status text not null default 'planned' check (status in ('planned','done')),
  album_id uuid references public.albums(id) on delete set null,
  miles numeric,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);
alter table public.trips enable row level security;
create policy trips_read on public.trips for select using (visibility = 'public' or public.is_admin());
create policy trips_write on public.trips for all to authenticated using (public.is_admin()) with check (public.is_admin());
grant select on public.trips to anon, authenticated;
grant insert, update, delete on public.trips to authenticated;
