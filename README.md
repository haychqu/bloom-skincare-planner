# Bloom Skincare Planner

A 12-week skincare planner. Tick off your morning and evening steps and a painted flower grows. Light theme is inspired by Monet, dark theme by Van Gogh.

`index.html` is a single self-contained page. Open it in any browser.

## Saving data

The page saves progress in the browser (localStorage). Inside Claude artifacts it also syncs to the viewer's account through the `db` and `user` capabilities. Outside Claude those capabilities are absent, so progress stays on that one device.

## Install on a phone or tablet

Once hosted on GitHub Pages (Settings > Pages > `main` branch), open the site link on the device. On iPhone or iPad use Share > Add to Home Screen. On Android use the browser menu > Install app. The app files (`manifest.webmanifest`, `sw.js`, icons) are already included, and the app opens offline after the first visit.

## Getting it onto phones and tablets

1. Host the folder on any static host (GitHub Pages, Netlify, Cloudflare Pages).
2. Add a web app manifest, icons and a service worker so people can "Add to Home Screen" and use it offline.
3. For sign-in and saved data across devices, replace the `initCloud()` function in `index.html` with a backend such as Supabase or Firebase Auth. Store the same `state` object per signed-in user.
4. For app store listings, wrap the hosted site with Capacitor.

Note for users under 13 and 13-17: collecting accounts means privacy law applies (COPPA, UK GDPR and the Children's Code). Collect as little as possible and add a privacy notice.
