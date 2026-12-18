# Schmaus Haus

- The whole app lives in `index.html` (no build step). Firebase Auth + Firestore, collections `recipes`, `shoppingItems`, `mealPlan` and `todos`.
- **Language rule:** German is the default language and every text the app shows must exist in both German and English. Add new texts to `STRINGS.de` and `STRINGS.en` in `index.html` and use `t("key")` (or `data-i18n` attributes in the HTML). Never ship English-only text.
- Item names, seasonal produce and the built-in catalog are German.
