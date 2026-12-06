# Bloom Skincare Planner

A 12-week skincare planner. Tick off your morning and evening steps and a painted flower grows. Light theme is inspired by Monet, dark theme by Van Gogh.

`index.html` is a single self-contained page. Open it in any browser.

## Saving data and sign-in

Progress always saves on the device (localStorage). People can also sign in with an emailed code (Supabase Auth). Signed-in progress is stored in the `planners` table, one row per user, protected by row level security. The Project URL and publishable key near the top of the script are safe to publish. Never put a secret or service_role key in this repo.

Required Supabase setup: the `planners` table with row level security policies, email sign-in enabled, the Site URL set to the hosted address, and a custom SMTP sender with the Magic Link email template showing `{{ .Token }}`.

## Install on a phone or tablet

Once hosted on GitHub Pages (Settings > Pages > `main` branch), open the site link on the device. On iPhone or iPad use Share > Add to Home Screen. On Android use the browser menu > Install app. The app files (`manifest.webmanifest`, `sw.js`, icons) are already included, and the app opens offline after the first visit.
