# Bloom Skincare Planner

A 12-week skincare planner. Tick off your morning and evening steps and a painted flower grows. Light theme is inspired by Monet, dark theme by Van Gogh.

`index.html` is a single self-contained page. Open it in any browser.

## Saving data and sign-in

Progress always saves on the device (localStorage). People can also sign in with an emailed code (Supabase Auth). Signed-in progress is stored in the `planners` table, one row per user, protected by row level security. The Project URL and publishable key near the top of the script are safe to publish. Never put a secret or service_role key in this repo.

Required Supabase setup: the `planners` table with row level security policies, email sign-in enabled, the Site URL set to the hosted address, and a custom SMTP sender with the Magic Link email template showing `{{ .Token }}`.

## Install on a phone or tablet

Once hosted on GitHub Pages (Settings > Pages > `main` branch), open the site link on the device. On iPhone or iPad use Share > Add to Home Screen. On Android use the browser menu > Install app. The app files (`manifest.webmanifest`, `sw.js`, icons) are already included, and the app opens offline after the first visit.

## How progress works

- Your routine is stored in versions. Each version applies from the day you saved it, so past days keep the routine they had.
- Overall progress = completed steps that belong to each day's routine ÷ expected steps across all 84 days. Future days never count, and a step can only count once.
- Flower stages: Seed (nothing yet), Sprout (first step), Growing (10%), Budding (30%), Blooming (55%), Full Bloom (85%). Missing a day never takes growth away.

## Demo mode

"Try the demo" on the welcome screen opens an example garden with sample history. It lives only in memory: the one function that writes progress (`save()`) returns early in demo mode, cloud sync is paused, and leaving the demo reloads your real garden from storage. Refreshing during the demo starts it again from the sample data.

## Tests

With the site served locally (`python3 -m http.server 8123`), run `node tests/bloom.e2e.js` (needs the `playwright` package). It walks through setup, daily ticking, progress maths, routine changes, growth stages, completion, demo isolation, time zones and layout sizes.

## Glow Up Clinic (game)

`clinic.html` is a skincare clinic simulation game, linked from the Bloom header. Clients arrive with visible skin concerns; you scan and inspect their face, identify their skin type, then treat them with 12 interactive tools (cleansing brush, blemish patches, pore wand, exfoliation pad, hydration infuser, serum dropper, moisturiser, sunscreen, cooling wand, facial masks, LED light mask, skin scanner) before a before-and-after reveal with a score, coins, XP and reputation.

- Files: `clinic.html` (layout and styles), `clinic-data.js` (clients, tools, products, upgrades), `clinic-face.js` (portrait drawing and skin conditions), `clinic.js` (game engine and screens).
- Saves on the device under its own key (`bloom-clinic-v1`), separate from the Bloom planner.
- Test: `node tests/clinic.e2e.js` with the site served locally.
- It is a game: treatments and products are fictional and cosmetic, not medical or skincare advice.
