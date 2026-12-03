-- 033: one clearly labeled sample journal post per section (Dale can delete them, or use Settings → Remove all sample content)
insert into public.posts (slug, title, excerpt, body_html, section_id, status, posted_on, published_at, is_sample)
select v.slug, v.title, v.excerpt, v.body, s.id, 'published', current_date, now(), true
from (values
 ('sample-national-park-journal', 'Sample: A morning on the trail', 'A sample journal entry showing how a national park trip story can look, with room for photos and short clips.',
  '<p>This is a <strong>sample</strong> journal entry for the National Park Trips section. Dale can edit it or delete it.</p><h2>First light</h2><p>Write about the drive in, the first view from the overlook, and the trail you walked. Use the toolbar to add headings, <em>italic</em> notes and quotes.</p><blockquote>Tap “Add photo” or “Add video clip” in the editor to put pictures and short clips right here in the story.</blockquote>', 'national-park-trips'),
 ('sample-family-journal', 'Sample: A day with the family', 'A sample journal entry for the Family section.',
  '<p>This is a <strong>sample</strong> journal entry for the Family section. Dale can edit it or delete it.</p><p>Family albums can be kept <em>private</em> or shared by secret link only. In the Ranger station, open an album and use the Quick buttons: Public, Link only, Private.</p>', 'family'),
 ('sample-overseas-journal', 'Sample: Across the ocean', 'A sample journal entry for the Europe &amp; Overseas section.',
  '<p>This is a <strong>sample</strong> journal entry for the Europe &amp; Overseas section. Dale can edit it or delete it.</p><p>Overseas albums can get a pin on the world map: open the album in the Ranger station and tap the map under “Map pin”.</p>', 'europe-overseas')
) as v(slug, title, excerpt, body, sec)
join public.sections s on s.slug = v.sec
on conflict (slug) do nothing;
