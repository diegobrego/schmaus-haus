# Schmaus Haus

- The whole app lives in `index.html` (no build step). Firebase Auth + Firestore, collections `recipes`, `shoppingItems`, `mealPlan` and `todos`.
- **Language rule:** German is the default language and every text the app shows must exist in both German and English. Add new texts to `STRINGS.de` and `STRINGS.en` in `index.html` and use `t("key")` (or `data-i18n` attributes in the HTML). Never ship English-only text.
- Item names, seasonal produce and the built-in catalog are German.
- **Style rule:** every new screen, component or feature must follow [STYLE.md](STYLE.md) (colours, typography, spacing, shapes, doodle icons, motion, dark mode, German-first text). Use the CSS variables at the top of `index.html`, never raw values, and check light and dark mode. A new page needs an entry in the `PAGES` menu list (name + description in both languages) and a card on the home screen.
