// The passers-by on level 1's far sidewalk: six townsfolk, each stuck in the same Tuesday stroll. All six are pixel art (PED0..PED5
// in npcs-art.mjs, side view facing right; the game mirrors the ones walking left).
export const PED_KINDS = 6;
// The strollers on the sidewalk, one per person: ph spreads them along it, dir is where they walk, v who they are.
// The band they loop in is barely wider than the screen, so a second copy of anyone would show twice at once.
export const PEDS = [{ ph: 0.05, dir: 1, v: 0 }, { ph: 0.21, dir: -1, v: 1 }, { ph: 0.38, dir: 1, v: 2 }, { ph: 0.55, dir: -1, v: 3 }, { ph: 0.71, dir: 1, v: 4 }, { ph: 0.87, dir: -1, v: 5 }];
