// The game's music, composed for Kinoverse and rendered in code at start-up (no audio files in the package): a tiny
// chiptune tracker. Each track is a list of steps (one eighth note each): a note name ("A4", "A#4"), "-" to hold the
// previous note, "." for silence; drum tracks use k (kick), s (snare), h (hat). renderSong() mixes a song to mono PCM
// the page loops it in Web Audio (toWav() wraps it as a WAV file, for listening to it outside the game).

const bars = (...b) => b.join(" ");
const rep = (n, s) => Array(n).fill(s).join(" ");

/** The living room, the walk and the cinema: slow and soft, a music box in F. */
const sala = {
  bpm: 84,
  tracks: [
    { wave: "triangle", vol: 0.42, notes: bars(
      "A4 - C5 - F5 - E5 -", "D5 - - - A4 - - -", "A#4 - D5 - F5 - D5 -", "C5 - - - - - . .",
      "A4 - C5 - F5 - G5 -", "A5 - G5 - F5 - D5 -", "D5 - C5 - A#4 - A4 -", "G4 - - - F4 - - -") },
    { wave: "triangle", vol: 0.12, notes: bars(
      "F4 A4 C5 A4 F4 A4 C5 A4", "D4 F4 A4 F4 D4 F4 A4 F4", "A#3 D4 F4 D4 A#3 D4 F4 D4", "C4 E4 G4 E4 C4 E4 G4 E4",
      "F4 A4 C5 A4 F4 A4 C5 A4", "D4 F4 A4 F4 D4 F4 A4 F4", "A#3 D4 F4 D4 A#3 D4 F4 D4", "C4 E4 G4 E4 C4 E4 G4 E4") },
    { wave: "triangle", vol: 0.38, notes: bars(
      "F2 - - - C3 - - -", "D2 - - - A2 - - -", "A#1 - - - F2 - - -", "C2 - - - G2 - - -",
      "F2 - - - C3 - - -", "D2 - - - A2 - - -", "A#1 - - - F2 - - -", "C2 - G2 - C3 - - -") },
    { drums: true, vol: 0.18, notes: rep(8, ". . h . . . h .") },
  ],
};

/** The results screen: a 1950s doo-wop rock'n'roll shuffle in C, I-vi-IV-V twice a bar each (16 bars, triplet feel, 150 bpm). */
const results = (() => {
  const prog = [["C2 G2 C3 G2", "C4 E4 G4"], ["A1 E2 A2 E2", "A3 C4 E4"], ["F2 C3 F2 C3", "A3 C4 F4"], ["G2 D3 G2 D3", "B3 D4 G4"]];
  const form = [0, 1, 2, 3, 0, 1, 2, 3, 0, 1, 2, 3, 0, 1, 2, 3]; // the chord of each bar
  const bass = form.map((c) => prog[c][0].split(" ").map((n) => `${n} - -`).join(" "));
  const stab = (i) => form.map((c) => rep(4, `${prog[c][1].split(" ")[i]} - ${prog[c][1].split(" ")[i]}`)); // long-short on every beat
  const hook = ["G5 - - E5 - G5 C6 - - - - .", "A5 - - G5 - E5 C5 - - . . .", "A5 - - A5 - C6 A5 - - F5 - .", "G5 - - - - - D5 - G5 - - ."];
  return {
    bpm: 150, div: 3,
    tracks: [
      { wave: "square", duty: 0.25, vol: 0.14, vib: 0.12, notes: bars(
        ...hook, hook[0], hook[1], "F5 - - A5 - C6 D6 - - C6 - .", "B5 - - G5 - D5 G5 - - - - .",
        "C6 - - C6 - E6 D6 - C6 - G5 -", "A5 - - C6 - A5 G5 - - E5 - .", "F5 - A5 - C6 - A5 - F5 - . .", "G5 - - B5 - D6 B5 - - G5 - .", ...hook) },
      { wave: "triangle", vol: 0.1, notes: bars(...stab(0)) }, { wave: "triangle", vol: 0.1, notes: bars(...stab(1)) }, { wave: "triangle", vol: 0.1, notes: bars(...stab(2)) },
      { wave: "triangle", vol: 0.4, notes: bars(...bass) },
      { drums: true, vol: 0.2, notes: rep(16, "k . . s . . k . . s . .") },
      { drums: true, vol: 0.12, notes: rep(64, "h . h") },
    ],
  };
})();

/** The sound of an extra life: a short bright rising arpeggio, about half a second (a song of its own, played once). */
export const ONE_UP = { bpm: 420, tracks: [
  { wave: "square", duty: 0.25, vol: 0.3, notes: "C5 E5 G5 C6 - - - -" },
  { wave: "triangle", vol: 0.25, notes: "C4 E4 G4 C5 - - - -" },
] };

export const SONGS = { sala, results }; // the songs of the base game; a level brings its own (level.song)

