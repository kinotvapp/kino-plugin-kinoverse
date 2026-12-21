// The films of the Kinoverse: the level selector's list, where each one stands (saved, ready, downloading, to download, coming
// soon) and the player's own record in each. Film 1 ships inside the game; every later film is a downloadable pack (kino.packs)
// that a game update adds: it shows here as soon as Kino knows the pack, and fills with colour while it downloads.
import { t } from "./kit/index.mjs";
import { betterRank } from "./rating.mjs";

// load(): the level module, a default-export factory level(engine) (game/levels/<id>/level.mjs). Film 1 is bundled; a pack's lives at
// /packs/<id>/level.mjs and is only imported once the pack is ready.
const fromPack = (pack) => () => import(`/packs/${pack}/level.mjs`);
export const LEVELS = [
  { id: "martes", pack: null, load: () => import("./levels/martes/level.mjs"), poster: "posterMartes", power: "iconRewind", frames: 5,
    title: { es: "Regreso al Martes", en: "Back to Tuesday" }, powerName: { es: "Rebobinar", en: "Rewind" },
    blurb: { es: "Un pueblo de los cincuenta atrapado en un martes eterno.", en: "A 1950s town stuck in an endless Tuesday." } },
  { id: "barco", pack: "barco", load: fromPack("barco"), poster: "posterBarco", power: "iconPause", frames: 5,
    title: { es: "El Barco Que Sí Flotaba", en: "The Ship That Did Float" }, powerName: { es: "Pausa", en: "Pause" },
    blurb: { es: "Un crucero que se inclina y un agua que no deja de subir.", en: "A tilting liner and water that keeps rising." },
    teaser: { es: "¿Escuchas eso? Agua… viene de otra película.", en: "Hear that? Water… it's coming from another film." } }, // said in the cartelera once the film before it is finished
  { id: "colmillo", pack: "colmillo", load: fromPack("colmillo"), poster: "posterColmillo", power: "iconForward", frames: 5,
    title: { es: "Parque Colmillo", en: "Fang Park" }, powerName: { es: "Adelantar", en: "Fast-forward" },
    blurb: { es: "Selva, cercas apagadas y algo enorme que te persigue.", en: "Jungle, dead fences and something huge on your heels." } },
  { id: "mansion", pack: "mansion", load: fromPack("mansion"), poster: "posterMansion", power: "iconProjector", frames: 5,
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

/** The pack that downloads by itself: the film right after the last one the player finished, if it is still to download. Others wait for the button. */
export function nextPack(states) {
  let last = -1; states.forEach((l, i) => { if (l.state === "saved") last = i; });
  const next = states[last + 1];
  return next?.pack && next.state === "download" ? next.pack : null;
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
    frames: Math.max(was.frames ?? 0, patch.frames ?? 0), ...(patch.reelsTotal || was.reelsTotal ? { reelsTotal: patch.reelsTotal || was.reelsTotal } : {}), reels: Math.max(was.reels ?? 0, patch.reels ?? 0),
    bestMs: patch.bestMs != null ? Math.min(was.bestMs ?? Infinity, patch.bestMs) : was.bestMs, saved: !!(was.saved || patch.saved) };
  if (patch.bestRank || was.bestRank) all[id].bestRank = betterRank(patch.bestRank ?? "D", was.bestRank ?? "D");
  if (patch.bestScore != null || was.bestScore != null) all[id].bestScore = Math.max(was.bestScore ?? 0, patch.bestScore ?? 0);
  if (all[id].bestMs === undefined) delete all[id].bestMs;
  await storage.set(KEY, JSON.stringify(all));
  return all;
}

/** The two record lines of a film in the selector, as {es, en}: grade/time and tapes/reels (the "/total" of reels only if it was stored). `fmt` formats ms. */
export function recordLines(rec, frames, fmt) {
  const grade = rec?.bestRank ? { es: `Nota: ${rec.bestRank}${rec.bestScore != null ? ` · ${rec.bestScore}/100` : ""}`, en: `Grade: ${rec.bestRank}${rec.bestScore != null ? ` · ${rec.bestScore}/100` : ""}` } : null;
  const tm = rec?.bestMs ? { es: `Mejor tiempo ${fmt(rec.bestMs)}`, en: `Best time ${fmt(rec.bestMs)}` } : null;
  const a = [grade, tm].filter(Boolean);
  const top = a.length ? { es: a.map((x) => x.es).join("  ·  "), en: a.map((x) => x.en).join("  ·  ") } : null;
  const n = `${rec?.reels ?? 0}${rec?.reelsTotal ? `/${rec.reelsTotal}` : ""}`, c = `${rec?.frames ?? 0}/${frames}`;
  return { top, bottom: { es: `Cintas ${c} · Latas ${n}`, en: `Tapes ${c} · Reels ${n}` } };
}

/** The card shown the first time a collectible is picked up (count 1), or null: { title, body, ok } as {es, en} texts, the title with its count. */
export function introCard(d, count) {
  const c = d?.collectible; if (count !== 1 || !c?.intro) return null;
  const n = (x) => ({ es: x.es + ` (${count}/${c.total})`, en: x.en + ` (${count}/${c.total})` });
  return { title: n(c.intro.title), body: c.intro.body, ok: c.intro.ok };
}

/** Checks the shape of what a level module returns (see docs/superpowers/specs/2026-12-20-ficha-de-nivel-design.md); throws on the first problem. */
export function checkLevel(d) {
  const bad = (m) => { throw new Error(`level ${d?.id}: ${m}`); };
  if (!d || typeof d !== "object") bad("not an object");
  if (!/^[a-z0-9-]{1,40}$/.test(d.id ?? "")) bad("id");
  if (typeof d.name !== "string" || !d.name) bad("name");
  if (typeof d.map !== "string" || !/\.(tmj|json)$/.test(d.map)) bad("map must be the URL of a .tmj");
  if (!Array.isArray(d.song?.tracks) || !(d.song.bpm > 0)) bad("song needs bpm and tracks");
  if (typeof d.power !== "string") bad("power");
  if (typeof d.parts !== "function") bad("parts must be a function (building object -> parts)");
  if (!Array.isArray(d.lanes) || !d.kinds || typeof d.kinds !== "object") bad("lanes (array) and kinds (object)");
  if (typeof d.homage?.q !== "string") bad("homage.q");
  if (typeof d.synopsis?.es !== "string" || typeof d.synopsis?.en !== "string") bad("synopsis {es, en}");
  if (!d.cast?.npcs || !d.cast?.movers) bad("cast.npcs and cast.movers");
  if (!d.lines?.chat || !d.lines?.say) bad("lines.chat and lines.say");
  for (const [id, c] of Object.entries(d.lines.chat)) if (typeof c !== "function" && !Array.isArray(c)) bad(`chat ${id}`);
  for (const h of ["enter", "update", "onEvent", "outro", "drawBack", "drawWorld", "drawFront", "drawHud", "ambient", "lights", "camTop"]) if (d[h] !== undefined && typeof d[h] !== "function") bad(`hook ${h} must be a function`);
  return d;
}
