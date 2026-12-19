// The small film posters on the walls of a level: pictures of the film the level pays homage to, fetched live and never
// shipped with the game. First API KIMDb (door `imdb`: IMDb's galleries, with a caption per picture; its image addresses
// take any width, so each picture is downloaded at the size it is shown), else TMDB through the game's own plugin.js.
// Everything that comes back is checked; on any failure the posters show our own drawing.
import { safeLine } from "./charlas.mjs"; // drops any caption that names the original film's people or things

const AMAZON = /^https:\/\/m\.media-amazon\.com\/images\/M\/[\w@.,%-]+\.(jpg|png)$/i;
const TMDB_IMG = /^https:\/\/image\.tmdb\.org\/t\/p\/w\d+\/[\w-]+\.(jpg|png)$/;
const text = (v, max) => (typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, max) : "");
/** An IMDb picture address at `width` pixels wide (its own resizing scheme), or null when it is not one. */
export const sized = (url, width) => (typeof url === "string" && AMAZON.test(url) ? url.replace(/\._V1_.*?(\.\w+)$/i, `._V1_QL75_UX${width}_$1`) : null);

/**
 * { pictures: [{ thumb, big, caption }], tagline, overview } or null. `homage`: { q, year, tmdb } of the film; `thumbW` and
 * `bigW`: the pixel widths of a wall poster and of the reading sign.
 */
export async function loadHomage({ plugins, script }, homage, { thumbW = 96, bigW = 320, lang = "es" } = {}) {
  try { // API KIMDb
    const hit = (await plugins.call("imdb", "search", { q: homage.q, year: homage.year }))?.[0];
    if (typeof hit?.id === "string" && /^tt\d{5,10}$/.test(hit.id)) {
      const r = await plugins.call("imdb", "images", { id: hit.id });
      const pictures = (r?.images || []).map((i) => ({ thumb: sized(i?.url, thumbW), big: sized(i?.url, bigW), caption: safeLine(i?.caption, 200) || "" })).filter((p) => p.thumb).slice(0, 8);
      if (pictures.length) return { pictures, tagline: "", overview: text(hit.overview, 500) };
    }
  } catch { /* TMDB below */ }
  try { // TMDB through plugin.js: posters and stills interleaved, at TMDB's own sizes
    const r = await script.call("homage", { tmdb: homage.tmdb, lang });
    const ok = (u) => TMDB_IMG.test(u), posters = (r?.posters || []).filter(ok), stills = (r?.stills || []).filter(ok), pictures = [];
    for (let i = 0; i < Math.max(posters.length, stills.length); i++) for (const u of [posters[i], stills[i]]) if (u) pictures.push({ thumb: u, big: u.replace(/\/w\d+\//, u.includes("/w185/") ? "/w342/" : "/w780/"), caption: "" });
    return pictures.length ? { pictures, tagline: text(r?.tagline, 160), overview: text(r?.overview, 500) } : null;
  } catch { return null; }
}
