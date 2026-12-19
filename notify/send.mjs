// Schmaus Haus push notifications: run by the GitHub Actions job every 15 minutes
// (.github/workflows/notify.yml). Reads the phones that switched notifications on (collection
// "notifyDevices"), works out what's due (lib.mjs) and sends it with Firebase Cloud Messaging.
//
// Needs the secret FIREBASE_SERVICE_ACCOUNT: the JSON key of a Firebase service account (see README).
// DRY_RUN=1 prints the messages instead of sending them and changes nothing in the database.

import { initializeApp, cert } from "firebase-admin/app";
import { getFirestore, Timestamp } from "firebase-admin/firestore";
import { getMessaging } from "firebase-admin/messaging";
import { morningSummary, taskReminders, shoppingNote, localParts, DEFAULT_TZ } from "./lib.mjs";

const DRY = process.env.DRY_RUN === "1";
const key = process.env.FIREBASE_SERVICE_ACCOUNT;
if (!key) {
  console.error("FIREBASE_SERVICE_ACCOUNT is missing. Add it under Settings → Secrets and variables → Actions (see README).");
  process.exit(1);
}
initializeApp({ credential: cert(JSON.parse(key)) });
const db = getFirestore();
const fcm = getMessaging();

const MIN = 60 * 1000;
const now = new Date();
const toDate = (v) => (v instanceof Timestamp ? v.toDate() : v instanceof Date ? v : null);

// When the last run was. Every message is about something that happened (or fell due) between then and
// now, so nothing is sent twice. After a long break (GitHub can skip runs), look back two hours at most.
const stateRef = db.doc("notifyState/runs");
const state = (await stateRef.get()).data() || {};
const since = new Date(Math.max(toDate(state.lastRun)?.getTime() ?? now - 15 * MIN, now - 120 * MIN));

const devices = (await db.collection("notifyDevices").get()).docs
  .map((d) => ({ ref: d.ref, id: d.id, ...d.data() }))
  .filter((d) => d.token && (d.morning || d.tasks || d.shopping));
console.log(`${devices.length} device(s) with a notification switched on. Looking at ${since.toISOString()} → ${now.toISOString()}.`);

if (devices.length) {
  // Load only what's needed.
  const wantTodos = devices.some((d) => d.morning || d.tasks);
  const wantMorning = devices.some((d) => d.morning);
  const wantShop = devices.some((d) => d.shopping);
  const todos = wantTodos
    ? (await db.collection("todos").where("done", "==", false).get()).docs
      .map((d) => ({ id: d.id, ...d.data(), createdAt: toDate(d.get("createdAt")) }))
    : [];
  const bdays = wantMorning ? (await db.collection("birthdays").get()).docs.map((d) => d.data()) : [];
  // Tonight's dinner, for each local "today" the phones are on (usually just one).
  const meals = {};
  if (wantMorning) {
    const days = new Set(devices.filter((d) => d.morning).map((d) => localParts(now, d.tz || DEFAULT_TZ).ymd));
    for (const day of days) {
      const snap = await db.doc(`mealPlan/${day}_dinner`).get();
      if (snap.exists) meals[snap.id] = snap.data();
    }
  }
  const items = wantShop
    ? (await db.collection("shoppingItems").where("addedAt", ">", Timestamp.fromDate(since)).get()).docs
      .map((d) => ({ id: d.id, ...d.data(), addedAt: toDate(d.get("addedAt")) }))
    : [];

  for (const device of devices) {
    device.shoppingSince = toDate(device.shoppingSince);
    const morning = morningSummary(device, { now, todos, bdays, meals });
    const messages = [
      morning.message,
      ...taskReminders(device, { now, since, todos }),
      ...shoppingNote(device, { now, since, items }),
    ].filter(Boolean);

    let gone = false;
    for (const m of messages) {
      console.log(`→ ${device.name || device.id}: ${m.title} | ${m.body.replace(/\n/g, " / ")}`);
      if (DRY) continue;
      try {
        await fcm.send({
          token: device.token,
          // Data only: our own service worker (sw.js) shows it, the same way on every phone.
          data: { title: m.title, body: m.body, url: m.url, tag: m.tag },
          webpush: { headers: { TTL: String(Math.round(m.ttl / 1000)), Urgency: m.urgent ? "high" : "normal" } },
        });
      } catch (err) {
        // The phone uninstalled the app, cleared its data or blocked notifications: forget it.
        if (["messaging/registration-token-not-registered", "messaging/invalid-registration-token", "messaging/invalid-argument"]
          .includes(err.code)) {
          console.log(`  ${device.name || device.id} is no longer reachable (${err.code}), removing it.`);
          await device.ref.delete();
          gone = true;
          break;
        }
        console.error(`  Sending failed: ${err.code || err.message}`);
      }
    }
    if (morning.due && !gone && !DRY) {
      await device.ref.update({ lastMorning: localParts(now, device.tz || DEFAULT_TZ).ymd });
    }
  }
}

if (!DRY) await stateRef.set({ lastRun: Timestamp.fromDate(now) }, { merge: true });