const NOTE = { C: 0, "C#": 1, D: 2, "D#": 3, E: 4, F: 5, "F#": 6, G: 7, "G#": 8, A: 9, "A#": 10, B: 11 };
/** "A4" -> 440 Hz; null for anything that is not a note. */
export const freq = (name) => {
  const m = /^([A-G]#?)(\d)$/.exec(name);
  return m ? 440 * 2 ** ((NOTE[m[1]] + (Number(m[2]) + 1) * 12 - 69) / 12) : null;
};
export const steps = (song) => song.tracks[0].notes.split(" ").length;
export const lengthSeconds = (song) => (steps(song) * 60) / (song.bpm * (song.div ?? 2)); // div steps per beat: 2 eighths, 3 triplets

/** Mixes a song to one loop of mono samples in [-1, 1]. Pure and deterministic. */
export function renderSong(song, rate = 22050) {
  const step = Math.round((rate * 60) / (song.bpm * (song.div ?? 2))), total = steps(song) * step, out = new Float32Array(total);
  let seed = 12345; const noise = () => ((seed = (seed * 1103515245 + 12345) >>> 0) / 2 ** 31) - 1;
  for (const tr of song.tracks) {
    const tokens = tr.notes.split(" ");
    if (tr.drums) {
      tokens.forEach((d, i) => {
        const at = i * step, len = d === "k" ? 0.16 : d === "s" ? 0.14 : 0.035;
        if (d === ".") return;
        let ph = 0, lp = 0;
        for (let j = 0; j < len * rate && at + j < total; j++) {
          const t = j / rate, env = (1 - t / len) ** 2;
          let v;
          if (d === "k") { ph += (2 * Math.PI * (120 * Math.exp(-t * 30) + 45)) / rate; v = Math.sin(ph); }
          else if (d === "s") { const n = noise(); v = n * 0.8 + Math.sin(2 * Math.PI * 190 * t) * 0.3; }
          else { const n = noise(); v = n - lp; lp = n; v *= 0.6; } // hat: high-passed noise
          out[at + j] += v * env * tr.vol;
        }
      });
      continue;
    }
    // Notes with their holds: [start step, length in steps, Hz]
    const notes = [];
    tokens.forEach((tk, i) => { if (tk === "-") { if (notes.length && notes.at(-1).end === i) notes.at(-1).end = i + 1; } else if (tk !== ".") notes.push({ at: i, end: i + 1, f: freq(tk) }); });
    for (const n of notes) {
      const a = n.at * step, len = (n.end - n.at) * step, att = rate * (tr.att ?? 0.006), rel = Math.min(len * 0.25, rate * 0.04);
      let ph = 0, lp = 0;
      for (let j = 0; j < len && a + j < total; j++) {
        const f = tr.vib ? n.f * 2 ** ((tr.vib * Math.sin(2 * Math.PI * 5.5 * j / rate) * Math.min(1, j / (rate * 0.25))) / 12) : n.f; // vibrato, eased in
        ph = (ph + f / rate) % 1;
        let v = tr.wave === "square" ? (ph < (tr.duty ?? 0.5) ? 1 : -1) : tr.wave === "saw" ? 2 * ph - 1 : 1 - 4 * Math.abs(ph - 0.5);
        if (tr.wave !== "triangle") { lp += (v - lp) * (tr.wave === "saw" ? 0.2 : 0.35); v = lp; } // soften the edges a little
        const env = Math.min(1, j / att) * Math.min(1, (len - j) / rel) * (1 - 0.25 * (j / len));
        out[a + j] += v * env * tr.vol;
      }
    }
  }
  let peak = 0; for (const v of out) peak = Math.max(peak, Math.abs(v));
  if (peak > 0.9) for (let i = 0; i < total; i++) out[i] *= 0.9 / peak;
  return out;
}

/** 16-bit mono PCM WAV bytes. */
export function toWav(samples, rate = 22050) {
  const bytes = new Uint8Array(44 + samples.length * 2), d = new DataView(bytes.buffer);
  const str = (o, s) => [...s].forEach((c, i) => d.setUint8(o + i, c.charCodeAt(0)));
  str(0, "RIFF"); d.setUint32(4, 36 + samples.length * 2, true); str(8, "WAVE"); str(12, "fmt ");
  d.setUint32(16, 16, true); d.setUint16(20, 1, true); d.setUint16(22, 1, true); d.setUint32(24, rate, true);
  d.setUint32(28, rate * 2, true); d.setUint16(32, 2, true); d.setUint16(34, 16, true); str(36, "data"); d.setUint32(40, samples.length * 2, true);
  for (let i = 0; i < samples.length; i++) d.setInt16(44 + i * 2, Math.max(-1, Math.min(1, samples[i])) * 32767, true);
  return bytes;
}
