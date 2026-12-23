// Checks the stand-in for Firebase that the demo (?demo) runs on.
// Run with: node --test tests/*.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
const start = html.indexOf("  function demoBackend(seed) {");
const end = html.indexOf("  // The made-up household of Mia and Ben");
assert.ok(start > 0 && end > start, "demoBackend not found in index.html");
const demoBackend = new Function(html.slice(start, end) + "\nreturn demoBackend;")();

const setup = async () => {
  const fs = demoBackend(() => ({ things: { a: { name: "A", count: 2 } } }));
  let seen;
  const stop = fs.onSnapshot(fs.collection({}, "things"), (snap) => {
    seen = Object.fromEntries(snap.docs.map((d) => [d.id, d.data()]));
  });
  await null;
  return { fs, stop, seen: () => seen };
};

test("every Firebase function the app uses has a stand-in", () => {
  const names = html.match(/const \{ (initializeApp,[^}]*)\} = DEMO/)[1].split(",").map((x) => x.trim()).filter(Boolean);
  const fs = demoBackend(() => ({}));
  for (const name of names) assert.equal(typeof fs[name], "function", name);
});

test("adding, changing and deleting shows up in the live view", async () => {
  const { fs, stop, seen } = await setup();
  assert.deepEqual(seen(), { a: { name: "A", count: 2 } });
  const ref = await fs.addDoc(fs.collection({}, "things"), { name: "B" });
  assert.equal(seen()[ref.id].name, "B");
  await fs.updateDoc(fs.doc({}, "things", "a"), { name: "AA" });
  assert.deepEqual(seen().a, { name: "AA", count: 2 });
  await fs.deleteDoc(fs.doc({}, "things", ref.id));
  assert.deepEqual(Object.keys(seen()), ["a"]);
  stop();
  await fs.deleteDoc(fs.doc({}, "things", "a"));
  assert.deepEqual(Object.keys(seen()), ["a"]);
});

test("a batch merges, counts up and replaces like Firestore", async () => {
  const { fs, seen } = await setup();
  const batch = fs.writeBatch({});
  batch.set(fs.doc({}, "things", "a"), { count: fs.increment(1) }, { merge: true });
  batch.set(fs.doc({}, "things", "b"), { count: fs.increment(1) }, { merge: true });
  await batch.commit();
  assert.deepEqual(seen(), { a: { name: "A", count: 3 }, b: { count: 1 } });
  await fs.setDoc(fs.doc({}, "things", "a"), { name: "neu" });
  assert.deepEqual(seen().a, { name: "neu" });
});
