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

/** Level 1, «Regreso al Martes»: a big 80s adventure-film march in C (brass fanfare over running strings and timpani), in the
 * spirit of the film it winks at but its own tune: no phrase of the original score. */
const CH = { C: ["C", "E", "G"], F: ["F", "A", "C"], G: ["G", "B", "D"], Am: ["A", "C", "E"], Em: ["E", "G", "B"], D: ["D", "F#", "A"] };
const PROG = ["C", "F", "C", "G", "Am", "F", "D", "G", "F", "G", "Em", "Am", "F", "G", "C", "C"];
const strings = (c) => { const [r, t, f] = CH[c]; return `${r}4 ${f}4 ${r}5 ${f}4 ${t}4 ${f}4 ${r}5 ${f}4`; };
const march = (c) => { const [r, , f] = CH[c]; return `${r}2 - ${r}3 - ${f}2 - ${r}3 -`; };
const martes = {
  bpm: 138,
  tracks: [
    { wave: "square", duty: 0.5, vol: 0.17, notes: bars(
      "C5 - - G4 C5 E5 G5 -", "A5 - - - G5 F5 E5 F5", "G5 - - - E5 - C5 -", "D5 - - - - - G4 -",
      "A4 - - E5 A5 - C6 -", "C6 - - - A5 - F5 -", "F#5 - A5 - D6 - C6 -", "B5 - - - - - . .",
      "F5 - A5 - C6 - A5 -", "B5 - D6 - G6 - - -", "E6 - D6 - B5 - G5 -", "A5 - - - E5 - A5 -",
      "F6 - E6 - D6 - C6 -", "D6 - C6 - B5 - D6 -", "C6 - - - G5 - E5 -", "C6 - - - - - . .") },
    { wave: "square", duty: 0.25, vol: 0.06, notes: bars(...PROG.map((c) => { const [, t, f] = CH[c]; return `${t}4 - - - ${f}4 - - -`; })) }, // horns: the chord's third and fifth
    { wave: "square", duty: 0.125, vol: 0.05, notes: bars(...PROG.map(strings)) },
    { wave: "triangle", vol: 0.4, notes: bars(...PROG.map(march)) },
    { drums: true, vol: 0.26, notes: bars(rep(7, "k . s . k k s ."), "k s s s k s k k", rep(7, "k . s . k k s ."), "k k s s k s s s") },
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
export const lengthSeconds = (song) => (steps(song) * 30) / song.bpm; // an eighth note is half a beat

/** Mixes a song to one loop of mono samples in [-1, 1]. Pure and deterministic. */
export function renderSong(song, rate = 22050) {
  const step = Math.round((rate * 30) / song.bpm), total = steps(song) * step, out = new Float32Array(total);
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
      const a = n.at * step, len = (n.end - n.at) * step, att = rate * 0.006, rel = Math.min(len * 0.25, rate * 0.04);
      let ph = 0, lp = 0;
      for (let j = 0; j < len && a + j < total; j++) {
        ph = (ph + n.f / rate) % 1;
        let v = tr.wave === "square" ? (ph < (tr.duty ?? 0.5) ? 1 : -1) : 1 - 4 * Math.abs(ph - 0.5);
        if (tr.wave === "square") { lp += (v - lp) * 0.35; v = lp; } // soften the edges a little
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
