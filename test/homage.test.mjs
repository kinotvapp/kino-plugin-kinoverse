import test from "node:test";
import assert from "node:assert/strict";
import { loadHomage, sized } from "../game/homage.mjs";

const IMDB = "https://m.media-amazon.com/images/M/MV5BAbc123@._V1_FMjpg_UX1000_.jpg";
const doors = (answers) => ({ async call(alias, call, arg) { const a = answers[`${alias}.${call}`]; if (a === undefined) throw Object.assign(new Error("x"), { code: "provider_missing" }); return typeof a === "function" ? a(arg) : a; } });
const homage = { q: "a film", year: 1985, tmdb: 105 };

test("an IMDb picture is asked at exactly the width it is shown; anything else is refused", () => {
  assert.equal(sized(IMDB, 96), "https://m.media-amazon.com/images/M/MV5BAbc123@._V1_QL75_UX96_.jpg");
  assert.equal(sized("https://evil.example/x.jpg", 96), null);
});

test("KIMDb first: its pictures at two sizes, with their captions", async () => {
  const p = doors({ "imdb.search": [{ id: "tt0088763", overview: "x" }], "imdb.images": { images: [{ url: IMDB, caption: "  A  scene " }, { url: "https://evil.example/y.jpg" }] } });
  const h = await loadHomage({ plugins: p, script: null }, homage);
  assert.equal(h.pictures.length, 1); assert.match(h.pictures[0].thumb, /UX96_/); assert.match(h.pictures[0].big, /UX320_/); assert.equal(h.pictures[0].caption, "A scene");
});

test("without KIMDb, TMDB through plugin.js; without both, null", async () => {
  const script = { call: async () => ({ posters: ["https://image.tmdb.org/t/p/w185/a.jpg"], stills: ["https://image.tmdb.org/t/p/w300/b.jpg"] }) };
  const h = await loadHomage({ plugins: doors({}), script }, homage);
  assert.deepEqual(h.pictures.map((x) => x.big), ["https://image.tmdb.org/t/p/w342/a.jpg", "https://image.tmdb.org/t/p/w780/b.jpg"]);
  assert.equal(await loadHomage({ plugins: doors({}), script: { call: async () => { throw new Error("x"); } } }, homage), null);
});

test("plugin.js: TMDB pictures it trusts; tastes only after a press", async () => {
  globalThis.kino = {
    tmdb: async () => ({ images: { posters: [{ file_path: "/p1.jpg" }, { file_path: "../x" }], backdrops: [{ file_path: "/b1.jpg" }] } }),
    library: { stats: async () => ({ top: [{ title: "Horror One", genres: ["Terror"], seconds: 9 }, { title: "Comedy", genres: ["Comedia"], seconds: 2 }] }) },
  };
  const { web_homage, web_tastes } = await import("../plugin.js");
  assert.deepEqual((await web_homage({ tmdb: 105 })).posters, ["https://image.tmdb.org/t/p/w185/p1.jpg"]);
  assert.equal(await web_tastes({}, { action: false }), null);
  assert.deepEqual(await web_tastes({}, { action: true }), { genres: ["Terror", "Comedia"], titles: ["Horror One", "Comedy"] });
  globalThis.kino.library = { stats: async () => { throw Object.assign(new Error("off"), { code: "permission_denied" }); } };
  assert.equal(await web_tastes({}, { action: true }), null);
});

test("plugin.js: the shelf of watched films, only after a press, with TMDB covers it trusts", async () => {
  globalThis.kino = {
    tmdb: async (path) => ({ "/movie/1": { poster_path: "/a.jpg" }, "/tv/2": { poster_path: "../x" } })[path] ?? {},
    library: { watched: async () => [{ title: "Film A", kind: "movie", ids: { tmdb: 1 } }, { title: "Show B", kind: "series", ids: { tmdb: 2 } }, { title: "Film A", kind: "movie", ids: { tmdb: 1 } }, { title: "No ids", kind: "movie", ids: {} }] },
  };
  const { web_shelf } = await import("../plugin.js");
  assert.equal(await web_shelf({}, { action: false }), null);
  assert.deepEqual(await web_shelf({}, { action: true }), [{ title: "Film A", poster: "https://image.tmdb.org/t/p/w154/a.jpg" }, { title: "Show B", poster: null }, { title: "No ids", poster: null }]);
});
