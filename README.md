# Schmaus Haus

A small recipe book. Only people on your list can see or edit the recipes.

- **index.html**: the whole cookbook.
- **fonts/**: the font of the "Schmaus Haus" title (Bagel Fat One, free under the SIL Open Font License in `fonts/OFL.txt`). Upload it next to `index.html` too.
- **manifest.webmanifest**, **sw.js** and **icons/**: make it installable as an app on your phone (see below). Upload them next to `index.html`.
- **notify/** and **.github/workflows/notify.yml**: the job that sends push notifications (see "Push notifications"). They don't need uploading anywhere; GitHub runs them.
- **firestore.rules**: the guest list. It goes into the Firebase console, not onto your website. Once it has real emails in it, don't upload it to a public GitHub repository.

## One-time Firebase setup

1. **Authentication → Sign-in method**: enable **Google**.
2. **Firestore Database → Create database**: choose **production mode** and a location near you.
3. **Firestore Database → Rules**: paste in `firestore.rules`, with your emails filled in, and click **Publish**.
4. **Authentication → Settings → Authorized domains**: add the address the page lives at: `schmaushaus.diegoschram.com`. For testing on your computer, make sure `localhost` is in the list too.

## Put it online

The app lives at **https://schmaushaus.diegoschram.com**, served by Cloudflare (free plan) as the Worker `schmaus-haus`. The repository can be private: GitHub Pages isn't used.

- `wrangler.jsonc` holds the Worker's name and the domain. Cloudflare creates the DNS entry and the certificate itself.
- `.assetsignore` lists the only files that go online. If the app needs a new file or folder, add a line there, otherwise it stays off the website.
- **Automatic updates:** in the [Cloudflare dashboard](https://dash.cloudflare.com/) open **Workers & Pages → Create application → GitHub** and pick this repository. Name `schmaus-haus`, branch `main`, build command empty, deploy command `npx wrangler deploy`. After that every merge to `main` goes online by itself.
- **By hand:** `npx wrangler deploy` in this folder.

The old GitHub Pages address stops working when the repository becomes private. An app installed from there has to be installed again from the new address.

## Install it as an app on your phone

Schmaus Haus is a web app (PWA): you can put it on your home screen and it opens full screen like a normal app, starts fast and still opens without a connection (changes sync once you're back online).

- **Android (Chrome):** open the site, then tap the menu (⋮) → **App installieren** / **Zum Startbildschirm hinzufügen**. The app also offers this itself: "App installieren" in its Menü, and a hint on the Start page.
- **iPhone / iPad (Safari):** open the site in Safari, tap **Teilen** (the square with the arrow) → **Zum Home-Bildschirm** → **Hinzufügen**.

The installed app keeps its own sign-in, so sign in with Google once more inside it.

When you change the icons or the list of files in `sw.js`, bump the `CACHE` name in `sw.js` (e.g. from `schmaus-haus-v4` to `schmaus-haus-v5`) so phones pick up the new files. Changes to `index.html` show up on their own.

## Try it on your computer

Run this from inside this folder:

```powershell
python -m http.server 8000
```

Then open http://localhost:8000. Double-clicking `index.html` doesn't work, because Google sign-in needs a real web address.

## The demo for visitors

People without an account can try the app: **Demo ausprobieren** on the sign-in screen, or directly at `https://yourname.github.io/<repository-name>/?demo`. It's the same app with a made-up household (Mia and Ben), in German and English.

The demo never starts Firebase. `demoBackend()` in `index.html` stands in for it and keeps everything in the page's memory, so visitors can add, change and delete whatever they like without reading or touching your data. Reloading brings the sample data back. The sample data is in `demoData()`, its texts are the `demo…` entries in `STRINGS`. Push notifications are off in the demo. Importing a recipe from a link or photo works as in the real app (see "Scanning recipes" for the outside services it uses).

## Switching on the shopping list

The shopping list uses a second collection, `shoppingItems`. Your rules only allow `recipes` so far, so add a block for it next to the recipes one in `firestore.rules`, using the **same condition** as your recipes block:

```
match /shoppingItems/{item} {
  allow read, write: if <the same condition as in your recipes block>;
}
```

Then paste the file into **Firestore Database → Rules** and click **Publish**. Until then the cookbook works as before and the shopping list says it isn't switched on yet.

Favourites are stored on the recipe itself (`favourite: true`), so they need no rule change, unless your recipes block limits which fields a recipe may have.

## Switching on the meal plan, the to-do list, the birthdays and the feedback

The weekly meal plan (🗓 Wochenplan) uses the collection `mealPlan`, the shared to-do list (appointments, repairs, paperwork) uses `todos`, the birthdays (🎂 Geburtstage) use `birthdays` and the feedback page (wishes, ideas and bugs for the app) uses `feedback`. Add a block for each next to the others in `firestore.rules`, with the **same condition** as your recipes block. The whole file then looks like this (put your own emails in, in lowercase):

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

    match /todos/{taskId} {
      allow read, write: if isGuest();
    }

    match /birthdays/{birthdayId} {
      allow read, write: if isGuest();
    }

    match /feedback/{entryId} {
      allow read, write: if isGuest();
    }

    // Push notifications: each phone may only see and change its own entry.
    match /notifyDevices/{deviceId} {
      allow read: if isGuest() && (resource == null || resource.data.uid == request.auth.uid);
      allow create: if isGuest() && request.resource.data.uid == request.auth.uid;
      allow update: if isGuest() && resource.data.uid == request.auth.uid
        && request.resource.data.uid == request.auth.uid;
      allow delete: if isGuest() && resource.data.uid == request.auth.uid;
    }
  }
}
```

Paste it into **Firestore Database → Rules** and click **Publish**. Until then the rest of the app works as before, and the meal plan, to-do, birthday and feedback pages say they aren't switched on yet.

Who a task can be for (Diego, Anna or both) is set in `PEOPLE` near the top of the to-do section in `index.html`.

### Reminders

Tasks due today or overdue show a number on the to-do tab (red when something is overdue), a banner at the top of the list, and a reminder message once each time you open the app. For messages on the phone while the app is closed, see **Push notifications** below.

## Push notifications (Benachrichtigungen)

Schmaus Haus can send three kinds of notification to the phone, each with its own switch:

- **Morgenübersicht**: once a morning at the time you pick: tasks due today (yours and "both"), overdue tasks, birthdays and tonight's dinner. Nothing is sent on a day with nothing on.
- **Aufgaben mit Uhrzeit**: a reminder 10 minutes to 2 hours before a task that has a time.
- **Einkaufsliste**: when the other person adds something to the shopping list.

**Everything is off by default.** Nothing is sent until (1) you do the one-time setup below and (2) someone opens **Einstellungen** (the slider button in the header, or **Menü → ⚙️ Einstellungen**) on their phone, switches on **Auf diesem Gerät**, allows notifications and then switches on the kinds they want. Each phone has its own settings, and switching the phone off deletes its entry again.

How it works: the phone gets a token from Firebase Cloud Messaging and saves it with its choices in the Firestore collection `notifyDevices`. A GitHub Actions job (`.github/workflows/notify.yml`, code in `notify/`) runs every 15 minutes, checks what's due and sends it. So a message can arrive up to about 15 minutes late (GitHub sometimes runs scheduled jobs a bit late too). `sw.js` shows the messages and opens the right page when you tap one.

On **iPhone** it only works in the installed app (Safari → Teilen → Zum Home-Bildschirm, iOS 16.4 or newer). On **Android** it works in Chrome, installed or not.

### One-time setup

1. **Web push key (VAPID).** In the [Firebase console](https://console.firebase.google.com/) open the project → ⚙️ **Project settings** (Projekteinstellungen) → **Cloud Messaging** → **Web configuration** / **Web Push certificates** → **Generate key pair**. Copy the long key and paste it into `index.html` at `const VAPID_KEY = "";` (between the quotes). This key is public, it's fine in the repository.
2. **Firestore rules.** Add the `notifyDevices` block to your rules (the full file is above under "Switching on the meal plan…"), paste it into **Firestore Database → Rules** and click **Publish**. No rule is needed for `notifyState`: only the job uses it.
3. **Service account key for the job.** In ⚙️ **Project settings → Service accounts** click **Generate new private key** and confirm. A `.json` file downloads. Keep it secret and never upload it to the repository.
4. **Give the key to GitHub.** In the repository on GitHub: **Settings → Secrets and variables → Actions → Secrets → New repository secret**. Name: `FIREBASE_SERVICE_ACCOUNT`, value: the whole content of the `.json` file. Save, then delete the downloaded file from your computer.
5. **Switch the job on.** Same page, tab **Variables → New repository variable**. Name: `NOTIFY_ON`, value: `true`. (Without it the job is skipped and sends nothing. Delete it or set it to `false` to stop all notifications at once.)
6. **Try it.** Open **Actions → Benachrichtigungen senden → Run workflow** once and check that it runs green. Then switch notifications on in the app on your phone; **Probe zeigen** shows a sample right away.

Good to know:

- In a private repository GitHub's free plan includes about 2,000 job minutes a month. A run every 15 minutes is up to about 2,900 runs a month, so before you set `NOTIFY_ON`, change the `cron` line in `notify.yml` to `*/30 * * * *`. Messages can then arrive up to about 30 minutes late. While `NOTIFY_ON` isn't set, the job uses no minutes.
- GitHub pauses scheduled jobs in a public repository after 60 days without any commit. If notifications stop after a quiet couple of months, open **Actions → Benachrichtigungen senden** and click **Enable workflow**.
- If a phone uninstalls the app or blocks notifications, the job notices on its next message and removes that phone's entry.
- Who a task belongs to comes from **Wer bist du?** in the dialog (Diego or Anna, from `PEOPLE` in `index.html`).

To test the message logic: `cd notify && npm install && npm test`. To see what would be sent without sending anything: `DRY_RUN=1 FIREBASE_SERVICE_ACCOUNT="$(cat key.json)" node send.mjs`.

### What a device looks like in the database

Collection `notifyDevices`, one document per phone that switched notifications on:

| Field | Example |
|---|---|
| `token` | the phone's Firebase Cloud Messaging token |
| `uid`, `name`, `email` | whose phone it is (`name` is used to skip your own shopping list additions) |
| `person` | `diego` or `anna`, for the task reminders |
| `lang`, `tz` | `de`, `Europe/Berlin`: language and time zone of the messages |
| `morning`, `morningTime` | `false`, `07:00` |
| `tasks`, `taskLead` | `false`, `30` (minutes before) |
| `shopping`, `shoppingSince` | `false`, and since when it's on |
| `lastMorning` | the day the last morning summary went out (set by the job) |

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
| `ingredients` | one per line; a line ending in `:` (e.g. `Gewürze (optional):`) starts a new named list |
| `steps` | one per line |
| `notes` | free text |
| `createdBy`, `updatedBy` | name of whoever saved it |
| `createdAt`, `updatedAt` | set by the server |
| `favourite` | `true` when someone hearted it (shared by everyone) |
| `url` | link to where the recipe came from (optional) |
| `tags` | list of tags such as `["Pasta", "Schnell"]` (optional; older recipes have none) |

If your recipes block in `firestore.rules` limits which fields a recipe may have, add `url` and `tags` to that list.

## Scanning recipes and importing them from a link

On **Neues Rezept** (or **Bearbeiten**) the box at the top fills in the form for you. Nothing is saved until you press **Rezept speichern**, so you can fix everything first.

- **Foto scannen** reads the text of one or more photos right on the phone, with [Tesseract.js](https://github.com/naptha/tesseract.js) and its German and English language data. The photo never leaves the device. The library and language data (a few MB) come from the jsDelivr CDN the first time you scan, so the first scan needs a connection and takes a little longer. Printed cookbook pages work well; handwriting doesn't.
- **Link zum Rezept** is saved with the recipe and shown as "Quelle" on the recipe page. **Holen** fetches the page and reads the recipe data most recipe sites publish for search engines (schema.org `Recipe`). Browsers don't let a website read other websites, so the app asks the page directly and several free public relays at the same time (`api.allorigins.win`, `api.codetabs.com`, `corsproxy.io`, `r.jina.ai`) and takes the first one that brings back a recipe. Only the recipe link is sent to them, never your account or recipes. Any of them can be slow, down or blocked by a site now and then; the link is kept either way.

- **Recipes in another language** (from a link or a scan) are translated into German before they land in the form, because item names and the shopping list are German. The app uses the browser's own on-device translator where it has one (Chrome on a computer, with the language pack downloaded); otherwise it sends the recipe text to Google Translate's free web endpoint and, if that fails, to MyMemory (free, about 5,000 characters a day). Only the recipe text is sent. The original title is kept in the notes, °F becomes °C, and if no translation works the recipe is filled in in its original language.

### Optional: your own relay

If the public relays get unreliable, a free Cloudflare Worker does the same job. Create a Worker with this code, then add `{ url: (u) => "https://<your-worker>.workers.dev/?url=" + encodeURIComponent(u) }` to `RELAYS` in `index.html`:

```js
export default {
  async fetch(request) {
    const target = new URL(request.url).searchParams.get("url");
    if (!target || !/^https?:\/\//.test(target)) return new Response("Missing url", { status: 400 });
    const res = await fetch(target, { headers: { "user-agent": "Mozilla/5.0 (Schmaus Haus recipe import)" } });
    return new Response(await res.text(), {
      status: res.status,
      headers: { "content-type": "text/html; charset=utf-8", "access-control-allow-origin": "https://schmaushaus.diegoschram.com" },
    });
  },
};
```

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

## What a task looks like in the database

Collection `todos`, one document per task:

| Field | Example |
|---|---|
| `title` | Zahnarzttermin ausmachen |
| `kind` | `appointment`, `repair`, `paperwork` or `other` (guessed from the title, can be changed) |
| `due` | `2026-12-22`, or `null` for no date |
| `time` | `15:30`, or `null` |
| `who` | `diego`, `anna` or `both` |
| `note` | free text |
| `done`, `doneAt` | ticked off, and when |
| `createdBy`, `createdAt`, `updatedBy`, `updatedAt` | who added or changed it, and when |

## What a birthday looks like in the database

Collection `birthdays`, one document per person:

| Field | Example |
|---|---|
| `name` | Oma Hilde |
| `day`, `month` | `24`, `3` (24 March) |
| `year` | `1946`, or `null` when you don't know it (then no age is shown) |
| `note` | free text, e.g. a gift idea |
| `createdBy`, `createdAt`, `updatedBy`, `updatedAt` | who added or changed it, and when |

The page sorts everyone by the next time their birthday comes round. The **⬇ Als CSV exportieren** button at the end of the list downloads `geburtstage.csv` as `Name;Day;Month;Year` (semicolons, UTF-8, year empty when unknown) for other tools. A birthday on 29 February shows up on 28 February in other years.
