# Schmaus Haus style guide

Every screen, card, dialog and feature we add to Schmaus Haus follows this guide, so the app keeps feeling like one playful, friendly thing. The look is inspired by bright, cartoon-style learning apps: cream paper, chunky outlines, colour blocks, sticker shadows and a bit of bounce.

All the values below exist as CSS variables at the top of `index.html`. **Use the variables, never raw colours, sizes or timings.** If something truly needs a new value, add a variable (in the light theme *and* both dark-theme blocks) and list it here.

## 1. Language: German first

- German is the default. Every text the app shows (buttons, labels, hints, empty states, toasts, `aria-label`s, tooltips) exists in `STRINGS.de` **and** `STRINGS.en`, and is used through `t("key")` or `data-i18n` / `data-i18n-placeholder` attributes.
- Item names, seasonal produce and the built-in catalog stay German in both languages.
- Tone: warm, short and a little cheeky. Talk to "du" / "ihr" in German, never "Sie". Empty states should cheer you up ("Nichts zu erledigen. Füße hoch! 🎉").
- Emoji are fine as a garnish in text (🎉, 🎲, 🛒) but never replace a word.

## 2. Colours

| Variable | Light | Dark | Use it for |
|---|---|---|---|
| `--bg` | cream `#fbf5e9` | ink-night `#17142a` | page background (with the faint `--grid`) |
| `--card` | white | `#241f3d` | cards, dialogs, inputs, the menu |
| `--ink` | `#231d3a` | `#f6efe2` | text |
| `--muted` | `#6f6680` | `#a9a2bf` | secondary text, hints |
| `--edge` / `--shadow` | `#231d3a` | `#4b4478` / `#0a0815` | chunky outlines / sticker shadow |
| `--accent` | tomato `#ff6b45` | `#ff7a57` | main action, shopping tiles, first folder colour |
| `--accent-2` | periwinkle `#7d86ff` | `#8f97ff` | second colour: favourites, headings' blobs, to-dos, focus rings |
| `--lime` | `#c8f25c` | same | "selected / active / done": active menu item, picked chips, ticked boxes |
| `--sun` | `#ffd23f` | same | counters and badges, the meal plan |
| `--berry` | `#ff9ccf` | same | the cookbook |
| `--danger` | `#e23b4e` | `#ff6b7a` | overdue, delete |
| `--soft` / `--soft-2` | light tomato / light periwinkle | dark versions | quiet highlight backgrounds |
| `--m-ink` `--m-blue` `--m-white` `--m-pink` `--m-red` | the mascot's colours | same (fixed) | only the mascot |
| `--m-halo` | none | `#ffffff` | the mascot's sticker outline in dark mode |
| `--on-accent` | `#231d3a` | `#17142a` | text and doodles **on** tomato, periwinkle, lime and sun |

Rules:
- On a bright colour block (tomato, periwinkle, lime, sun) text and icons are always `--on-accent` (dark), never white.
- Lime means "chosen / on / done" (and the Kochidee card). Don't use it for anything else.
- Each page has its colour, used on its home card's icon blob: Einkaufsliste = tomato, Wochenplan = sun, Aufgaben = periwinkle, Kochbuch = berry, Geburtstage = berry, Feedback = sun, Kochidee = lime. Each category has one too, on the blob in front of its heading: Kochen = tomato, Haushalt = periwinkle, Unsere App = sun. A new page reuses one of these (pick the one least used next to it) rather than adding a new bright colour.
- Use at most two bright colours next to each other; the cream/card background does the rest.

## 3. Typography

