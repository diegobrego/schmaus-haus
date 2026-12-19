// Checks the shopping list icons: every catalog entry has a doodle, every doodle is used,
// and common item names get the icon (and aisle) you'd expect.
// Run with: node --test tests/*.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
const start = html.indexOf("  const DOODLES = {");
const end = html.indexOf("  // Everyday items offered while typing");
assert.ok(start > 0 && end > start, "DOODLES / CATALOG block not found in index.html");
const lookupStart = html.indexOf("  const keyOf = (name)");
const lookupEnd = html.indexOf("  // Splits \"250 g Linsen\"");
const { DOODLES, CATALOG, lookup } = new Function(html.slice(start, end) + html.slice(lookupStart, lookupEnd)
  + "\nreturn { DOODLES, CATALOG, lookup };")();

test("every catalog icon has a doodle and every doodle is used", () => {
  for (const entry of CATALOG) assert.ok(DOODLES[entry.icon], `no doodle for ${entry.icon}`);
  const used = new Set(CATALOG.map((e) => e.icon));
  for (const key of Object.keys(DOODLES)) assert.ok(used.has(key), `doodle ${key} is never used`);
});

test("there are plenty of icons", () => {
  assert.ok(Object.keys(DOODLES).length >= 170, `only ${Object.keys(DOODLES).length} doodles`);
});

test("items get the specific icon", () => {
  const cases = {
    "Himbeeren": "himbeere", "Heidelbeeren": "🫐", "Erdbeeren": "🍓", "Kirschen": "🍒", "Granatapfel": "granatapfel",
    "Limetten": "limette", "Radieschen": "radieschen", "Lauch": "lauch", "Knoblauch": "🧄", "Bärlauch": "🌿",
    "Frühlingszwiebeln": "frühlingszwiebel", "Süßkartoffeln": "süßkartoffel", "Kartoffeln": "🥔", "Chili": "🌶️",
    "Blumenkohl": "blumenkohl", "Rosenkohl": "kohl", "Kohlrabi": "kohlrabi", "Spinat": "blatt", "Spargel": "spargel",
    "Baguette": "🥖", "Croissants": "🥐", "Brezeln": "🥨", "Toast": "toast", "Käsekuchen": "🍰", "Pfannkuchen": "🥞",
    "Hafermilch": "hafermilch", "Buttermilch": "🥛", "Frischkäse": "becher", "Joghurt": "joghurt", "Tofu": "tofu",
    "Hackfleisch": "hackfleisch", "Schinken": "🍖", "Salami": "salami", "Bratwurst": "🌭", "Lachs": "lachs",
    "Thunfisch": "thunfisch", "Ramen": "🍜", "Basmatireis": "🍚", "Müsli": "🥣", "Kidneybohnen": "🫘",
    "Gemüsebrühe": "🍲", "Tomatensuppe": "🍲", "Olivenöl": "🫒", "Apfelessig": "🫒", "Oliven": "oliven", "Ketchup": "ketchup",
    "Marmelade": "marmelade", "Erdnussbutter": "aufstrich", "Walnüsse": "walnuss", "Erdnüsse": "🥜",
    "Sonnenblumenkerne": "🥜", "Mehl": "mehl", "Kartoffelstärke": "mehl", "Weizenmehl": "mehl", "Zucker": "zucker",
    "Vanillezucker": "päckchen", "Pfeffer": "pfeffer", "Zimt": "zimt", "Paprikapulver": "gewürz", "Salz": "🧂",
    "Eis": "🍦", "Eiswürfel": "🧊", "Tiefkühlpizza": "🍕", "Chips": "chips", "Kekse": "🍪", "Butterkeks": "🍪",
    "Gummibärchen": "gummibär", "Salzstangen": "🥨", "Studentenfutter": "🥜", "Orangensaft": "🧃", "Cola": "🥤",
    "Sprudel": "limo", "Wasser": "wasserflasche", "Wassermelone": "🍉", "Sekt": "🍾", "Whisky": "🥃",
    "Pfefferminztee": "🍵", "Eistee": "limo", "Kaffee": "☕", "Küchenrolle": "küchenrolle", "Taschentücher": "taschentücher",
    "Spülmittel": "spülmittel", "Spülmaschinentabs": "tabs", "Waschmittel": "waschmittel", "Müllbeutel": "müll",
    "Alufolie": "folie", "Batterien": "🔋", "Glühbirne": "💡", "Allzweckreiniger": "putzmittel", "Blumen": "💐",
    "Blumenerde": "🪴", "Katzenfutter": "🐱", "Hundefutter": "🦴", "Seife": "🧼", "Zahnpasta": "zahnpasta",
    "Deo": "deo", "Rasierer": "🪒", "Sonnencreme": "☀️", "Ibuprofen": "💊", "Pflaster": "🩹", "Babymilch": "🍼",
    "Windeln": "👶", "Sonnenblumenöl": "🫒", "Currywurst": "salami",
  };
  for (const [name, icon] of Object.entries(cases)) assert.equal(lookup(name)?.icon, icon, name);
});

test("items land in the right aisle", () => {
  const aisles = { "Thunfisch": 5, "Lachs": 3, "Kirschen": 0, "Müsli": 4, "Eis": 7, "Zucker": 6, "Kekse": 8,
    "Sekt": 9, "Müllbeutel": 10, "Zahnpasta": 11, "Hafermilch": 2, "Croissants": 1 };
  for (const [name, aisle] of Object.entries(aisles)) assert.equal(lookup(name)?.aisle, aisle, name);
});
