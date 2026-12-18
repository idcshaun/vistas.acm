# VISTAS ACM — revamp notes

## New / changed files
- `assets/home-feed.js` (new): fills the homepage Events, Projects and Gallery previews from Supabase.
- `assets/site.css`: removed rules for deleted elements; appended a labelled "REFINEMENT LAYER (v6)".
- `assets/site.js`: reveal handling for dynamic cards, scoped GSAP parallax with cleanup, safer background video, particle pausing, `CONTACT_EMAIL` setting.
- `assets/binary-hover.js`: skipped on touch / reduced motion; invalid aria-label removed.
- `assets/public-*.js`: copy tweaks; gallery lightbox swipe + focus trap.
- All `*.html`: copy rewrite, marquee/scroll cue/decorative arrows/placeholder text removed, skip link, meta tags.

## To do on your side
1. Add `assets/vistas-topography.mp4` (optional background video; it is missing from the upload, so desktop pages log one 404 until it is added).
2. Set `CONTACT_EMAIL` near the contact form code in `assets/site.js` to the chapter's confirmed address.
3. Deploy with Supabase env vars as before (`/api/config` unchanged).

Full diff: `git diff` against the first commit (baseline) if you keep the `.git` folder.
