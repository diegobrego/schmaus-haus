// Run with: npm test (inside notify/)
import { test } from "node:test";
import assert from "node:assert/strict";
import { localParts, zonedTime, morningSummary, taskReminders, shoppingNote, birthdaysOn } from "./lib.mjs";

const MIN = 60 * 1000;
const at = (iso) => new Date(iso);

test("zonedTime turns Berlin wall-clock time into the right moment, also across daylight saving", () => {
  assert.equal(zonedTime("2026-12-19", "15:30", "Europe/Berlin").toISOString(), "2026-12-19T14:30:00.000Z");
  assert.equal(zonedTime("2026-07-01", "15:30", "Europe/Berlin").toISOString(), "2026-07-01T13:30:00.000Z");
  assert.equal(localParts(at("2026-12-19T23:30:00Z"), "Europe/Berlin").ymd, "2026-12-20");
});

const base = { token: "t", name: "Diego Brego", email: "d@example.com", person: "diego", tz: "Europe/Berlin", lang: "de" };

test("everything is off by default: a device with no switches gets nothing", () => {
  const now = at("2026-12-19T06:05:00Z"); // 07:05 in Berlin
  const todos = [{ id: "1", title: "Zahnarzt", due: "2026-12-19", time: "07:30", who: "both" }];
  const items = [{ name: "Milch", addedBy: "Anna", addedAt: now, done: false }];
  assert.equal(morningSummary(base, { now, todos, bdays: [], meals: {} }).due, false);
  assert.deepEqual(taskReminders(base, { now, since: new Date(now - 15 * MIN), todos }), []);
  assert.deepEqual(shoppingNote(base, { now, since: new Date(now - 15 * MIN), items }), []);
});

test("morning summary: tasks, overdue, birthdays and dinner, once a day after the chosen time", () => {
  const device = { ...base, morning: true, morningTime: "07:00" };
  const data = {
    todos: [
      { id: "1", title: "Zahnarzt", due: "2026-12-19", time: "15:30", who: "diego" },
      { id: "2", title: "Steuer", due: "2026-12-19", who: "both" },
      { id: "3", title: "Annas Sache", due: "2026-12-19", who: "anna" },
      { id: "4", title: "Alt", due: "2026-12-10", who: "both" },
    ],
    bdays: [{ name: "Oma Hilde", day: 19, month: 12, year: 1946 }],
    meals: { "2026-12-19_dinner": { title: "Linsensuppe" } },
  };
  assert.equal(morningSummary(device, { now: at("2026-12-19T05:55:00Z"), ...data }).due, false, "before 07:00");
  const r = morningSummary(device, { now: at("2026-12-19T06:10:00Z"), ...data });
  assert.equal(r.due, true);
  assert.equal(r.message.title, "Guten Morgen! ☀️");
  assert.equal(r.message.body, [
    "✅ Heute: Zahnarzt (15:30), Steuer",
    "⚠️ 1 Aufgabe ist überfällig",
    "🎂 Oma Hilde wird heute 80",
    "🍽️ Heute Abend: Linsensuppe",
  ].join("\n"));
  assert.equal(morningSummary({ ...device, lastMorning: "2026-12-19" }, { now: at("2026-12-19T06:10:00Z"), ...data }).due, false, "already sent");
  assert.equal(morningSummary(device, { now: at("2026-12-19T09:30:00Z"), ...data }).due, false, "too late in the day");
  const en = morningSummary({ ...device, lang: "en" }, { now: at("2026-12-19T06:10:00Z"), ...data });
  assert.match(en.message.body, /Tonight: Linsensuppe/);
  const empty = morningSummary(device, { now: at("2026-12-19T06:10:00Z"), todos: [], bdays: [], meals: {} });
  assert.deepEqual(empty, { due: true, message: null });
});

test("task reminder: once, lead minutes before, only for my tasks", () => {
  const device = { ...base, tasks: true, taskLead: 30 };
  const todos = [
    { id: "a", title: "Zahnarzt", due: "2026-12-19", time: "15:30", who: "diego" },
    { id: "b", title: "Annas Termin", due: "2026-12-19", time: "15:30", who: "anna" },
    { id: "c", title: "Ohne Zeit", due: "2026-12-19", who: "both" },
  ];
  // Reminder is due at 15:00 Berlin = 14:00Z.
  const hit = taskReminders(device, { now: at("2026-12-19T14:05:00Z"), since: at("2026-12-19T13:50:00Z"), todos });
  assert.equal(hit.length, 1);
  assert.equal(hit[0].title, "⏰ Um 15:30 Uhr");
  assert.equal(hit[0].body, "Zahnarzt");
  assert.equal(taskReminders(device, { now: at("2026-12-19T14:20:00Z"), since: at("2026-12-19T14:05:00Z"), todos }).length, 0, "not twice");
  // Added at 15:10 for 15:30, so after its reminder time: reminded on the next run.
  const late = [{ ...todos[0], createdAt: at("2026-12-19T14:10:00Z") }];
  assert.equal(taskReminders(device, { now: at("2026-12-19T14:20:00Z"), since: at("2026-12-19T14:05:00Z"), todos: late }).length, 1);
});

test("shopping note: only what someone else added since the last run", () => {
  const device = { ...base, shopping: true };
  const now = at("2026-12-19T10:00:00Z"), since = at("2026-12-19T09:45:00Z");
  const items = [
    { name: "Milch", spec: "2 l", addedBy: "Anna Muster", addedAt: at("2026-12-19T09:50:00Z") },
    { name: "Eier", addedBy: "Anna Muster", addedAt: at("2026-12-19T09:51:00Z") },
    { name: "Brot", addedBy: "Diego Brego", addedAt: at("2026-12-19T09:52:00Z") },
    { name: "Käse", addedBy: "Anna Muster", addedAt: at("2026-12-19T09:00:00Z") },
    { name: "Butter", addedBy: "Anna Muster", addedAt: at("2026-12-19T09:55:00Z"), done: true },
  ];
  const r = shoppingNote(device, { now, since, items });
  assert.equal(r.length, 1);
  assert.equal(r[0].body, "Anna hat 2 l Milch und Eier dazugeschrieben.");
  const many = ["A", "B", "C", "D", "E", "F"].map((name) => ({ name, addedBy: "Anna", addedAt: at("2026-12-19T09:50:00Z") }));
  assert.equal(shoppingNote({ ...device, lang: "en" }, { now, since, items: many })[0].body, "Anna added A, B, C and 3 more.");
});

test("29 February birthdays show on 28 February in other years", () => {
  const b = [{ name: "Leo", day: 29, month: 2 }];
  assert.equal(birthdaysOn(b, { year: 2027, month: 2, day: 28 }).length, 1);
  assert.equal(birthdaysOn(b, { year: 2028, month: 2, day: 28 }).length, 0);
});
