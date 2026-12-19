// Today's listings for the cinema: ClaudIA (door `ai`) finds the films on now, API KIMDb (door `imdb`) adds IMDb's rating,
// director and trailer, and ClaudIA comments on each poster as the box-office clerk. Both are other plugins, reached only
// through kino.plugins (the page has no network). Everything they answer is untrusted: it is checked, cut and, when missing,
// replaced by our own lines. Nothing here throws to the caller.
import { t } from "./kit/index.mjs";

const lang = () => (globalThis.kino?.device?.lang || "es").slice(0, 2);
/** One line of plain text, at most `max` characters, or null. */
export function clean(text, max = 150) {
  if (typeof text !== "string") return null;
  const s = text.replace(/[*_`#>\[\]]/g, "").replace(/\s+/g, " ").trim();
  if (!s) return null;
  return s.length <= max ? s : s.slice(0, s.lastIndexOf(" ", max - 1) > max * 0.6 ? s.lastIndexOf(" ", max - 1) : max - 1) + "…";
}
const num = (v, lo, hi) => (typeof v === "number" && Number.isFinite(v) && v >= lo && v <= hi ? v : null);
const tmdbImage = (u) => (typeof u === "string" && /^https:\/\/image\.tmdb\.org\/t\/p\/[a-z0-9]+\/[\w-]+\.(jpg|png|webp)$/i.test(u) ? u : null);

/** Shown when the plugins are missing or say nothing: invented films, never real ones. */
export const FALLBACK = () => [
  { title: t({ es: "El Gato Que Sabía Demasiado", en: "The Cat Who Knew Too Much" }), year: 2026, rating: 7.8, fake: true },
  { title: t({ es: "Noche de Palomitas", en: "Popcorn Night" }), year: 2026, rating: 6.9, fake: true },
  { title: t({ es: "Galaxia Lejana, Vecina", en: "Far Galaxy, Next Door" }), year: 2026, rating: 8.1, fake: true },
];
export const FALLBACK_LINES = () => [
  t({ es: "Esa la vi tres veces. La tercera, despierta.", en: "I've seen that one three times. The third time, awake." }),
  t({ es: "Lleva pañuelos. O palomitas. O las dos.", en: "Bring tissues. Or popcorn. Or both." }),
  t({ es: "Buena elección. El final no te lo cuento.", en: "Good choice. I won't spoil the ending." }),
  t({ es: "Dicen que la segunda mitad es mejor. Yo digo que todo.", en: "They say the second half is better. I say all of it." }),
];

/** What the person likes, as one short line for a prompt (only plain words, cut), or "". */
const taste = (t) => [...(t?.genres || []), ...(t?.titles || [])].map((x) => clean(x, 40)).filter(Boolean).slice(0, 6).join(", ");

/** The films on now: [{ title, year?, rating?, imdbRating?, director?, overview?, poster?, tmdb?, imdb?, trailer? }], 3 to `count`. */
export async function loadCartelera(plugins, count = 6) {
  let items = [];
  try {
    const r = await plugins.call("claudia", "discover", { query: lang() === "es" ? "películas en cartelera en cines esta semana" : "movies now playing in theaters this week", count });
    for (const x of Array.isArray(r?.items) ? r.items : []) {
      const title = clean(x?.title, 60), tmdb = Number.isInteger(x?.tmdb) && x.tmdb > 0 ? x.tmdb : null;
      if (!title || !tmdb || (x.kind && x.kind !== "movie") || items.some((i) => i.tmdb === tmdb)) continue;
      items.push({ title, tmdb, year: num(x.year, 1890, 2100), rating: num(x.rating, 0, 10), overview: clean(x.overview, 420), poster: tmdbImage(x.poster) });
      if (items.length === count) break;
    }
  } catch { items = []; }
  if (items.length < 3) return FALLBACK();
  // API KIMDb, at most 4 calls at once (the page's limit for door calls).
  await Promise.all([0, 1, 2, 3].map(async (k) => {
    for (let i = k; i < items.length; i += 4) {
      const it = items[i];
      try {
        const ref = await plugins.call("imdb", "fromTmdb", { tmdb: it.tmdb, kind: "movie" });
        const id = typeof ref?.id === "string" && /^tt\d{5,10}$/.test(ref.id) ? ref.id : null;
        if (!id) continue;
        it.imdb = id;
        const [info, tr] = await Promise.all([plugins.call("imdb", "title", { id }).catch(() => null), plugins.call("imdb", "trailer", { id }).catch(() => null)]);
        it.imdbRating = num(info?.rating, 0, 10);
        it.director = Array.isArray(info?.directors) ? clean(info.directors.map((d) => (typeof d === "string" ? d : d?.name)).filter(Boolean).slice(0, 2).join(", "), 40) : null;
        it.runtime = num(info?.runtimeMinutes, 1, 600);
        it.genres = Array.isArray(info?.genres) ? clean(info.genres.filter((g) => typeof g === "string").slice(0, 3).join(", "), 50) : null;
        const theirs = clean(info?.overview, 420);
        if (theirs && theirs.length > (it.overview?.length ?? 0)) it.overview = theirs; // the fuller synopsis wins
        it.trailer = tr && typeof tr.videoId === "string" ? clean(tr.name, 60) || t({ es: "Tráiler oficial", en: "Official trailer" }) : null;
      } catch { /* the poster stays without IMDb's extras */ }
    }
  }));
  return items;
}

/** ClaudIA's comments on all the posters, as the clerk, in ONE ask: a short line per film; ours where she gives none. */
export async function comments(plugins, films) {
  const own = films.map((_, i) => FALLBACK_LINES()[i % FALLBACK_LINES().length]);
  if (!films.length || films[0].fake) return own;
  try {
    const es = lang() === "es";
    const r = await plugins.call("claudia", "askJson", {
      system: es
        ? "Eres ClaudIA, la taquillera de un cine en un videojuego familiar. Cada comentario es UNA frase corta (máximo 16 palabras), divertida y amable, sin spoilers, sin comillas ni emojis."
        : "You are ClaudIA, the box-office clerk of a cinema in a family video game. Each comment is ONE short sentence (16 words at most), funny and kind, no spoilers, no quotes or emojis.",
      prompt: (es ? "Comenta cada película para un cliente que mira su afiche, en el mismo orden:\n" : "Comment on each film for a customer looking at its poster, in the same order:\n") + films.map((f, i) => `${i + 1}. ${f.title}${f.year ? ` (${f.year})` : ""}`).join("\n"),
      schema: '{"lines": ["string"]}', language: lang(),
    });
    const lines = JSON.parse(r?.json ?? "null")?.lines;
    return own.map((line, i) => clean(Array.isArray(lines) ? lines[i] : null, 140) || line);
  } catch { return own; }
}

/**
 * ClaudIA picks one of today's films for him. { index, line }; index is null when she named none of them. `tastes`
 * ({ genres, titles } from what the person watched in Kino, or null) lets her pick for this person.
 */
export async function recommend(plugins, films, tastes = null) {
  const own = { index: null, line: t({ es: "Todas son buenas. Pero la mejor es la que veas con palomitas.", en: "They're all good. But the best one is the one with popcorn." }) };
  if (!films.length || films[0].fake) return own;
  try {
    const es = lang() === "es";
    const list = films.map((f, i) => `${i + 1}. ${f.title}`).join("\n");
    const r = await plugins.call("claudia", "askJson", {
      system: es ? "Eres ClaudIA, la taquillera de un cine en un videojuego familiar." : "You are ClaudIA, the box-office clerk of a cinema in a family video game.",
      prompt: (es ? "Recomienda UNA de estas películas a Kino, un televisor curioso. Di por qué en una frase corta y divertida, sin spoilers.\n" : "Recommend ONE of these films to Kino, a curious TV set. Say why in one short funny sentence, no spoilers.\n") + list
        + (taste(tastes) ? (es ? `\nA quien juega le gusta: ${taste(tastes)}. Tenlo en cuenta y menciónalo con gracia.` : `\nThe player likes: ${taste(tastes)}. Keep it in mind and mention it playfully.`) : ""),
      schema: '{"number": "number", "line": "string"}', language: lang(),
    });
    const o = JSON.parse(r?.json ?? "null");
    const index = Number.isInteger(o?.number) && o.number >= 1 && o.number <= films.length ? o.number - 1 : null;
    const line = clean(o?.line, 160);
    return line ? { index, line } : own;
  } catch { return own; }
}
