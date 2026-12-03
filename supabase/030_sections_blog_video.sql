-- 030: Sections (National Park Trips, Family, Europe & Overseas), blog posts, video clips
-- Reads are gated by visibility; every write is admin-only (public.is_admin()).

create table if not exists public.sections (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null check (slug ~ '^[a-z0-9-]{2,60}$'),
  title text not null check (char_length(title) between 1 and 80),
  theme text not null default 'journal' check (theme in ('passport','scrapbook','overseas','journal')),
  tagline text check (char_length(tagline) <= 200),
  intro text check (char_length(intro) <= 3000),
  cover_photo_id uuid references public.photos(id) on delete set null,
  default_album_visibility text not null default 'public' check (default_album_visibility in ('public','unlisted','private')),
  sort int not null default 0,
  is_builtin boolean not null default false,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);
alter table public.sections enable row level security;
drop policy if exists sections_read on public.sections;
drop policy if exists sections_write on public.sections;
create policy sections_read on public.sections for select using (true);
create policy sections_write on public.sections for all to authenticated using (public.is_admin()) with check (public.is_admin());
grant select on public.sections to anon, authenticated;
grant insert, update, delete on public.sections to authenticated;

insert into public.sections (slug, title, theme, tagline, intro, default_album_visibility, sort, is_builtin) values
 ('national-park-trips', 'National Park Trips', 'passport', 'Every park, every stamp, every trail.', 'Our trips through the national parks: the photos, the short video clips and the stories behind them.', 'public', 1, true),
 ('family', 'Family', 'scrapbook', 'The people we love, the moments we keep.', 'Family photos, gatherings and everyday moments, kept together like a scrapbook. Albums here can be private or link-only.', 'private', 2, true),
 ('europe-overseas', 'Europe & Overseas', 'overseas', 'Across the ocean, passport in hand.', 'Our trips abroad: Europe and everywhere else overseas, pinned on a world map.', 'public', 3, true)
on conflict (slug) do nothing;

-- albums belong to a section (existing albums default to National Park Trips) + optional manual map pin for overseas albums
alter table public.albums add column if not exists section_id uuid references public.sections(id) on delete set null;
alter table public.albums add column if not exists pin_lat double precision;
alter table public.albums add column if not exists pin_lng double precision;
alter table public.albums add column if not exists country text;
update public.albums set section_id = (select id from public.sections where slug = 'national-park-trips') where section_id is null;
create or replace function public.album_default_section() returns trigger language plpgsql set search_path = public as $$
begin
  if new.section_id is null then select id into new.section_id from public.sections where slug = 'national-park-trips'; end if;
  return new;
end $$;
drop trigger if exists albums_default_section on public.albums;
create trigger albums_default_section before insert on public.albums for each row execute function public.album_default_section();
create index if not exists albums_section_idx on public.albums(section_id);

-- photos can also be video clips: path_video holds the MP4, path_display/path_thumb hold the poster frame
alter table public.photos add column if not exists media_kind text not null default 'photo';
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'photos_media_kind_check') then
    alter table public.photos add constraint photos_media_kind_check check (media_kind in ('photo','video'));
  end if;
end $$;
alter table public.photos add column if not exists path_video text;
alter table public.photos add column if not exists duration_s numeric;
alter table public.photos add column if not exists video_codec text;

grant select (section_id, pin_lat, pin_lng, country) on public.albums to anon, authenticated;
grant select (media_kind, path_video, duration_s, video_codec) on public.photos to anon, authenticated;

-- blog posts
create table if not exists public.posts (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null check (slug ~ '^[a-z0-9-]{1,90}$'),
  title text not null default '' check (char_length(title) <= 200),
  excerpt text check (char_length(excerpt) <= 600),
  body_html text not null default '',
  cover_photo_id uuid references public.photos(id) on delete set null,
  section_id uuid references public.sections(id) on delete set null,
  album_id uuid references public.albums(id) on delete set null,
  park_id uuid references public.parks(id) on delete set null,
  trip_id uuid references public.trips(id) on delete set null,
  ride_id text check (ride_id is null or ride_id ~ '^[a-z0-9-]{2,60}$'),
  custom_ride_id uuid references public.custom_rides(id) on delete set null,
  status text not null default 'draft' check (status in ('draft','published','unlisted','private')),
  share_token text unique not null default encode(gen_random_bytes(9), 'hex'),
  posted_on date not null default current_date,
  published_at timestamptz,
  is_sample boolean not null default false,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);
create index if not exists posts_section_idx on public.posts(section_id);
alter table public.posts enable row level security;
drop policy if exists posts_read on public.posts;
drop policy if exists posts_write on public.posts;
create policy posts_read on public.posts for select using (status = 'published' or public.is_admin());
create policy posts_write on public.posts for all to authenticated using (public.is_admin()) with check (public.is_admin());
revoke all on public.posts from anon, authenticated;
grant select (id, slug, title, excerpt, body_html, cover_photo_id, section_id, album_id, park_id, trip_id, ride_id, custom_ride_id, status, posted_on, published_at, is_sample, created_at, updated_at) on public.posts to anon, authenticated;
grant select (share_token) on public.posts to authenticated;
grant insert, update, delete on public.posts to authenticated;

-- unlisted / private post by secret link (also used when signed in)
create or replace function public.post_by_token(tok text) returns json
language sql stable security definer set search_path = public as $$
  select to_jsonb(p) - 'share_token' from posts p
  where p.share_token = tok and (p.status in ('published','unlisted') or public.is_admin());
$$;
grant execute on function public.post_by_token(text) to anon, authenticated;

-- the media bucket now also accepts MP4/WebM video clips (50 MB per file, same as before)
update storage.buckets set allowed_mime_types = array['image/webp','image/jpeg','image/png','video/mp4','video/webm'] where id = 'media';
