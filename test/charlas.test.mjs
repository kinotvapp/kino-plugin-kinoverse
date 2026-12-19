import test from "node:test";
import assert from "node:assert/strict";
globalThis.kino ??= { device: { lang: "es" } };
const { heardLines, loadCharlas, rememberHeard, ROLES, safeLine, speaker } = await import("../game/charlas.mjs");

const doors = (answers) => ({ calls: [], async call(alias, call, arg) { this.calls.push([`${alias}.${call}`, arg]); const a = answers[`${alias}.${call}`]; if (a === undefined) throw Object.assign(new Error("x"), { code: "provider_missing" }); return typeof a === "function" ? a(arg) : a; } });
const homage = { level: "Regreso al Martes", homage: { q: "time travel 1985", year: 1985 } };

test("one ask writes every role; KIMDb's facts go into it; her lines win and ours fill the gaps", async () => {
  const p = doors({
    "imdb.search": [{ id: "tt0088763" }], "imdb.title": { id: "tt0088763", year: 1985, genres: ["Adventure"], directors: [{ name: "Some Director" }] },
    "claudia.askJson": { json: JSON.stringify({ vendor: ["Pan del martes, versión extendida.", "**Hoy** no hay miércoles."], maton: [42] }) },
  });
  const out = await loadCharlas(p, homage);
  assert.equal(p.calls.filter(([c]) => c === "claudia.askJson").length, 1);
  assert.match(p.calls.find(([c]) => c === "claudia.askJson")[1].prompt, /1985/);
  assert.deepEqual(out.vendor, ["Pan del martes, versión extendida.", "Hoy no hay miércoles."]);
  for (const k of Object.keys(ROLES)) assert.ok(out[k].length >= 1 && out[k].every((l) => typeof l === "string" && l.length > 5), k);
});

test("without ClaudIA or KIMDb every role still has our own lines", async () => {
  const out = await loadCharlas(doors({}), homage);
  for (const k of Object.keys(ROLES)) assert.ok(out[k].length >= 1, k);
});

test("a line that names the original film's people or things is dropped", () => {
  assert.equal(safeLine("¡Gran Scott, Marty!"), null);
  assert.equal(safeLine("Ese auto plateado parece un DeLorean"), null);
  assert.equal(safeLine("El martes nunca termina, como mis chistes."), "El martes nunca termina, como mis chistes.");
});

test("a speaker takes its lines in turn", () => {
  const next = speaker(["a", "b"]);
  assert.deepEqual([next(), next(), next()], ["a", "b", "a"]);
});

test("what the player already heard is remembered and ClaudIA is asked not to repeat it", async () => {
  const mem = new Map(), storage = { get: async (k) => mem.get(k), set: async (k, v) => { mem.set(k, v); } };
  await rememberHeard(storage, ["Uno", "Dos"]); await rememberHeard(storage, ["Dos", "Tres"]);
  assert.deepEqual(await heardLines(storage), ["Uno", "Dos", "Tres"]);
  let prompt = "";
  await loadCharlas(doors({ "claudia.askJson": (a) => { prompt = a.prompt; return { json: "{}" }; } }), { ...homage, heard: await heardLines(storage) });
  assert.match(prompt, /no las repitas[\s\S]*- Tres/);
});
