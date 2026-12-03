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

## Password reset emails
The dashboard's "Forgot password?" button calls `resetPasswordForEmail` with `redirectTo = <site>/reset.html`.
For the emails to reach anyone outside the Supabase team, set custom SMTP (Auth → Emails → SMTP Settings),
and add `https://rgwebd.github.io/dalecampion/reset.html` (and `https://rgwebd.github.io/dalecampion/**`) under
Auth → URL Configuration → Redirect URLs, with Site URL `https://rgwebd.github.io/dalecampion/`.
