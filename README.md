# dalecampion.com

Dale Campion's photo journal: national parks, mountains and the Pacific Northwest.
Static site (GitHub Pages) + Supabase (Auth, Postgres with row-level security, Storage).

- `site/` – the published site. `python3 build.py` regenerates the HTML pages from `build.py` + `pages.py`.
- `site/assets/js/` – `core.js` (data, lightbox, share, postcard, stamps), `views.js` (grid, slideshow, map, timeline, story), one file per page, `dashboard.js` (Dale's private dashboard).
- `supabase/` – database schema and the 63 national parks seed.
- `tools/stubs.py` – writes `/a/<album>/` share pages with link-preview images; the GitHub Action runs it every 3 hours.

## Give Dale his login
In the Supabase dashboard for project `dalecampion` → SQL Editor, run:

```sql
select private.create_admin('dale@example.com', 'a-temporary-password');
```

Dale signs in at `/dashboard.html` and can change his password under Settings. The same line resets a forgotten password.
Remove a test login: `delete from auth.users where email = 'testadmin@dalecampion.test'; delete from admin_emails where email = 'testadmin@dalecampion.test';`

## Custom domain
Add `site/CNAME` containing `dalecampion.com` only after the domain is registered and DNS points at GitHub Pages, then update `siteUrl` in `site/assets/config.js`, `BASE` in `build.py`, and `robots.txt`/`llms.txt`.

## Motorcycle rides (road atlas)
Pages: `rides.html` (atlas, Suggest a ride, patch wall, rider log, My Rides builder), `ride-<id>.html` (one per researched ride, prerendered for search and link previews), `ride.html?c=<uuid>` (Dale's own rides).
Source files: `pages_moto.py`, `pages_moto_body.py`, `site/assets/js/moto.js`, `moto-log.js`, `rides.js`, `ride.js`, `site/assets/css/moto.css`. Tables: `supabase/005_rides.sql` (`ride_log`, `custom_rides`; public rows readable, admin-only writes). Photos Dale uploads to a ride go to `media/rides/`.
Data: `moto/rides_src.py` (80 researched rides with sources) → `cd moto && python3 build_data.py` → `site/assets/data/rides.json` + `rides/<id>.json`, then `python3 build.py`. Geometry: OSRM routing on OSM (Blue Ridge Parkway, Skyline Drive and Natchez Trace are chained from the OSM ways themselves), elevation from Open-Meteo, photos from Wikimedia Commons (`moto/picks.py`). Miles are the published figure when the source gives one, otherwise measured and shown with "≈"/"about". Twistiness = degrees of turning per mile on the mapped line (1 <110°, 2 <230°, 3 <370°, 4 <550°, 5 ≥550°). Ride time = OSRM driving estimate (posted-limit estimate on the three parkways), no stops.
Concept: the site's Field Journal & Park Passport extended into a vintage rider's road atlas: atlas-cover hero with route shields, an odometer of logged miles, a fold-out map, embroidered patches per ridden road (shape by region), "Ask the road captain" suggestions, saddlebag-notebook rider log.
Flags: West Cascades is mapped Detroit–Oakridge (FS-46 is not routable; full byway ~220 mi). SR-504 (Spirit Lake) is closed at MP 45.2 until spring 2027, so that ride ends at Coldwater Lake. Big Sur Hwy 1 reopened Jan 14 2026 with one-way control in work zones. Seasonal open/close dates in ride copy are 2026's; check official links each year. Three Florida byways are mapped on their main spine (Old Florida Heritage, Black Bear SR-40, Big Bend US-98), and their full byway lengths are noted in the copy. Twisted Sisters has no freely licensed on-topic photo (shows a route sketch instead).