- **Display** (`--display`, a rounded system face: `ui-rounded`, SF Pro Rounded, Nunito, Arial Rounded): all headings, card titles, big numbers, the menu labels. Weight 700–800.
- **Body** (`--sans`, the phone's system font): running text, inputs, small print. Weight 400–600; buttons 600–700.
- **Wordmark** (`--brand`, Bagel Fat One): only the "Schmaus Haus" title in the header. It's the one font we ship ourselves: `fonts/bagel-fat-one.woff2`, cut down to Latin letters (about 16 KB), loaded from our own site and cached by `sw.js`. Don't use it for headings or anything else.
- No other web fonts, and never from a font service: they cost loading time and send visitor data to third parties.
- Sizes: page greeting 1.75–2rem, page title 1.6–2rem, section heading 1.1rem, body 1rem, small text .85–.9rem, menu labels .75rem. Never below .68rem.
- Section headings are sentence case with a coloured blob in front (`.section`), not shouty uppercase.

## 4. Shapes and spacing

- Outlines: `var(--stroke)` (2px) solid `var(--edge)` on cards, buttons, inputs, tiles, the menu and dialogs.
- Sticker shadow: `box-shadow: var(--lift) var(--lift) 0 var(--shadow)` (3px, no blur). Dialogs use 6px. Things inside a card (chips, small rows) get no shadow.
- Corners: `--radius` (16px) for cards and tiles, `--radius-s` (10px) for inputs and rows inside cards, `--pill` for buttons, chips, search fields, toasts. Icon blobs use a wobbly radius like `40% 55% 45% 60%`.
- Recipe cards look like folders: a coloured tab on top, cycling tomato → periwinkle → lime → sun.
- Spacing steps: .25, .5, .75, 1, 1.25, 1.5 rem. Cards have about 1rem padding and .9rem gaps between them. Content is at most 760px wide.
- Touch targets are at least 44×44px.
- On/off settings use the switch (`input[role="switch"]` inside a `.switch-row`, as in the notifications part of Einstellungen): grey when off, lime when on. Everything a person can switch on starts off.
- Choices between a few options (display size, theme, language in Einstellungen) are a row of pills (`.seg`), the picked one lime.
- Device settings live in **Einstellungen** (the slider button in the header, `#settings-dialog`) and are kept on the phone in `localStorage`, except notifications. The display size sets the root font size, so size everything in `rem` (not `px`) so it scales with it.

## 5. Icons and illustrations

- Icons are simple **two-colour line doodles**: a 24×24 `viewBox`, `fill="none"`, `stroke="currentColor"`, round caps and joins, stroke width 2 (1.6 in the source is bumped to 2 by CSS). One colour is the line, the other is the block it sits on.
- Add new icons next to the existing sets (`DOODLES`, `KIND_ICONS`, `NAV_ICONS`) and draw them the same way. No icon fonts, no image files, no copied artwork.
- The mascot is our pair of mice, head to head, with a little heart above (`MASCOT`): a periwinkle mouse and a white mouse leaning towards each other, berry ears and cheeks, tomato noses and heart. It keeps its light colours in both themes (the fixed `--m-*` variables, the only colours that don't change in dark mode); in dark mode a white sticker outline (`--m-halo`, `.m-halo`) goes round the whole thing. It appears in the header and on the sign-in, loading and home screens. Put it on new empty or welcome screens with `<span class="mascot hero"></span>`; don't redraw it.
- The app icons (`icons/icon.svg`, `icons/icon-maskable.svg` and the PNGs made from them) show the same mice with the light colours written out. If the mascot changes, change both SVGs, render the PNGs again and bump `CACHE` in `sw.js`.
- Emoji are not icons. Use a doodle where a picture stands for something.

## 6. Motion

- Easing: `var(--bounce)` for things that appear or are pressed; `var(--quick)` (.18s) for hovers. Screen entrances about .35s.
- Buttons lift a little on hover and sink into their shadow when pressed. Cards and icon blobs may wiggle on hover.
- Screens bounce in (`rise`), dialogs pop (`pop`), ticked items do a little lime twirl before they go (`tick`).
- Keep it short and never loop, except the gently floating mascot.
- Every animation must switch off under `prefers-reduced-motion: reduce` (the global rule at the end of the CSS already does this; don't work around it).

## 7. Dark mode

- Every new colour gets a dark value in **both** dark blocks (`:root[data-theme="dark"]` and the `prefers-color-scheme` one).
- Check every new screen in light and dark before shipping. Text on cards must stay readable (aim for 4.5:1 contrast).

## 8. Layout and navigation

Schmaus Haus is a website with pages, not a phone app with a fixed tab bar, so it can keep growing.

- **Categories** (`CATEGORIES` in the script) group the pages: **Kochen** (Einkaufsliste first, because it's needed most often, then Kochbuch and Wochenplan), **Haushalt** (Aufgaben, Geburtstage) and **Unsere App** (Feedback: wishes, ideas and bugs for the app). Each has the strings `cat<Id>` and `cat<Id>Desc` and a colour. Categories only group; every page stays one tap away in the menu and on Start.
- **Main menu** (`#tabs` in the header) is built from `PAGES` and `CATEGORIES`. On wide screens (1280px and up) it's a row of pill links in the header (up to 1599px a little tighter, with Start as just its house icon), with a dashed divider between categories; on phones and smaller windows the **Menü** button opens it as a drop-down with a small heading per category and an icon, a name and a one-line description per page, plus the account and sign-out.
- **Adding a page:** one line in `PAGES` (id, doodle icon, category, optional counter), the strings `nav<Id>` and `nav<Id>Desc` in both languages, a doodle in `NAV_ICONS`, a `view-<id>` section with its `#<id>` route, and a function in `HOME_CARDS` that builds its card on Start and sums up what matters right now. If the page has dates (birthdays, appointments), add a source to `CAL_SOURCES` so they show in the calendar strip, with a dot colour `.cal-dot.k-<kind>`.
- **Start** (`#home`) is the front page: a greeting with the mascot, the **calendar strip** for the next seven days (a dot per task, overdue ones in red on today; tap a day to see its tasks, its meals and to add a task for that day), then the home cards grouped under their category headings. It's where you land after signing in and when you tap the logo.
- Page content is at most 760px wide and centred. Things pinned to the bottom (add bar, pick bar, toasts) float above the content with the same outline and shadow as cards.
- Every screen has its own `#hash` address, so the browser's back button and bookmarks work.

## Checklist for a new feature

- [ ] All texts in `STRINGS.de` and `STRINGS.en`, German default
- [ ] Only colour, size and motion variables from this guide
- [ ] Outlines, sticker shadows and rounded corners as above
- [ ] Doodle icon in the two-colour line style
- [ ] Looks right in light and dark mode, on a phone (390px) and on a computer
- [ ] Works with reduced motion
- [ ] Works in the demo (`?demo`), with sample data in `demoData()`
- [ ] New page: entry in `PAGES` with category, name and description + a `HOME_CARDS` card (and a `CAL_SOURCES` entry if it has dates)
