-- 005: Motorcycle Adventures (road atlas). Researched rides ship as static JSON (site/assets/data/rides.json);
-- these tables hold Dale's own data. Anyone can read rows marked public; only the admin can write.
create table if not exists public.custom_rides (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 120),
  line text not null,                         -- encoded polyline (precision 5)
  waypoints jsonb not null default '[]',      -- [[lat,lng],...] clicked or imported
  source text not null default 'drawn' check (source in ('drawn','gpx')),
  snapped boolean not null default false,
  miles numeric check (miles >= 0 and miles < 20000),
  ridden_on date,
  bike text check (char_length(bike) <= 120),
  notes text check (char_length(notes) <= 5000),
  rating int check (rating between 1 and 5),
  photo_ids uuid[] not null default '{}',
  uploads jsonb not null default '[]',        -- [{p:'rides/..jpg', t:'rides/.._t.jpg'}]
  twist int check (twist between 1 and 5),
  visibility text not null default 'private' check (visibility in ('public','private')),
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);
create table if not exists public.ride_log (
  id uuid primary key default gen_random_uuid(),
  ride_id text not null check (ride_id ~ '^[a-z0-9-]{2,60}$'),   -- id from rides.json
  status text not null default 'wishlist' check (status in ('wishlist','ridden')),
  ridden_on date,
  bike text check (char_length(bike) <= 120),
  notes text check (char_length(notes) <= 5000),
  rating int check (rating between 1 and 5),
  photo_ids uuid[] not null default '{}',
  uploads jsonb not null default '[]',
  visibility text not null default 'private' check (visibility in ('public','private')),
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);
create index if not exists ride_log_ride_idx on public.ride_log(ride_id);
alter table public.custom_rides enable row level security;
alter table public.ride_log enable row level security;
drop policy if exists custom_rides_read on public.custom_rides;
drop policy if exists custom_rides_write on public.custom_rides;
drop policy if exists ride_log_read on public.ride_log;
drop policy if exists ride_log_write on public.ride_log;
create policy custom_rides_read on public.custom_rides for select using (visibility = 'public' or public.is_admin());
create policy custom_rides_write on public.custom_rides for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy ride_log_read on public.ride_log for select using (visibility = 'public' or public.is_admin());
create policy ride_log_write on public.ride_log for all to authenticated using (public.is_admin()) with check (public.is_admin());
grant select on public.custom_rides, public.ride_log to anon, authenticated;
grant insert, update, delete on public.custom_rides, public.ride_log to authenticated;
