-- dalecampion.com schema: owner-only writes, public reads gated by visibility
create extension if not exists pgcrypto;
create schema if not exists private;

create table public.admin_emails (email text primary key check (email = lower(email)), added_at timestamptz default now());
alter table public.admin_emails enable row level security;

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.admin_emails a where a.email = lower(coalesce(auth.jwt()->>'email','')));
$$;
grant execute on function public.is_admin() to anon, authenticated;

create policy admin_emails_admin_all on public.admin_emails for all to authenticated using (public.is_admin()) with check (public.is_admin());

create table public.site (
  id int primary key default 1 check (id = 1),
  title text not null default 'Dale Campion',
  tagline text default 'National parks, mountains and the whole Pacific Northwest.',
  about text default '',
  hero_photo_ids uuid[] default '{}',
  keep_originals boolean default true,
  updated_at timestamptz default now()
);
insert into public.site (id) values (1) on conflict do nothing;
alter table public.site enable row level security;
create policy site_read on public.site for select using (true);
create policy site_write on public.site for update to authenticated using (public.is_admin()) with check (public.is_admin());

create table public.parks (
  id uuid primary key default gen_random_uuid(),
  code text unique not null,
  name text not null,
  short_name text,
  states text,
  lat double precision not null,
  lng double precision not null,
  kind text not null default 'national' check (kind in ('national','state','other')),
  established int,
  is_custom boolean default false,
  created_at timestamptz default now()
);
alter table public.parks enable row level security;
create policy parks_read on public.parks for select using (true);
create policy parks_write on public.parks for all to authenticated using (public.is_admin()) with check (public.is_admin());

create table public.park_visits (
  id uuid primary key default gen_random_uuid(),
  park_id uuid not null references public.parks(id) on delete cascade,
  visited_on date not null,
  note text,
  is_sample boolean default false,
  created_at timestamptz default now()
);
create index on public.park_visits(park_id);
alter table public.park_visits enable row level security;
create policy visits_read on public.park_visits for select using (true);
create policy visits_write on public.park_visits for all to authenticated using (public.is_admin()) with check (public.is_admin());

create table public.photos (
  id uuid primary key default gen_random_uuid(),
  path_display text not null,
  path_thumb text not null,
  path_original text,
  width int, height int,
  bytes_total bigint default 0,
  title text, caption text, story text,
  taken_at timestamptz,
  lat double precision, lng double precision,
  gps_lat double precision, gps_lng double precision,
  hide_location boolean default false,
  place text, state text,
  camera text,
  tags text[] default '{}',
  favorite boolean default false,
  hidden boolean default false,
  park_id uuid references public.parks(id) on delete set null,
  credit text, credit_url text, license text,
  is_sample boolean default false,
  dominant text,
  created_at timestamptz default now()
);
create index on public.photos(taken_at);
create index on public.photos(park_id);
create index on public.photos using gin(tags);

