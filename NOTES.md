# docdrew-console — project notes

Standing context for future Claude sessions working on this project. Read this first.

## What this is

A fully custom "Star Trek terminal" browser start page for Andrew, deployed on Netlify
with continuous deployment from GitHub.

- **Live site:** docdrew-console.netlify.app
- **Netlify site name:** docdrew-console (site id `e04c4a41-8937-496a-b1bb-34886b1293b0`)
- **GitHub repo:** docdrew13/docdrew-console, `main` branch, deploys automatically on push
- **This folder** (`~/Sites/docdrew-console`) is the real git working directory and the
  source of truth. Any cloud-workspace scratch copy (e.g. `/home/claude/docdrew-start`
  in a given session) is ephemeral and should be treated as untrustworthy/stale — always
  diff against this folder before editing, and never let a delivery from a stale copy
  overwrite a fix that was only applied here.

## Pages

Four static pages, each a large single-file HTML doc with inline CSS/JS:

- `public/for-andrew/index.html` — main English console (Andrew)
- `public/for-sylvain/index.html` — French console (Sylvain) (mirrors index.html, translated strings)
- `public/for-peter/index.html` — preconfigured for Andrew's brother Peter (Wakefield, RI)
- `public/for-susie/index.html` — preconfigured for Susie (light theme — note different
  color literals in places, e.g. cloud-haze rendering uses `rgba(230,220,205,...)` here
  vs `rgba(205,222,230,...)` in the other three; always Read/Grep-diff before editing
  this file so per-page styling isn't clobbered)

These four files diverge in small, deliberate ways (labels, location, theme colors).
When making a change that should apply everywhere, edit all four and verify each one's
existing local variations are preserved, don't just copy one file over the others.

## Backend

- `netlify/functions/weather-grid.mts` — serverless function feeding the weather globe.
  Fetches a lat/lon grid from Open-Meteo in a **single request** (previously batched into
  4 parallel requests, which quadrupled the app's contribution to Open-Meteo's shared-IP
  per-minute rate limit and caused intermittent 429s — don't reintroduce batching).
  Keeps an in-memory `lastGood` cache and serves it (marked `stale:true`) if a fresh
  fetch fails, so transient rate-limiting doesn't show as "weather unavailable."
- Other `netlify/functions/*.mts` power news, weather-by-city, ISS tracking, flights,
  quotes, currency, aurora, YouTube, sports/tennis scores, etc. (fetched via `/api/*`
  redirects configured in `netlify.toml`).

## Weather globe — radar rendering

The globe's precipitation layer renders real RainViewer radar imagery, not synthetic dots:

- Metadata: `https://api.rainviewer.com/public/weather-maps.json`
- Tiles: `https://tilecache.rainviewer.com{path}/{size}/{zoom}/{x}/{y}/{color}/{options}.png`
  (color scheme `2` = "Universal Blue", options `smooth_snow` e.g. `1_1`)
- Approach (in `drawWeatherGlobe()` / `renderRadarLayer()`): tiles are stitched into an
  offscreen mosaic once (`loadRadarMosaic()`), then **every frame**, for every pixel of a
  small offscreen buffer canvas, the code computes the inverse of the globe's orthographic
  + tilt projection to recover the (lat, lon) under that pixel, samples the real radar
  color via `sampleRadar()` (Web Mercator projection into the mosaic), and blits the whole
  buffer onto the visible canvas in one `drawImage` call. This true per-pixel rasterization
  is what makes it look like a smooth radar sheet.
  - An earlier version instead sampled radar color onto the existing sparse jittered
    lattice of points and drew each as a translucent circle — this looked like scattered
    overlapping "bubbles" and was explicitly rejected. **Don't go back to a per-point/circle
    approach for this layer** — rasterize the whole disc instead.
- The globe auto-rotates and can be tilted by vertical mouse drag: `G2.tilt += dy * 0.4`.
  This sign was previously wrong (`-=`) and got reintroduced once already when an
  uncommitted local-only fix was silently overwritten by a later delivery built on a
  stale copy — see the git-workflow note below.

## Git / delivery workflow (no direct push access)

This session (Cowork) does not have push/write access to the GitHub repo — there's a
native "GitHub Integration" that authenticates for read access (confirmed via
`git ls-remote` and the GitHub API), but the repo-specific `add_repo` write-access flow
referenced in GitHub's API error message isn't exposed in Cowork (it appears to be a
Claude Code CLI-only feature). So the workflow is:

1. Claude edits files in its cloud workspace, verifies (lint/typecheck/Playwright as
   appropriate), then delivers them via SendUserFile + writes them into this folder via
   the device bridge.
2. Andrew (or Claude via `device_bash`, since a shell on this machine is available) runs
   `git add` / `git commit` / `git push` from this folder.
3. Push to `main` triggers a Netlify deploy automatically — confirm it went live by
   checking the Netlify deploy record for the new commit hash before considering a fix
   "done."

**Important lesson learned:** a fix applied directly to a file *on this machine* via
`device_bash`/`sed` without also committing it to git can be silently lost — if a later,
unrelated change is built from a stale cloud-workspace copy and delivered back, it
overwrites the local file and reverts the earlier fix. Always commit a fix to git right
after applying it (don't leave it as an uncommitted local-only edit), and when in doubt,
diff the cloud-workspace copy against this folder's `git log`/contents before building
further edits on top of it.

## Travel Guides page

- `public/tools/travel-guides/index.html` — bilingual (EN/FR) library of Andrew's illustrated
  local-living PDF guides, linked from a "Guides" button in the Travel Planner top bar.
  PDFs live in `public/tools/travel-guides/pdf/` (same filenames as in the Travel folder),
  covers in `covers/<slug>-<lang>.jpg`. To add a guide: copy its PDF(s) + cover in, add an
  entry to the `GUIDES` array at the top of the page's script, commit, push.
- The Travel Planner file is synced from `Travel/travel-planner.html` — edit that source too,
  or the Guides button gets lost on the next sync.
- Git push auth on the iMac uses a classic GitHub token (repo scope) saved in the macOS
  keychain (set up 2026-09-27; expires in a year).

## Sports panel

All client-side, straight from ESPN's public site.api (ESPN blocks Netlify's servers, so
`netlify/functions/sports.mts` isn't used by any page).

- **Teams** show a sport/league tag (e.g. "Michigan Wolverines · Football") and only appear
  when they have a live game, or when ESPN reports the league in regular season/postseason
  (`season.type` 2 or 3) and there's a next scheduled game. Off-season, preseason,
  eliminated or finished teams are hidden (still listed in Edit mode so they can be removed).
- **Tennis** shows only Grand Slams, 1000s and 500s. ESPN doesn't expose a tier, so it's a
  per-tour whitelist of ESPN tournament ids (`TENNIS_TIERS`, verified against the 2026
  calendars; Paris Masters matched by name). Review it each January when the calendar
  changes. Matches are filtered to ones with a player ranked 1–50 (ESPN rankings
  endpoint, cached 6h). Each tournament header expands to show every live / latest-day
  result / next-day match. No qualifying tournament on → no tennis section at all.

## Testing

- `test_radar.py` (Playwright, not committed/shipped — a local dev artifact) mocks
  `/api/**` plus RainViewer's metadata and tile endpoints with a synthetic gradient PNG,
  to validate the radar rendering visually and check frame-timing performance without
  needing live network access (the cloud sandbox can't reach api.rainviewer.com or
  tilecache.rainviewer.com directly — only a real browser, e.g. via Claude in Chrome, or
  WebFetch for docs pages, can).
- Before shipping a JS change across all four HTML files, run `node --check` on the
  extracted inline `<script>` content for each file.

## Open items / things to watch

- None currently blocking. Last confirmed-live fix: the tilt-drag-direction restore,
  commit `5c6f90c`.

## Data separation: English (Andrew) vs French (Sylvain)
- `public/for-andrew/index.html` (was `/`) = Andrew: keeps the plain `dds-*` localStorage keys and sync owner `main`.
- `public/for-sylvain/index.html` (was `/fr/`) = Sylvain: own `dds-sylvain-*` keys and sync owner `sylvain` (Tasks, Notes, Links, settings).
- **Groceries is the one joint list**: both pages use localStorage key `dds-shared-groceries` and sync owner `shared`
  (`syncOwnerFor()` in each page). `sync.mts` seeds `groceries:shared` once from the old `groceries:main` list.
- Peter / Susie are unchanged (fully separate). Code/features still apply to all four pages as before.
- Old `/` and `/fr/` addresses redirect (see `netlify.toml`). Peter/Susie's FR toggle still points at `/fr/` and rides the redirect.

## Aviva and Andrea consoles (2026-11-17)
- `public/for-aviva/index.html` and `public/for-andrea/index.html` — English only, generated from `for-peter` by `Claude outputs/build_aa.py`
  (re-run it after changing for-peter, or edit the two pages directly; the script is a one-off generator, not part of the deploy).
- Differences from Peter's page: no Weather Systems globe (the drawing code stays but never starts: `HAS_GLOBE` is false), no FR link,
  no Canadian/Quebec news tabs, home = Hudson, OH 44236, Links = Foodie Collection / Travel Planner / Climate,
  Sports = Cleveland Guardians (MLB id 5) + Cleveland Cavaliers (NBA id 5). The Indians were renamed Guardians in 2022; ESPN only lists Guardians.
- News tabs: Aviva gets "Social Work" + "Animal Services"; Andrea gets "Pediatric Dentistry". Feeds are in `netlify/functions/news.mts`
  (direct publisher feeds so stories open inline; a dead feed drops out silently). `FeedConfig.match` is an optional keyword filter.
- **Shared vs personal data:** Tasks / Notes / Links / settings are personal (`dds-aviva-*` or `dds-andrea-*`, sync owner `aviva` / `andrea`).
  **Groceries and Shared Reminders are one list shared live by both** (localStorage `dds-aa-shared-*`, sync owner `aa-shared`,
  collections `groceries` and `reminders`). Both pages poll the server every 8 s while visible and on focus; every change is pushed.
  The two shared panels have an amber outline and a "⇄ Shared" badge (`data-shared` attribute + `.shared-tag`).
- Shared Reminders panel sits in the middle column under Weather (where the globe was). Items: text, optional due date, who added it.
  Share/Text reuses `/api/grocery-share` + `/l/<id>`, so the recipient gets the same tick-off checkbox page.
- Sync is last-writer-wins on the whole array (same as Groceries elsewhere): two people editing within the same few seconds can overwrite each other.
- Known bug in for-peter (and for-susie, same template): adding a Grocery item throws `G_OTHER_LABELS is not defined` — the share/paste code was copied
  over without the English+French definitions. The Aviva/Andrea pages define English-only stand-ins (search "G_OTHER_LABELS").
- The top search box on every page submits to Google web search (`google.com/search?q=`), hardcoded.
- Weather has a visible 📍 button (search any city or ZIP via Open-Meteo geocoding, client-side) since there is no globe to click. Picking a place sets weather, header clock/timezone and the snow-report region together; it is remembered per browser.

## Julia + Peter (2026-11-17)
- `public/for-julia/index.html` is Peter's page template with Julia's own private data (`dds-julia-*`, sync owner `julia`); same layout including the globe. Generated by `Claude outputs/build_pj.py`
  (also converts `for-peter` in place; the script refuses to run on an already-converted Peter page).
- **Groceries + Shared Reminders are one live-shared list for Peter and Julia** (localStorage `dds-pj-shared-*`, sync owner `pj-shared`), same amber outline + "⇄ Shared" badge and 8 s polling as Aviva/Andrea.
  Here the Reminders panel sits in the right rail above Groceries (the middle column holds the globe).
- Peter's grocery list moved from sync owner `peter` to `pj-shared`; `sync.mts` seeds `groceries:pj-shared` once from `groceries:peter`.
- Julia's page: no FR link (Peter's FR link goes to Sylvain's French console), home city Wakefield, RI (same as Peter), no preset sports teams or podcasts.

## Maria (2026-11-17)
- `public/for-maria/index.html`, generated by `Claude outputs/build_pm.py` from Peter's original template (git commit 4929cd4).
- **Only Groceries are shared**: Maria's grocery list is the Peter + Julia list (sync owner `pj-shared`, localStorage `dds-pj-shared-groceries`).
  Peter's and Julia's Groceries badges now say "Shared live with … and Maria". Their Shared Reminders stay Peter + Julia only.
- Maria's **Reminders are private** (collection `reminders`, owner `maria`, `dds-maria-reminders`), no shared badge, same Share / Text it / Copy options and share links as the shared version.
- Home city defaults to Wakefield, RI. `Claude outputs/add_loc.py` adds the 📍 weather-location search (city or ZIP) to a page; applied to Maria and Julia (Aviva/Andrea have it built in; Peter's page does not).

## Generic "Start" console + Groceries app (2026-12-05)
- Blank, shareable version for anyone: `/start/` (English), `/start/fr/` (French), and a matching `/start/groceries/` app. Hosted, so every deploy updates everyone; settings live in each person's own browser (`dds-g-*` localStorage keys, shared by EN + FR; the eight personal consoles and `/groceries/` are untouched).
- **Generated, not hand-edited:** `Claude outputs/build_generic.py` derives them from `for-andrew` (EN), `for-sylvain` (FR) and `groceries/`. After upgrading those source pages, re-run it (`python3 "Claude outputs/build_generic.py"`) and commit `public/start/`. Each patch asserts it matched exactly once, so a refactor that moves an anchor fails loudly instead of silently skipping it.
- First visit shows a setup screen: language, name, console name, home place (Open-Meteo geocoding), dark/light, 5 colour accents, sci-fi/plain style, which tabs and news topics show (all on by default), and Import settings. Settings panel has "Run setup again". Choices are stored in `dds-g-panels`, `dds-g-news-tabs`, `dds-g-accent`, `dds-g-flavor`, `dds-g-lang`, `dds-g-setup`.
- **Local-only:** cloud sync is off (`SYNC_ON=false`), grocery auto-translation is off (it costs API money), no stocks/sports/podcasts/links preset. Export/Import Settings moves data between devices. Cloud sync with a private code is a possible later addition.
- Groceries app and the console's Groceries panel read the same `dds-g-groceries` key (same origin), so one list, two icons: `/start/manifest.webmanifest` (console) and `/start/groceries/manifest.webmanifest`. Language is one setting (`dds-g-lang`); changing it in either redirects the other.
- Shared Netlify functions (news, weather, quotes, ...) and share links (`/api/grocery-share`, `/api/note-share`) are used by anyone with the URL; they run on this site's Netlify allowance.

## Shared grocery list by private code (generic Groceries app, 2026-12-07)
- In `/start/groceries/`: "Share live with someone…" creates a random 10-character code (alphabet without I/L/O/0/1). The other person enters it under "Already have a code?" and both apps then keep one list on the server (`/api/sync?collection=groceries&owner=<code>`). Anyone with the code can read and edit; there is no other protection.
- `netlify/functions/sync.mts` accepts code-style owners for the `groceries` collection only, with tighter caps (300 entries, 96 KB). Fixed owners (main, shared, pj-shared, ...) are unchanged.
- Merge, not overwrite: each item carries `mt` (modified time); deletions are kept 7 days as `{id, deleted, mt}` tombstones. Newest `mt` per id wins, so two people adding at the same time both keep their items.
- Cost rules: checks every 30 s, only while the app is visible, and stops after 5 minutes without touch/typing (resumes on the next touch or when the tab returns to view). Own changes push after 1.5 s. No requests at all if the list isn't shared.
- Share code and tombstones are in `dds-g-groceries-share` / `dds-g-groceries-tomb`, included in the console's Export/Import. The console's Groceries panel does NOT sync via the code (it would write items without `mt`); manage a shared list from the Groceries app.
- Tested 2026-12-07: real `sync.mts` handler behind a local server (stubbed Blobs), two simulated people: join, concurrent adds, delete without resurrection, wrong/bad code, stop sharing, FR labels, poll cadence and idle stop. Not tested on the live Netlify Blobs runtime.
- The older fixed-owner pages (Aviva/Andrea, Julia/Peter, Maria) still poll every 8 s while visible; unchanged.
- **Join links (2026-12-08):** a shared list shows "Text the link" / "Share…" / "Copy link" / "Copy code". The link is `/start/groceries/#join=<CODE>`; opening it (fresh load or while the app is already open, via `hashchange`) joins automatically and clears the hash. The code sits after `#`, so it is never sent to the server. Unknown code opens the join panel with "Code not found"; a device already sharing a different list shows a "stop sharing first" note and stays put.
