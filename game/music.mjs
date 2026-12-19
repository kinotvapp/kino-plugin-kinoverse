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

/** Level 1, «Regreso al Martes»: a heroic 80s adventure-film fanfare in C, in triplets (div 3): brass with vibrato over
 * running strings, horns and timpani, big fifth and octave leaps, the borrowed minor iv (Fm) before the last phrase. In the
 * spirit of the film it winks at, but its own tune: no phrase of the original score (owner rule: the game is public). */
const CH = { C: ["C", "E", "G"], F: ["F", "A", "C"], Fm: ["F", "G#", "C"], G: ["G", "B", "D"], Am: ["A", "C", "E"], E: ["E", "G#", "B"] };
const PROG = ["C", "C", "F", "C", "Am", "F", "G", "G", "C", "E", "F", "Fm", "C", "G", "C", "C"];
const martes = {
  bpm: 108, div: 3,
  tracks: [
    // brass fanfare: long heroic notes with wide leaps and quick triplet turns, the borrowed minor iv (Fm) before the close
    { wave: "square", duty: 0.5, vol: 0.16, vib: 0.18, att: 0.04, notes: bars(
      "C5 - - - - - G5 - - E5 - -", "G5 - - - - - - - - C5 D5 E5", "F5 - - - - - A5 - - C6 - -", "G5 - - - - - - - - E5 F5 G5",
      "A5 - - - - - E5 - - C5 - -", "F5 - - - - - A5 - - C6 - -", "B5 - - - - - G5 - - D5 - -", "G5 - - - - - - - - D5 F5 G5",
      "C6 - - - - - G5 - - E5 - -", "G#5 - - - - - B5 - - E6 - -", "A5 - - - - - C6 - - F6 - -", "G#5 - - - - - F5 - - C6 - -",
      "E5 - - G5 - - C6 - - E6 - -", "D6 - - - - - B5 - - G5 - -", "C6 - - - - - G5 E5 G5 C6 - -", "C6 - - - - - - - - . . .") },
    // horns: the chord's third and fifth, sustained
    { wave: "square", duty: 0.25, vol: 0.05, vib: 0.1, att: 0.07, notes: bars(...PROG.map((c) => { const [, t, f] = CH[c]; return `${t}4 - - - - - ${f}4 - - - - -`; })) },
    // strings: a running triplet arpeggio of each chord
    { wave: "saw", vol: 0.045, notes: bars(...PROG.map((c) => { const [r, t, f] = CH[c]; return rep(2, `${r}4 ${t}4 ${f}4 ${r}5 ${f}4 ${t}4`); })) },
    // bells / piccolo descant: silent at first, enters for the second half to lift the climax
    { wave: "triangle", vol: 0.07, att: 0.004, notes: bars(
      rep(8, ". . . . . . . . . . . ."),
      ". . . . . . G6 - - E6 - -", "G#6 - - - - - - - - B5 - -", "A6 - - - - - - - - F6 - -", "G#6 - - - - - - - - C6 - -",
      "C7 - - - - - G6 - - E6 - -", "B6 - - - - - - - - D6 - -", "C7 - - - - - - - - G6 - -", "C7 - - - - - - - - . . .") },
    // bass
    { wave: "triangle", vol: 0.38, notes: bars(...PROG.map((c) => { const [r, , f] = CH[c]; return `${r}2 - - ${r}3 - - ${f}2 - - ${r}3 - -`; })) },
    // timpani and cymbals
    { drums: true, vol: 0.28, notes: bars(
      rep(3, "k . . h . . s . . h . ."), "k . . h . . s . . k k k",
      rep(3, "k . . h . . s . . h . ."), "k . s . k . s . k . s .",
      rep(3, "k . . h . . s . . h . ."), "k . . s . . k k k s s s",
      rep(3, "k . . h . . s . . h . ."), "k s s k s s k s s k k k") },
  ],
};

export const SONGS = { sala, martes };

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
