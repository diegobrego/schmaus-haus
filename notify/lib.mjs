// Schmaus Haus push notifications: what to send to whom. Pure functions only (no Firebase), so they
// can be tested on their own (lib.test.mjs). send.mjs reads Firestore, calls these and sends the messages.
//
// Every text a notification shows exists in German (the default) and English, like in index.html.

const STRINGS = {
  de: {
    morningTitle: "Guten Morgen! ☀️",
    tasksToday: (list, more) => `✅ Heute: ${list}${more ? ` und ${more} weitere` : ""}`,
    overdue: (n) => `⚠️ ${n} ${n === 1 ? "Aufgabe ist" : "Aufgaben sind"} überfällig`,
    bday: (name, age) => (age ? `🎂 ${name} wird heute ${age}` : `🎂 ${name} hat heute Geburtstag`),
    dinner: (title) => `🍽️ Heute Abend: ${title}`,
    taskTitle: (time) => `⏰ Um ${time} Uhr`,
    shopTitle: "🛒 Einkaufsliste",
    shopBody: (who, list, more) => `${who} hat ${list}${more ? ` und ${more} weitere` : ""} dazugeschrieben.`,
    and: "und",
  },
  en: {
    morningTitle: "Good morning! ☀️",
    tasksToday: (list, more) => `✅ Today: ${list}${more ? ` and ${more} more` : ""}`,
    overdue: (n) => `⚠️ ${n} ${n === 1 ? "task is" : "tasks are"} overdue`,
    bday: (name, age) => (age ? `🎂 ${name} turns ${age} today` : `🎂 It's ${name}'s birthday today`),
    dinner: (title) => `🍽️ Tonight: ${title}`,
    taskTitle: (time) => `⏰ At ${time}`,
    shopTitle: "🛒 Shopping list",
    shopBody: (who, list, more) => `${who} added ${list}${more ? ` and ${more} more` : ""}.`,
    and: "and",
  },
};
const say = (lang, key, ...args) => {
  const v = (STRINGS[lang] || STRINGS.de)[key] ?? STRINGS.de[key];
  return typeof v === "function" ? v(...args) : v;
};

export const DEFAULT_TZ = "Europe/Berlin";
const MIN = 60 * 1000;

// ---------- time zones ----------
// Tasks store their date as "YYYY-MM-DD" and time as "HH:MM", meant in the phone's own time zone.

/** The wall-clock date and time at `date` in time zone `tz`: { ymd, hm, minutes, year, month, day }. */
export function localParts(date, tz = DEFAULT_TZ) {
  const parts = Object.fromEntries(new Intl.DateTimeFormat("en-CA", {
    timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23",
  }).formatToParts(date).map((p) => [p.type, p.value]));
  const hour = Number(parts.hour) % 24;
  return {
    ymd: `${parts.year}-${parts.month}-${parts.day}`,
    hm: `${String(hour).padStart(2, "0")}:${parts.minute}`,
    minutes: hour * 60 + Number(parts.minute),
    year: Number(parts.year), month: Number(parts.month), day: Number(parts.day),
  };
}

/** The moment (a Date) when it's `ymd` `hm` on the wall clock in time zone `tz`. */
export function zonedTime(ymd, hm, tz = DEFAULT_TZ) {
  const [y, m, d] = ymd.split("-").map(Number);
  const [h, mi] = hm.split(":").map(Number);
  const wall = Date.UTC(y, m - 1, d, h, mi);
  // Guess, look at what the clock says there, correct by the difference; twice covers daylight-saving days.
  let guess = wall;
  for (let i = 0; i < 2; i++) {
    const p = localParts(new Date(guess), tz);
    const seen = Date.UTC(p.year, p.month - 1, p.day, Math.floor(p.minutes / 60), p.minutes % 60);
    guess += wall - seen;
  }
  return new Date(guess);
}

const toMinutes = (hm) => { const [h, m] = String(hm || "").split(":").map(Number); return h * 60 + (m || 0); };
const isTime = (s) => typeof s === "string" && /^\d{2}:\d{2}$/.test(s);
const isDay = (s) => typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s);

// ---------- helpers ----------

/** "A, B und C" / "A, B and C". */
function joinNames(names, lang) {
  if (names.length < 2) return names.join("");
  return names.slice(0, -1).join(", ") + " " + say(lang, "and") + " " + names[names.length - 1];
}

/** Is this task for this phone's person? Tasks for "both" (or nobody in particular) are for everyone. */
export const isFor = (task, person) => !task.who || task.who === "both" || !person || task.who === person;

const isLeap = (y) => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;

/** Birthdays on the local day `p` (from localParts). 29 February shows on 28 February in other years. */
export function birthdaysOn(bdays, p) {
  return bdays.filter((b) => {
    const day = b.month === 2 && b.day === 29 && !isLeap(p.year) ? 28 : b.day;
    return Number(b.month) === p.month && Number(day) === p.day;
  });
}

