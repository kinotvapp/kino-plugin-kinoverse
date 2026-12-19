// The game's own script. The page has no network; it asks this script, which runs in Kino's plugin runtime
// (web-canvas.md, kino.script). kino.tmdb needs no key in our code and no host in the manifest: Kino brings both.

const IMG = "https://image.tmdb.org/t/p/";

/**
 * Posters and stills of the film a level pays homage to, for the small posters on its walls: { title, tagline, overview,
 * posters: [url], stills: [url] }. Only TMDB image addresses, at most 6 of each.
 */
export async function web_homage(arg) {
  const id = Number(arg && arg.tmdb);
  if (!Number.isInteger(id) || id <= 0) throw new Error("bad tmdb id");
  if (typeof kino.tmdb !== "function") return { title: "", tagline: "", overview: "", posters: [], stills: [] }; // Kino before 0.9.53
  const lang = String((arg && arg.lang) || "es").slice(0, 2) === "en" ? "en-US" : "es-ES";
  const m = await kino.tmdb(`/movie/${id}`, { language: lang, append_to_response: "images", include_image_language: `${lang.slice(0, 2)},en,null` });
  const pick = (list, size) => (Array.isArray(list) ? list : []).map((i) => i && i.file_path).filter((p) => typeof p === "string" && /^\/[\w-]+\.(jpg|png)$/.test(p)).slice(0, 6).map((p) => IMG + size + p);
  return {
    title: typeof m.title === "string" ? m.title.slice(0, 80) : "",
    tagline: typeof m.tagline === "string" ? m.tagline.slice(0, 160) : "",
    overview: typeof m.overview === "string" ? m.overview.slice(0, 500) : "",
    posters: pick(m.images && m.images.posters, "w185"),
    stills: pick(m.images && m.images.backdrops, "w300"),
  };
}

/**
 * What the person likes, for ClaudIA's advice at the box office: { genres: [string], titles: [string] }, from what the active
 * profile watched (Kino's `library`: approved at install; Kino never gives 18+ titles nor other profiles). Only right after
 * the person's own press (ctx.action), as Kino requires; otherwise, or when it is switched off, null.
 */
export async function web_tastes(arg, ctx) {
  if (!ctx || !ctx.action || typeof kino.library !== "object") return null;
  const name = (t) => (typeof t === "string" ? t.replace(/\s+/g, " ").trim().slice(0, 60) : null);
  try {
    if (typeof kino.library.stats === "function") {
      const s = await kino.library.stats({});
      const top = Array.isArray(s && s.top) ? s.top : [], count = {};
      for (const t of top) for (const g of Array.isArray(t.genres) ? t.genres : []) if (typeof g === "string") count[g] = (count[g] || 0) + (t.seconds || 1);
      const genres = Object.keys(count).sort((a, b) => count[b] - count[a]).slice(0, 3).map(name).filter(Boolean);
      const titles = top.map((t) => name(t.title)).filter(Boolean).slice(0, 5);
      if (titles.length) return { genres, titles };
    }
    const seen = await kino.library.watched({ limit: 20 });
    return { genres: [], titles: (Array.isArray(seen) ? seen : []).map((t) => name(t && t.title)).filter(Boolean).slice(0, 5) };
  } catch (e) { return null; } // permission_denied (switched off), rate_limited...
}
