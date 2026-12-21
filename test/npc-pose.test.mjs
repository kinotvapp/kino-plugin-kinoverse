import test from "node:test";
import assert from "node:assert/strict";
const { npcPose, pedPose, rolloPose, claudiaPose, enemyPose, estaticaPose, recolor, hexToHsl, selects, NPC_LOOKS } = await import("../game/npc-sprite.mjs");
const NPCS = await import("../game/npcs-art.mjs");

test("townsfolk loop six frames; walkers six walk frames", () => {
  assert.deepEqual([0, 420, 2520, 2940].map(npcPose), ["idle0", "idle1", "idle0", "idle1"]);
  assert.deepEqual([0, 140, 700, 840].map((m) => pedPose(m)), ["walk0", "walk1", "walk5", "walk0"]);
});

test("Rollo floats, and talks while he speaks; ClaudIA smiles, blinks and talks", () => {
  assert.equal(rolloPose(0, false), "float0"); assert.equal(rolloPose(850, false), "float0"); assert.equal(rolloPose(300, false), "float2");
  assert.equal(rolloPose(0, true), "talk0"); assert.equal(rolloPose(570, true), "talk0"); assert.equal(rolloPose(150, true), "talk1");
  assert.equal(claudiaPose(0), "idle0"); assert.equal(claudiaPose(0, { blink: true }), "idle1");
  assert.deepEqual([0, 160].map((m) => claudiaPose(m, { talking: true })), ["idle2", "idle3"]);
});

test("the blob walks, then squashes across the time it stays flat", () => {
  assert.equal(enemyPose({ flat: 0 }, 0), "walk0"); assert.equal(enemyPose({ flat: 0 }, 250), "walk2");
  assert.deepEqual([400, 250, 100].map((flat) => enemyPose({ flat }, 0)), ["flat0", "flat1", "flat2"]);
});

test("La Estática: idle loop, winding up, the beam, dazed, and the ending", () => {
  assert.deepEqual([0, 300, 1200].map((m) => estaticaPose("cast", m)), ["idle0", "idle1", "idle0"]);
  assert.deepEqual([0, 300, 600, 1199].map((m) => estaticaPose("windup", m)), ["angry0", "angry1", "angry2", "angry3"]);
  assert.deepEqual([0, 500].map((m) => estaticaPose("charge", m)), ["angry4", "angry5"]);
  assert.deepEqual([0, 500].map((m) => estaticaPose("dip", m)), ["hit0", "hit1"]);
  assert.deepEqual([0, 250].map((m) => estaticaPose("stunned", m)), ["hit2", "hit3"]);
  assert.equal(estaticaPose("stunned", 0, 100), "hit2"); assert.equal(estaticaPose("gone", 0, 1200), "gone0"); assert.equal(estaticaPose("gone", 0, 2699), "gone5");
});

test("recolor only re-hues the selected entries and keeps their lightness", () => {
  const pal = ["#ffc594", "#41418d", "#403c76", "#000000"], rule = { h: [225, 275], minS: 0.2, l: [0.1, 0.5], hue: 140 };
  const out = recolor(pal, rule);
  assert.equal(out[0], pal[0]); assert.equal(out[3], pal[3]);
  for (const i of [1, 2]) {
    const a = hexToHsl(pal[i]), b = hexToHsl(out[i]);
    assert.ok(Math.abs(b.h - 140) < 3 && Math.abs(a.l - b.l) <= 0.02, `entry ${i}`);
  }
});

test("all six pedestrians have the original plus three looks", () => {
  for (const P of ["PED0", "PED1", "PED2", "PED3", "PED4", "PED5"]) assert.equal(NPC_LOOKS[P].length, 4, P);
});

test("a hue range may wrap past red", () => {
  assert.ok(selects("#d11f16", { h: [350, 12], minS: 0.5, l: [0, 1] })); assert.ok(!selects("#41418d", { h: [350, 12], minS: 0.5, l: [0, 1] }));
});

test("every look rule changes some clothes and leaves skin-like entries alone", () => {
  const skin = (hex) => { const { h, s, l } = hexToHsl(hex); return h >= 18 && h <= 40 && s >= 0.5 && l >= 0.6 && l <= 0.9; };
  for (const [P, looks] of Object.entries(NPC_LOOKS)) {
    assert.equal(looks[0], null); assert.ok(looks.length >= 3 && looks.length <= 4, P);
    const pal = NPCS[P + "_PALETTE"];
    for (const rule of looks.slice(1)) {
      const out = recolor(pal, rule);
      assert.ok(out.some((c, i) => c !== pal[i]), P + " changes something");
      pal.forEach((c, i) => { if (skin(c)) assert.equal(out[i], c, `${P} skin ${c}`); });
    }
  }
});
