-- Travel Buddy: shared someday list, been-there log and saved adventure plans.
-- Private to the site's admins (Dale + Reese): only admin accounts can read or write. No public access.
create table if not exists public.buddy_places (
  id uuid primary key default gen_random_uuid(),
  kind text not null default 'wish' check (kind in ('wish','been')),
  place_key text not null,            -- 'hs:ginnie', 'osm:node/123', 'wiki:456', 'pin:lat,lng'
  name text not null check (char_length(name) between 1 and 200),
  category text,
  lat double precision, lng double precision,
  address text, url text, maps_url text, img text,
  area text,                           -- e.g. 'High Springs, FL' or 'Asheville, NC'
  note text check (char_length(note) <= 2000),
  visited_on date,
  album_id uuid references public.albums(id) on delete set null,
  added_by text default lower(coalesce(auth.jwt()->>'email','')),
  created_at timestamptz default now(),
  unique (kind, place_key)
);
create table if not exists public.buddy_plans (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 1 and 200),
  area text, lat double precision, lng double precision,
  start_date date, vibe text check (vibe in ('romantic','adventurous','relaxed')),
  days jsonb not null default '[]'::jsonb check (jsonb_typeof(days) = 'array' and pg_column_size(days) < 200000),
  notes text check (char_length(notes) <= 4000),
  added_by text default lower(coalesce(auth.jwt()->>'email','')),
  created_at timestamptz default now(), updated_at timestamptz default now()
);
alter table public.buddy_places enable row level security;
alter table public.buddy_plans enable row level security;
drop policy if exists buddy_places_admin on public.buddy_places;
drop policy if exists buddy_plans_admin on public.buddy_plans;
create policy buddy_places_admin on public.buddy_places for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy buddy_plans_admin on public.buddy_plans for all to authenticated using (public.is_admin()) with check (public.is_admin());
revoke all on public.buddy_places, public.buddy_plans from anon;
grant select, insert, update, delete on public.buddy_places, public.buddy_plans to authenticated;
create index if not exists buddy_places_kind on public.buddy_places(kind, created_at desc);
create index if not exists buddy_plans_created on public.buddy_plans(created_at desc);
