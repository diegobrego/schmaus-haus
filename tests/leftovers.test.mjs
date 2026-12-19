// Checks which ingredient lines count as a "big pack" for the Reste-Tipp in the Wochenplan.
// Run with: node --test tests/*.test.mjs
// The matching code lives in index.html; this pulls out the BULK list and hasWord and runs them.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
const start = html.indexOf("  const BULK = [");
const end = html.indexOf("  // The big-pack ingredients in a recipe");
assert.ok(start > 0 && end > start, "BULK block not found in index.html");
const { BULK, hasWord } = new Function(html.slice(start, end) + "\nreturn { BULK, hasWord };")();

// The BULK names one ingredient line counts as (same steps as bulkOf in index.html).
const bulk = (line) => {
  const low = line.toLowerCase();
  const words = low.split(/[^\p{L}\p{N}]+/u).filter(Boolean);
  return BULK.filter((b) => hasWord(low, words, b.words) && !hasWord(low, words, b.not)).map((b) => b.name);
};

test("compound words don't match the end of another word", () => {
  assert.deepEqual(bulk("2 Zehen Knoblauch"), []);
  assert.deepEqual(bulk("1 Bund Bärlauch"), []);
  assert.deepEqual(bulk("1 Bund Schnittlauch"), ["Schnittlauch"]);
  assert.deepEqual(bulk("1 Stange Lauch"), ["Lauch"]);
  assert.deepEqual(bulk("2 Lauchstangen"), ["Lauch"]);
  assert.deepEqual(bulk("3 Lauchzwiebeln"), ["Frühlingszwiebeln"]);
  assert.deepEqual(bulk("2 Zwiebeln"), []);
  assert.deepEqual(bulk("1 Bund Frühlingszwiebeln"), ["Frühlingszwiebeln"]);
});

test("things that are used up or keep for weeks don't count", () => {
  for (const line of ["500 g Spaghetti", "250 g Reis", "1 Steak", "500 g Hackfleisch", "1 Dose Tomaten",
    "2 EL Tomatenmark", "500 ml passierte Tomaten", "1 TL Paprika edelsüß", "Paprikapulver", "Thymian, getrocknet",
    "2 Süßkartoffeln", "1 EL Kartoffelstärke", "Selleriesalz", "Kürbiskerne", "Sahnemeerrettich", "1 TL Koriander"]) {
    assert.deepEqual(bulk(line), [], line);
  }
});

test("big packs are found, also in plural and compounds", () => {
  const cases = {
    "1 kg Karotten": ["Karotten"], "2 Möhren": ["Karotten"], "Bundmöhren": ["Karotten"],
    "6 Tomaten": ["Tomaten"], "250 g Cherrytomaten": ["Tomaten"], "Rispentomaten": ["Tomaten"],
    "500 g Kartoffeln, festkochend": ["Kartoffeln"], "1/2 Weißkohl": ["Kohl"], "Staudensellerie": ["Sellerie"],
    "2 rote Paprika": ["Paprika"], "1 Hokkaido-Kürbis": ["Kürbis"], "200 g Babyspinat": ["Spinat"],
    "250 g Champignons": ["Champignons"], "1 Bund glatte Petersilie": ["Petersilie"],
    "200 ml Schlagsahne": ["Sahne"], "200 g saure Sahne": ["Schmand"], "150 g Naturjoghurt": ["Joghurt"],
    "250 g Magerquark": ["Quark"], "200 g Feta": ["Feta"], "1 Dose Kokosmilch": ["Kokosmilch"],
  };
  for (const [line, want] of Object.entries(cases)) assert.deepEqual(bulk(line), want, line);
});
