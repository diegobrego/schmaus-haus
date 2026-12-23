# Schmaus Haus

- The whole app lives in `index.html` (no build step). Firebase Auth + Firestore, collections `recipes`, `shoppingItems`, `mealPlan`, `todos`, `birthdays`, `feedback` and `notifyDevices` (push notifications; sent by the GitHub Actions job in `notify/`, see README).
- The site is an installable PWA: `manifest.webmanifest`, `sw.js` (caches the app shell; network-first for `index.html`, never touches Firestore or sign-in) and `icons/`. Keep paths relative. If you add files the app needs offline or change the icons, add them to `SHELL` in `sw.js` and bump `CACHE`.
- Hosted by Cloudflare at https://schmaushaus.diegoschram.com (`wrangler.jsonc`). Only files listed in `.assetsignore` go online, so a new file or folder the app loads needs a line there.
- The demo for visitors (`?demo`) runs the same app on in-memory sample data: `demoBackend()` replaces the Firebase functions, `demoData()` holds the sample data. A new collection needs sample data there, and a newly used Firebase function needs a stand-in.
- **Language rule:** German is the default language and every text the app shows must exist in both German and English. Add new texts to `STRINGS.de` and `STRINGS.en` in `index.html` and use `t("key")` (or `data-i18n` attributes in the HTML). Never ship English-only text.
- Item names, seasonal produce and the built-in catalog are German.
- **Style rule:** every new screen, component or feature must follow [STYLE.md](STYLE.md) (colours, typography, spacing, shapes, doodle icons, motion, dark mode, German-first text). Use the CSS variables at the top of `index.html`, never raw values, and check light and dark mode. A new page needs an entry in the `PAGES` menu list (name + description in both languages) and a card on the home screen.
