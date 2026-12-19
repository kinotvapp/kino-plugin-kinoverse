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