create table public.albums (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  title text not null,
  subtitle text,
  story text,
  cover_photo_id uuid references public.photos(id) on delete set null,
  visibility text not null default 'public' check (visibility in ('public','unlisted','private')),
  share_token text unique not null default encode(gen_random_bytes(9),'hex'),
  allow_download boolean default false,
  start_date date, end_date date,
  sort int default 0,
  park_id uuid references public.parks(id) on delete set null,
  is_sample boolean default false,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table public.album_photos (
  album_id uuid references public.albums(id) on delete cascade,
  photo_id uuid references public.photos(id) on delete cascade,
  position int default 0,
  primary key (album_id, photo_id)
);
create index on public.album_photos(photo_id);

-- visibility helper (security definer avoids RLS recursion)
create or replace function public.photo_is_public(pid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists(select 1 from photos p where p.id = pid and not p.hidden and (
      exists(select 1 from album_photos ap join albums a on a.id = ap.album_id where ap.photo_id = p.id and a.visibility = 'public')
      or not exists(select 1 from album_photos ap where ap.photo_id = p.id)));
$$;
grant execute on function public.photo_is_public(uuid) to anon, authenticated;

alter table public.photos enable row level security;
alter table public.albums enable row level security;
alter table public.album_photos enable row level security;
create policy photos_read on public.photos for select using (public.is_admin() or public.photo_is_public(id));
create policy photos_write on public.photos for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy albums_read on public.albums for select using (visibility = 'public' or public.is_admin());
create policy albums_write on public.albums for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy ap_read on public.album_photos for select using (public.is_admin() or exists(select 1 from public.albums a where a.id = album_id and a.visibility = 'public'));
create policy ap_write on public.album_photos for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- the share_token of public albums must not leak to anon: hide column via view-less approach (column privileges)
revoke select on public.albums from anon, authenticated;
grant select (id, slug, title, subtitle, story, cover_photo_id, visibility, allow_download, start_date, end_date, sort, park_id, is_sample, created_at, updated_at) on public.albums to anon, authenticated;
grant select (share_token) on public.albums to authenticated;
grant insert, update, delete on public.albums to authenticated;

revoke select on public.photos from anon, authenticated;
grant select (id, path_display, path_thumb, width, height, title, caption, story, taken_at, lat, lng, hide_location, place, state, camera, tags, favorite, hidden, park_id, credit, credit_url, license, is_sample, dominant, created_at) on public.photos to anon, authenticated;
grant select (path_original, bytes_total, gps_lat, gps_lng) on public.photos to authenticated;
grant insert, update, delete on public.photos to authenticated;

-- unlisted album by secret link
create or replace function public.album_by_token(tok text) returns json
language sql stable security definer set search_path = public as $$
  select json_build_object('album', to_jsonb(a) - 'share_token',
     'photos', coalesce((select json_agg(to_jsonb(p) - 'gps_lat' - 'gps_lng' - 'path_original' order by ap.position, p.taken_at) from album_photos ap join photos p on p.id = ap.photo_id where ap.album_id = a.id and not p.hidden), '[]'::json))
  from albums a where a.share_token = tok and a.visibility in ('unlisted','public');
$$;
grant execute on function public.album_by_token(text) to anon, authenticated;

-- storage: public display bucket + private originals
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('media','media', true, 52428800, array['image/webp','image/jpeg','image/png']),
       ('originals','originals', false, 52428800, null)
on conflict (id) do nothing;
create policy media_admin_insert on storage.objects for insert to authenticated with check (bucket_id in ('media','originals') and public.is_admin());
create policy media_admin_update on storage.objects for update to authenticated using (bucket_id in ('media','originals') and public.is_admin());
create policy media_admin_delete on storage.objects for delete to authenticated using (bucket_id in ('media','originals') and public.is_admin());
create policy media_admin_select on storage.objects for select to authenticated using (bucket_id in ('media','originals') and public.is_admin());

-- helper Reese runs in the SQL editor to create Dale's login (not exposed over the API)
create or replace function private.create_admin(p_email text, p_password text) returns uuid
language plpgsql security definer set search_path = public, auth, extensions as $$
declare uid uuid; em text := lower(trim(p_email));
begin
  select id into uid from auth.users where email = em;
  if uid is null then
    uid := gen_random_uuid();
    insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at, confirmation_token, recovery_token, email_change_token_new, email_change)
    values ('00000000-0000-0000-0000-000000000000', uid, 'authenticated', 'authenticated', em, crypt(p_password, gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{}', now(), now(), '', '', '', '');
    insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
    values (gen_random_uuid(), uid, uid::text, json_build_object('sub', uid::text, 'email', em, 'email_verified', true), 'email', now(), now(), now());
  else
    update auth.users set encrypted_password = crypt(p_password, gen_salt('bf')), email_confirmed_at = coalesce(email_confirmed_at, now()) where id = uid;
  end if;
  insert into public.admin_emails(email) values (em) on conflict do nothing;
  return uid;
end $$;
revoke all on function private.create_admin(text, text) from public, anon, authenticated;
