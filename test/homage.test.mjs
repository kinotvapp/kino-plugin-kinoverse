import test from "node:test";
import assert from "node:assert/strict";
import { loadHomage } from "../game/homage.mjs";

test("the page gets only TMDB pictures, posters and stills interleaved; a failure is null", async () => {
  const script = { call: async (name, arg) => { assert.equal(name, "homage"); assert.equal(arg.tmdb, 105); return { tagline: "  Un  lema ", posters: ["https://image.tmdb.org/t/p/w185/a.jpg", "https://evil.example/x.jpg"], stills: ["https://image.tmdb.org/t/p/w300/b.jpg"] }; } };
  assert.deepEqual(await loadHomage(script, 105), { tagline: "Un lema", overview: "", pictures: ["https://image.tmdb.org/t/p/w185/a.jpg", "https://image.tmdb.org/t/p/w300/b.jpg"] });
  assert.equal(await loadHomage({ call: async () => { throw new Error("no"); } }, 105), null);
});

test("plugin.js asks TMDB through Kino and returns only image paths it trusts", async () => {
  globalThis.kino = { tmdb: async (path, params) => { assert.equal(path, "/movie/105"); assert.equal(params.append_to_response, "images"); return { title: "T", images: { posters: [{ file_path: "/p1.jpg" }, { file_path: "../x" }], backdrops: [{ file_path: "/b1.jpg" }] } }; } };
  const { web_homage } = await import("../plugin.js");
  const r = await web_homage({ tmdb: 105 });
  assert.deepEqual(r.posters, ["https://image.tmdb.org/t/p/w185/p1.jpg"]); assert.deepEqual(r.stills, ["https://image.tmdb.org/t/p/w300/b1.jpg"]);
  await assert.rejects(web_homage({ tmdb: "105; drop" }));
});
