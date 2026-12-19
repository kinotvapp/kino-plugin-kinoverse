import test from "node:test";
import assert from "node:assert/strict";
globalThis.kino ??= { device: { lang: "es" } };
const { clean, comments, loadCartelera, recommend } = await import("../game/cartelera.mjs");

/** A fake kino.plugins: answers[alias.call] is a function of the argument (or a value); anything missing throws like Kino. */
const doors = (answers) => ({
  calls: [],
  async call(alias, call, arg) {
    this.calls.push(`${alias}.${call}`);
    const a = answers[`${alias}.${call}`];
    if (a === undefined) throw Object.assign(new Error("missing"), { code: "provider_missing" });
    return typeof a === "function" ? a(arg) : a;
  },
});
const film = (tmdb, more = {}) => ({ tmdb, kind: "movie", title: `Film ${tmdb}`, year: 2026, rating: 7.1, poster: `https://image.tmdb.org/t/p/w342/p${tmdb}.jpg`, ...more });

test("the listings come from ClaudIA and IMDb's extras from API KIMDb", async () => {
  const p = doors({
    "claudia.discover": { items: [film(1), film(2), film(3), film(3), { tmdb: 9, kind: "tv", title: "A series" }] },
    "imdb.fromTmdb": ({ tmdb }) => ({ id: `tt000000${tmdb}` }),
    "imdb.title": ({ id }) => ({ id, rating: 8.2, directors: [{ name: "Ana" }], runtimeMinutes: 101 }),
    "imdb.trailer": () => ({ videoId: "vi1", name: "Trailer 1" }),
  });
  const list = await loadCartelera(p);
  assert.deepEqual(list.map((f) => f.tmdb), [1, 2, 3]);
  assert.equal(list[0].imdb, "tt0000001"); assert.equal(list[0].imdbRating, 8.2); assert.equal(list[0].director, "Ana"); assert.equal(list[0].trailer, "Trailer 1");
});

test("without ClaudIA, or with too little, the cinema shows invented films", async () => {
  for (const p of [doors({}), doors({ "claudia.discover": { items: [film(1)] } })]) {
    const list = await loadCartelera(p);
    assert.ok(list.length >= 3 && list.every((f) => f.fake && !f.tmdb));
  }
});

test("without API KIMDb the posters stay, with no IMDb extras", async () => {
  const list = await loadCartelera(doors({ "claudia.discover": { items: [film(1), film(2), film(3)] } }));
  assert.equal(list.length, 3); assert.ok(list.every((f) => !f.imdb && !f.fake));
});

test("what the plugins say is checked: bad posters and ids are dropped, text is cut and cleaned", async () => {
  const list = await loadCartelera(doors({
    "claudia.discover": { items: [film(1, { poster: "https://evil.example/x.jpg", title: "**Big** `Film`" }), film(2, { year: 99999 }), film(3)] },
    "imdb.fromTmdb": () => ({ id: "../etc" }),
  }));
  assert.equal(list[0].poster, null); assert.equal(list[0].title, "Big Film"); assert.equal(list[1].year, null); assert.ok(list.every((f) => !f.imdb));
  assert.equal(clean("x".repeat(400), 50).length, 50); assert.equal(clean(""), null); assert.equal(clean(42), null);
});

test("ClaudIA's comments and pick: hers when she answers, ours when not", async () => {
  const films = [film(1), film(2)];
  const both = await comments(doors({ "claudia.askJson": { json: '{"lines": ["  ¡Qué *buena*!  ", 7]}' } }), films);
  assert.equal(both[0], "¡Qué buena!"); assert.ok(both[1].length > 10, "ours where hers is not text");
  assert.ok((await comments(doors({}), films)).every((l) => l.length > 10));
  assert.deepEqual(await recommend(doors({ "claudia.askJson": { json: '{"number": 2, "line": "Esa tiene dinosaurios."}' } }), films), { index: 1, line: "Esa tiene dinosaurios." });
  const bad = await recommend(doors({ "claudia.askJson": { json: '{"number": 7, "line": "Ninguna"}' } }), films);
  assert.equal(bad.index, null);
  assert.ok((await recommend(doors({ "claudia.askJson": { json: "not json" } }), films)).line.length > 10);
});

test("ClaudIA's pick knows what the person likes, when Kino told us", async () => {
  let prompt = "";
  const p = doors({ "claudia.askJson": (a) => { prompt = a.prompt; return { json: '{"number": 1, "line": "Esta da miedo, como te gusta."}' }; } });
  await recommend(p, [film(1), film(2)], { genres: ["Terror"], titles: ["Horror One"] });
  assert.match(prompt, /Terror, Horror One/);
  await recommend(p, [film(1), film(2)], null);
  assert.doesNotMatch(prompt, /Terror/);
});
