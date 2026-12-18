# Schmaus Haus

A small recipe book. Only people on your list can see or edit the recipes.

- **index.html**: the whole cookbook. This is the only file that goes on GitHub Pages or your website.
- **firestore.rules**: the guest list. It goes into the Firebase console, not onto your website. Once it has real emails in it, don't upload it to a public GitHub repository.

## One-time Firebase setup

1. **Authentication → Sign-in method**: enable **Google**.
2. **Firestore Database → Create database**: choose **production mode** and a location near you.
3. **Firestore Database → Rules**: paste in `firestore.rules`, with your emails filled in, and click **Publish**.
4. **Authentication → Settings → Authorized domains**: add the address the page will live at, such as `yourname.github.io` or your own domain. For testing on your computer, make sure `localhost` is in the list too.

## Put it online with GitHub Pages

1. Create a new repository and upload `index.html`.
2. Go to **Settings → Pages**, set **Source** to *Deploy from a branch*, pick `main` and `/ (root)`, and save.
3. After a minute or so the cookbook is at `https://yourname.github.io/<repository-name>/`.

To use your own website instead, upload `index.html` anywhere on it and add the domain to Authorized domains (step 4 above).

## Try it on your computer

Run this from inside this folder:

```powershell
python -m http.server 8000
```

Then open http://localhost:8000. Double-clicking `index.html` doesn't work, because Google sign-in needs a real web address.

## Switching on the shopping list

The shopping list uses a second collection, `shoppingItems`. Your rules only allow `recipes` so far, so add a block for it next to the recipes one in `firestore.rules`, using the **same condition** as your recipes block:

```
match /shoppingItems/{item} {
  allow read, write: if <the same condition as in your recipes block>;
}
```

Then paste the file into **Firestore Database → Rules** and click **Publish**. Until then the cookbook works as before and the shopping list says it isn't switched on yet.

## Switching on the meal plan

The weekly meal plan (🗓 Wochenplan) uses a third collection, `mealPlan`. Add a block for it next to the other two in `firestore.rules`, again with the **same condition** as your recipes block, then paste the file into **Firestore Database → Rules** and click **Publish**. Until then the meal plan says it isn't switched on yet.

A complete rules file with all three collections looks like this (put your own emails in):

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {

    function isGuest() {
      return request.auth != null
        && request.auth.token.email_verified == true
        && request.auth.token.email.lower() in [
          'you@gmail.com',
          'partner@gmail.com'
        ];
    }

    match /recipes/{recipeId} {
      allow read, write: if isGuest();
    }

    match /shoppingItems/{itemId} {
      allow read, write: if isGuest();
    }

    match /mealPlan/{entryId} {
      allow read, write: if isGuest();
    }
  }
}
```
Favourites are stored on the recipe itself (`favourite: true`), so they need no rule change, unless your recipes block limits which fields a recipe may have.

## Adding or removing someone

Edit the email list in `firestore.rules`, paste the file into **Firestore Database → Rules** again, and click **Publish**. The change takes effect within a few minutes. The person should then reload the page.

People who aren't on the list can still click "Sign in with Google", but the database refuses every request they make. They see a "not on the guest list" message and no recipes.

## Is the apiKey in index.html a secret?

No. Every Firebase web app ships its config to the browser. The config only says *which* project to talk to. The security rules decide what anyone can do with it.

## What a recipe looks like in the database

Collection `recipes`, one document per recipe:

| Field | Example |
|---|---|
| `title` | Linsensuppe |
| `category` | Soups |
| `servings` | 4 |
| `time` | 1 h |
| `ingredients` | one per line |
| `steps` | one per line |
| `notes` | free text |
| `createdBy`, `updatedBy` | name of whoever saved it |
| `createdAt`, `updatedAt` | set by the server |
| `favourite` | `true` when someone hearted it (shared by everyone) |

## What a shopping item looks like in the database

Collection `shoppingItems`, one document per item name. Ticking an item off keeps the document with `done: true`, which is what fills "Recently bought" and the suggestions while typing.

| Field | Example |
|---|---|
| `name` | Linsen |
| `spec` | 250 g |
| `aisle` | 5 (position in the aisle list in index.html, 5 = Vorrat & Konserven) |
| `done` | `false` while it's on the list |
| `addedBy`, `addedAt` | who put it on the list, and when |
| `doneAt` | when it was ticked off |
| `recipe` | Linsensuppe, when it came from a recipe |
| `count` | how often it has been put on the list (feeds "Most selected") |

## What a meal plan entry looks like in the database

Collection `mealPlan`, one document per day and meal, with the id `<date>_<meal>`, such as `2026-12-21_dinner`. Clearing a meal deletes its document.

| Field | Example |
|---|---|
| `date` | 2026-12-21 |
| `slot` | `breakfast`, `lunch` or `dinner` |
| `recipeId` | id of the recipe, or `null` for your own text like "Reste" |
| `title` | Linsensuppe (the recipe's name when it was planned, or your own text) |
| `addedBy`, `addedAt` | who planned it, and when |
