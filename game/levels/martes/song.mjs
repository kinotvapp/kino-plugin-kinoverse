// «Regreso al Martes»'s song, in the tracker format of game/music.mjs (renderSong turns it into samples).
const bars = (...b) => b.join(" ");

/** Level 1, «Regreso al Martes»: Back to the Future main theme (Alan Silvestri), transcribed from the soundtrack MIDI
 * (fanfare + development + theme), transposed Db->C, 16th-note grid at the recording's ~151 BPM. Melody, bass and the
 * root/fifth pad/strings are taken straight from the score. */
export const song = {
  bpm: 151,
  div: 4,
  tracks: [
    // brass — the melody (skyline of trumpet/oboe/violins/clarinet)
    { wave: "square", duty: 0.5, vol: 0.18, vib: 0.13, att: 0.03, notes: bars(
      ". . . . C4 . . . G4 - - - . . E5 .",       "A#4 - - - - - . G4 A4 . . G4 . F4 . .",
      "G4 - - - - - - - - - - - - - - -",       "- - - - - - - . . . . . C4 . . .",
      "G4 - - - - . C5 . A#4 - - - - - . G4",       "A4 . . G4 . E4 . . G4 - - - - - - -",
      "- - - - - - - - - - - - - - - -",       "- - - - - - - - - - - - - - - .",
      "G4 - - - E5 G4 - . C4 - - - - - - .",       "F#4 - - - - - - - F#5 E5 F#5 F#4 - . G4 A4",
      "G4 - . E4 . C4 - . F#4 - - - F#5 . G4 A4",       "G4 - - . D4 - - . G4 - - . D5 - - D4",
      "D5 - - - - - - . C5 - - - - G4 B4 C5",       "D5 - - - - - - - - - - - - - - D4",
      "D5 - G5 - D5 - G5 - C5 - A4 - D5 - G5 .",       "C5 - - - F5 C5 - . F4 - - - - - - .",
      "B4 - - - - - - - F5 E5 F5 B4 - . C5 D5",       "C5 C4 . A4 . F4 - . B4 - - - F5 . C5 D5",
      "C5 - - . G4 - - . C5 - - . G5 - - G4",       "G5 - - - - - - . F#5 - - - - C5 E5 F#5",
      "G5 - - - - - - - - - - - - - - -",       "- - - - - - - - - - - - - - - G4",
      "F5 - - - - . E5 D5 E5 - . D5 . C5 - .",       "D5 - - - - - - - . . . . G5 . . .",
      "F5 - - - - . E5 D5 E5 - . D5 . E5 - .",       "D5 - - - - - - - - - - A4 . B4 - .",
      "C5 - - C5 - E5 - A4 G5 - - - - A5 - .",       "A#5 D5 - D5 - F5 - A#4 A5 - - - - - - A4",
      "A#5 - - - - F4 G#5 F5 F5 - - - - - - -") },
    // horn pad — root + fifth per bar
    { wave: "square", duty: 0.25, vol: 0.06, att: 0.07, notes: bars(
      "C4 - - - - - - - G4 - - - - - - -",       "G4 - - - - - - - D4 - - - - - - -",
      "C4 - - - - - - - G4 - - - - - - -",       "C4 - - - - - - - G4 - - - - - - -",
      "D#4 - - - - - - - A#4 - - - - - - -",       "G4 - - - - - - - D4 - - - - - - -",
      "G4 - - - - - - - D4 - - - - - - -",       "G4 - - - - - - - D4 - - - - - - -",
      "C4 - - - - - - - G4 - - - - - - -",       "C4 - - - - - - - G4 - - - - - - -",
      "C4 - - - - - - - G4 - - - - - - -",       "E4 - - - - - - - B4 - - - - - - -",
      "G4 - - - - - - - D4 - - - - - - -",       "D4 - - - - - - - A4 - - - - - - -",
      "D4 - - - - - - - A4 - - - - - - -",       "F4 - - - - - - - C4 - - - - - - -",
      "F4 - - - - - - - C4 - - - - - - -",       "F4 - - - - - - - C4 - - - - - - -",
      "E4 - - - - - - - B4 - - - - - - -",       "D4 - - - - - - - A4 - - - - - - -",
      "G4 - - - - - - - D4 - - - - - - -",       "G4 - - - - - - - D4 - - - - - - -",
      "D4 - - - - - - - A4 - - - - - - -",       "G4 - - - - - - - D4 - - - - - - -",
      "C4 - - - - - - - G4 - - - - - - -",       "D4 - - - - - - - A4 - - - - - - -",
      "E4 - - - - - - - B4 - - - - - - -",       "D4 - - - - - - - A4 - - - - - - -",
      "G#4 - - - - - - - D#4 - - - - - - -") },
    // strings — root/fifth arpeggio
    { wave: "saw", vol: 0.045, notes: bars(
      "C4 - G4 - C5 - G4 - C4 - G4 - C5 - G4 -",       "G4 - D4 - G5 - D4 - G4 - D4 - G5 - D4 -",
      "C4 - G4 - C5 - G4 - C4 - G4 - C5 - G4 -",       "C4 - G4 - C5 - G4 - C4 - G4 - C5 - G4 -",
      "D#4 - A#4 - D#5 - A#4 - D#4 - A#4 - D#5 - A#4 -",       "G4 - D4 - G5 - D4 - G4 - D4 - G5 - D4 -",
      "G4 - D4 - G5 - D4 - G4 - D4 - G5 - D4 -",       "G4 - D4 - G5 - D4 - G4 - D4 - G5 - D4 -",
      "C4 - G4 - C5 - G4 - C4 - G4 - C5 - G4 -",       "C4 - G4 - C5 - G4 - C4 - G4 - C5 - G4 -",
      "C4 - G4 - C5 - G4 - C4 - G4 - C5 - G4 -",       "E4 - B4 - E5 - B4 - E4 - B4 - E5 - B4 -",
      "G4 - D4 - G5 - D4 - G4 - D4 - G5 - D4 -",       "D4 - A4 - D5 - A4 - D4 - A4 - D5 - A4 -",
      "D4 - A4 - D5 - A4 - D4 - A4 - D5 - A4 -",       "F4 - C4 - F5 - C4 - F4 - C4 - F5 - C4 -",
      "F4 - C4 - F5 - C4 - F4 - C4 - F5 - C4 -",       "F4 - C4 - F5 - C4 - F4 - C4 - F5 - C4 -",
      "E4 - B4 - E5 - B4 - E4 - B4 - E5 - B4 -",       "D4 - A4 - D5 - A4 - D4 - A4 - D5 - A4 -",
      "G4 - D4 - G5 - D4 - G4 - D4 - G5 - D4 -",       "G4 - D4 - G5 - D4 - G4 - D4 - G5 - D4 -",
      "D4 - A4 - D5 - A4 - D4 - A4 - D5 - A4 -",       "G4 - D4 - G5 - D4 - G4 - D4 - G5 - D4 -",
      "C4 - G4 - C5 - G4 - C4 - G4 - C5 - G4 -",       "D4 - A4 - D5 - A4 - D4 - A4 - D5 - A4 -",
      "E4 - B4 - E5 - B4 - E4 - B4 - E5 - B4 -",       "D4 - A4 - D5 - A4 - D4 - A4 - D5 - A4 -",
      "G#4 - D#4 - G#5 - D#4 - G#4 - D#4 - G#5 - D#4 -") },
    // bass — the real low line (tuba/basses/cellos)
    { wave: "triangle", vol: 0.34, notes: bars(
      ". . . . . . . . . . . . . . . .",       ". . . . G2 . . . A2 . . . A#2 . . .",
      "C2 - - - - - - - - - - - - - - -",       "- - - - - - - . . . . . . . . .",
      ". . . . . . . . D#2 - - - - - - .",       "F2 - - - - - - . G2 - - - - - - -",
      "- - - - - - - - - - - - - - - -",       "- - - - - - - - - - - - - - - .",
      ". . . . C2 . . . . . . . . . . .",       ". . . . . . . . C2 F#2 C2 . . . . .",
      ". . . . . . . . . . . . C2 . . .",       ". . . . G2 - . . . . . . E2 - . .",
      ". . . . G2 - . . . . G2 . . . G2 .",       "D2 - - - - - - - - - - - - - - .",
      ". . . . . . . . . . . . . . . .",       ". . . . F2 . . . . . . . . . . .",
      ". . . . . . . . F2 G2 F2 . . . . .",       ". . . . . . . . . . . . F2 . . .",
      ". . . . E2 - . . . . . . G2 - . .",       ". . . . D2 - . . . . D2 . . . D2 .",
      "G2 - - - - - - - - - - - - - - -",       "- - - - - - - - - - - - - - - -",
      "D2 - - - - - - . E2 - - - - - - .",       "G2 - - - - - - G2 G2 - - - - - - .",
      "A#2 - - - - - - . C2 - - - - - - .",       "D2 - - - - - - G2 E2 - - - - - - .",
      "F#2 - - - - - - . E2 - - - - - - .",       "D#2 - - - - - - . D2 - - - - - - .",
      ". . . . . . . . G#2 - - - - - - -") },
    // drums
    { drums: true, vol: 0.24, notes: bars(
      "k . . . . . . . s . . . . . . .",       "k . . . . . . . s . . . . . . .",
      "k . . . . . . . s . . . . . . .",       "k . . . . . . . s . . . . . . .",
      "k . . . . . . . s . . . . . . .",       "k . . . . . . . s . . . . . . .",
      "k . . . . . . . s . . . . . . .",       "k . . . . . . . s . . . . . . .",
      "k . h . s . h . k . h . s . h .",       "k . h . s . h . k . h . s . h .",
      "k . h . s . h . k . h . s . h .",       "k . h . s . h . k . h . s . h .",
      "k . h . s . h . k . h . s . h .",       "k . h . s . h . k . h . s . h .",
      "k . h . s . h . k . h . s . h .",       "k . h . s . h . k . h . s . h .",
      "k . h . s . h . k . h . s . h .",       "k . h . s . h . k . h . s . h .",
      "k . h . s . h . k . h . s . h .",       "k . h . s . h . k . h . s . h .",
      "k . h . s . h . k . s k s k s .",       "k . h . s . h . k . s k s k s .",
      "k . h . s . h . k . s k s k s .",       "k . h . s . h . k . s k s k s .",
      "k . h . s . h . k . s k s k s .",       "k . h . s . h . k . s k s k s .",
      "k . h . s . h . k . s k s k s .",       "k . h . s . h . k . s k s k s .",
      "k k s k s k s k k k s k s k s k") },
  ],
};
