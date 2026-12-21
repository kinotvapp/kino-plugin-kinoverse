import { test } from "node:test";
import assert from "node:assert/strict";
import { song as martes } from "../game/levels/martes/song.mjs";
import { SONGS as BASE, freq, steps, lengthSeconds, renderSong, toWav } from "../game/music.mjs";

const SONGS = { ...BASE, martes };

test("every track of a song is as long as the others, and every token is a note, a hold, a rest or a drum", () => {
  for (const [name, s] of Object.entries(SONGS)) {
    for (const tr of s.tracks) {
      const tokens = tr.notes.split(" ");
      assert.equal(tokens.length, steps(s), `${name}: track lengths differ`);
      for (const tk of tokens) assert.ok(tr.drums ? /^[ksh.]$/.test(tk) : tk === "-" || tk === "." || freq(tk), `${name}: bad token ${tk}`);
    }
    assert.ok(lengthSeconds(s) > 15 && lengthSeconds(s) < 60, `${name}: loop length ${lengthSeconds(s)}`);
  }
});

test("A4 is 440 Hz and octaves double", () => {
  assert.equal(freq("A4"), 440);
  assert.ok(Math.abs(freq("A5") - 880) < 1e-9);
  assert.ok(Math.abs(freq("C4") - 261.6256) < 1e-3);
  assert.equal(freq("H4"), null);
});

test("a song renders to one loop of audible, unclipped samples, the same every time, and wraps as a WAV", () => {
  const a = renderSong(SONGS.martes), b = renderSong(SONGS.martes);
  assert.equal(a.length, steps(SONGS.martes) * Math.round((22050 * 60) / (SONGS.martes.bpm * (SONGS.martes.div ?? 2))));
  let peak = 0, energy = 0; for (const v of a) { peak = Math.max(peak, Math.abs(v)); energy += v * v; }
  assert.ok(peak <= 0.9 + 1e-6 && peak > 0.2, `peak ${peak}`);
  assert.ok(energy / a.length > 0.003, "audible");
  assert.deepEqual(a.slice(1000, 1100), b.slice(1000, 1100));
  const wav = toWav(a);
  assert.equal(String.fromCharCode(...wav.slice(0, 4)), "RIFF");
  assert.equal(wav.length, 44 + a.length * 2);
});

test("the results tune and the 1-up jingle render, and the tune loops to the same length every pass", async () => {
  const { ONE_UP } = await import("../game/music.mjs");
  assert.ok(BASE.results, "results is a base song");
  const a = renderSong(BASE.results), b = renderSong(BASE.results);
  assert.equal(a.length, b.length);
  assert.equal(a.length, steps(BASE.results) * Math.round((22050 * 60) / (BASE.results.bpm * BASE.results.div)));
  assert.equal(steps(BASE.results), 16 * 12);
  let energy = 0; for (const v of a) energy += v * v;
  assert.ok(energy / a.length > 0.003, "audible");
  const j = renderSong(ONE_UP), secs = j.length / 22050;
  assert.ok(secs > 0.4 && secs < 0.7 && j.some((v) => Math.abs(v) > 0.2), `jingle ${secs}s`);
});