// ---------- the three kinds of notification ----------

/**
 * The morning summary for one phone, or null when it isn't due (or there's nothing to say).
 * Due once a day, from the phone's chosen time until three hours later (GitHub runs the job every
 * 15 minutes, sometimes late); `device.lastMorning` remembers the day it was last sent.
 * Returns { due, message }: `due` true means "mark today as done", even if there was nothing to send.
 */
export function morningSummary(device, { now, todos, bdays, meals }) {
  const tz = device.tz || DEFAULT_TZ, lang = device.lang || "de";
  const p = localParts(now, tz);
  const start = toMinutes(isTime(device.morningTime) ? device.morningTime : "07:00");
  if (!device.morning || device.lastMorning === p.ymd || p.minutes < start || p.minutes >= start + 180) return { due: false };

  const open = todos.filter((x) => !x.done && isDay(x.due) && isFor(x, device.person));
  const today = open.filter((x) => x.due === p.ymd)
    .sort((a, b) => (a.time || "99").localeCompare(b.time || "99"));
  const late = open.filter((x) => x.due < p.ymd);
  const lines = [];
  if (today.length) {
    const shown = today.slice(0, 3).map((x) => (x.time ? `${x.title} (${x.time})` : x.title));
    lines.push(say(lang, "tasksToday", shown.join(", "), today.length - shown.length));
  }
  if (late.length) lines.push(say(lang, "overdue", late.length));
  for (const b of birthdaysOn(bdays, p)) {
    lines.push(say(lang, "bday", b.name, b.year ? p.year - Number(b.year) : 0));
  }
  const dinner = meals[`${p.ymd}_dinner`];
  if (dinner?.title) lines.push(say(lang, "dinner", dinner.title));

  if (!lines.length) return { due: true, message: null };
  return {
    due: true,
    message: { title: say(lang, "morningTitle"), body: lines.join("\n"), url: "./#home", tag: "morning-" + p.ymd, ttl: 4 * 60 * MIN },
  };
}

/**
 * Reminders for tasks with a time: one per task, `device.taskLead` minutes (default 30) before it.
 * Sent when that moment fell between the last run (`since`) and now. A task added inside that lead
 * time (say at 14:50 for 15:00) still gets its reminder on the next run, as long as it hasn't started.
 */
export function taskReminders(device, { now, since, todos }) {
  if (!device.tasks) return [];
  const tz = device.tz || DEFAULT_TZ, lang = device.lang || "de";
  const lead = [5, 10, 15, 30, 60, 120].includes(Number(device.taskLead)) ? Number(device.taskLead) : 30;
  const out = [];
  for (const x of todos) {
    if (x.done || !isDay(x.due) || !isTime(x.time) || !isFor(x, device.person)) continue;
    const at = zonedTime(x.due, x.time, tz);
    const remindAt = new Date(at - lead * MIN);
    const created = x.createdAt instanceof Date ? x.createdAt : null;
    const inWindow = remindAt > since && remindAt <= now;
    const addedLate = created && created > since && created <= now && remindAt <= created && at > now;
    if (!inWindow && !addedLate) continue;
    out.push({
      title: say(lang, "taskTitle", x.time),
      body: x.title,
      url: "./#todo",
      tag: "task-" + x.id,
      ttl: Math.max(5 * MIN, at - now),
      urgent: true,
    });
  }
  return out;
}

/**
 * A note when someone else put things on the shopping list since the last run: one message per person
 * who added something, so "Anna hat Milch, Eier und 2 weitere dazugeschrieben."
 * Items count when they're still open and were added after `since` and after this phone switched it on.
 */
export function shoppingNote(device, { now, since, items }) {
  if (!device.shopping) return [];
  const lang = device.lang || "de";
  const from = device.shoppingSince instanceof Date && device.shoppingSince > since ? device.shoppingSince : since;
  const byWho = new Map();
  for (const i of items) {
    const at = i.addedAt instanceof Date ? i.addedAt : null;
    if (i.done || !at || at <= from || at > now) continue;
    if (!i.addedBy || i.addedBy === device.name || i.addedBy === device.email) continue;
    if (!byWho.has(i.addedBy)) byWho.set(i.addedBy, []);
    byWho.get(i.addedBy).push(i.spec ? `${i.spec} ${i.name}` : i.name);
  }
  return [...byWho].map(([who, names]) => {
    const first = who.split(" ")[0];
    const shown = names.slice(0, names.length > 4 ? 3 : 4);
    const more = names.length - shown.length;
    return {
      title: say(lang, "shopTitle"),
      body: say(lang, "shopBody", first, more ? shown.join(", ") : joinNames(shown, lang), more),
      url: "./#list",
      tag: "shopping",
      ttl: 6 * 60 * MIN,
    };
  });
}
