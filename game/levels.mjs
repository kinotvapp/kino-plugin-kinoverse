// The films of the Kinoverse: the level selector's list, where each one stands (saved, ready, downloading, to download, coming
// soon) and the player's own record in each. Film 1 ships inside the game; every later film is a downloadable pack (kino.packs)
// that a game update adds: it shows here as soon as Kino knows the pack, and fills with colour while it downloads.
import { t } from "./kit/index.mjs";

export const LEVELS = [
  { id: "martes", pack: null, poster: "posterMartes", power: "iconRewind", frames: 5,
    title: { es: "Regreso al Martes", en: "Back to Tuesday" }, powerName: { es: "Rebobinar", en: "Rewind" },
    blurb: { es: "Un pueblo de los cincuenta atrapado en un martes eterno.", en: "A 1950s town stuck in an endless Tuesday." } },
  { id: "barco", pack: "barco", poster: "posterBarco", power: "iconPause", frames: 5,
    title: { es: "El Barco Que Sí Flotaba", en: "The Ship That Did Float" }, powerName: { es: "Pausa", en: "Pause" },
    blurb: { es: "Un crucero que se inclina y un agua que no deja de subir.", en: "A tilting liner and water that keeps rising." } },
  { id: "colmillo", pack: "colmillo", poster: "posterColmillo", power: "iconForward", frames: 5,
    title: { es: "Parque Colmillo", en: "Fang Park" }, powerName: { es: "Adelantar", en: "Fast-forward" },
    blurb: { es: "Selva, cercas apagadas y algo enorme que te persigue.", en: "Jungle, dead fences and something huge on your heels." } },
  { id: "mansion", pack: "mansion", poster: "posterMansion", power: "iconProjector", frames: 5,
    title: { es: "La Mansión de las Trece Puertas", en: "The Mansion of Thirteen Doors" }, powerName: { es: "Proyector", en: "Projector" },
    blurb: { es: "Pasillos a oscuras donde solo se ve lo que tu pantalla ilumina.", en: "Dark halls where you only see what your screen lights up." } },
];

/** One film's text in the device's language. */
export const say = (o) => t(o);

/**
 * Where each film stands. packs: kino.packs.list() (or [] on a Kino without packs); progress: the player's records.
 * state: "saved" (played to the end), "ready", "downloading" (with progress 0..1), "download" (with bytes), "soon" (no pack yet).
 */
export function levelStates(levels, packs, progress) {
  return levels.map((l) => {
    const rec = progress?.[l.id] ?? null, pk = l.pack ? packs.find((p) => p.id === l.pack) : null;
    let state = "ready", pct = 1, bytes = null;
    if (l.pack && !pk) state = "soon";
    else if (pk && (pk.state === "queued" || pk.state === "downloading")) { state = "downloading"; pct = Math.max(0, Math.min(1, Number(pk.progress) || 0)); }
    else if (pk && pk.state !== "ready") { state = "download"; pct = 0; bytes = Number(pk.bytes) || null; }
    if (state === "ready" && rec?.saved) state = "saved";
    return { ...l, state, progress: pct, bytes, record: rec };
  });
}

const KEY = "salta.films";
/** The player's records, this device: { [id]: { saved, introSeen, frames, reels, bestMs } }. */
export async function loadProgress(storage) {
  try { const v = JSON.parse((await storage.get(KEY)) || "{}"); return v && typeof v === "object" ? v : {}; } catch { return {}; }
}
/** Merges what happened in a film: the best of each number stays. */
export async function saveProgress(storage, id, patch) {
  const all = await loadProgress(storage), was = all[id] || {};
  all[id] = { ...was, ...patch,
    frames: Math.max(was.frames ?? 0, patch.frames ?? 0), reels: Math.max(was.reels ?? 0, patch.reels ?? 0),
    bestMs: patch.bestMs != null ? Math.min(was.bestMs ?? Infinity, patch.bestMs) : was.bestMs, saved: !!(was.saved || patch.saved) };
  if (all[id].bestMs === undefined) delete all[id].bestMs;
  await storage.set(KEY, JSON.stringify(all));
  return all;
}
