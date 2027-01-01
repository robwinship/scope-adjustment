# Zero My Scope

A simple, offline-first Progressive Web App (PWA) for calculating rifle scope adjustments.

This web application is designed to help shooters quickly and accurately calculate the necessary adjustments for their rifle scopes. It works entirely in the browser, can be added to your phone's home screen like a native app, and functions completely offline, making it perfect for use at the range.

**Live app:** https://zeromyscope.ca/app/

## Features

- **Photo measuring:** Print the [target](https://zeromyscope.ca/app/target.html), photograph it, tap the corner marks (clockwise from top-left) and shots, and get the adjustment. A flyer can be excluded. The photo stays on your phone.
- **MOA & MIL Calculations:** Supports common scope adjustment units (1/8, 1/4, 1/2 MOA and 0.1 MIL).
- **Unit Conversion:** Accepts inputs in both Imperial (yards, feet, inches) and Metric (meters, cm).
- **Offline First:** Thanks to a service worker, the app works without an internet connection after the first visit.
- **No App Store Needed:** Installable directly from the browser on both iOS and Android.
- **Mobile-Friendly Design:** Clean, dark-themed UI that's easy to use in outdoor conditions.

## How to Use

This project is designed to be hosted on any static web host. A free and easy option is GitHub Pages.


###  "Install" on Your Phone

1. Open the live URL in your phone's browser.
2. **On iOS (Safari):** Tap the "Share" icon and select "Add to Home Screen".
3. **On Android (Chrome):** Tap the three-dot menu and select "Install app" or "Add to Home screen".

The app icon will now be on your home screen for direct, offline access.

## Project Files

Landing page (root):

*   `index.html`, `landing.css`, `landing.js`: The landing page.
*   `landing-redirect.js`: Sends a copy installed from the old address to the app.
*   `how-to-sight-in-a-rifle-scope.html`, `printable-sight-in-target.html`, `scope-click-chart.html`: Guide pages for people who arrive from a search. The chart numbers come from `app/calc.js`.
*   `sitemap.xml`: Lists the pages for search engines. Add new pages here.
*   `contact.html`, `contact.js`: The "Questions or Give Thanks" form.
*   `worker/`: The Cloudflare Worker that checks the form and emails it. It is deployed with `npx wrangler deploy` from that folder, not by GitHub Pages. Its secrets `TURNSTILE_SECRET` and `TO_ADDRESS` are set with `npx wrangler secret put`.
*   `images/`: Compressed photos for the landing page.
*   `service-worker.js`: Removes the app's old offline copy from the root address.
*   `target.html`: Sends old links to the target's new address.

App (`app/`):

*   `calc.js`: The click math, shared with the landing page.
*   `index.html`: The main structure and user interface of the app.
*   `style.css`: Contains all the styling for a clean, dark-themed mobile experience.
*   `app.js`: The core application logic, reading the inputs and showing the result.
*   `photo.js`: Measures shots from a photo of the target.
*   `target.html`: The printable target.
*   `target.js`: The bullseye size switch and Print button for `target.html`.
*   `target.pdf` / `target-large.pdf`: PDF copies (1 in and 2 in bullseye) for printing from phones, where printing the page itself can change the size. Regenerate both when `target.html` changes.
*   `service-worker.js`: Enables the offline functionality by caching the app's files.
*   `manifest.json`: Provides the metadata needed for the PWA to be "installable".
*   `icon-192.png` / `icon-512.png`: The app icons for the home screen.

---

*This project was created with assistance from Gemini Code Assist.*
