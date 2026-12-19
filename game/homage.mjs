// The small film posters on the walls of a level: pictures of the film the level pays homage to, fetched live by the game's
// own plugin.js (kino.tmdb, through Kino) and never shipped with the game. What reading one says comes from ClaudIA (Rollo's
// trivia, see charlas.mjs). Everything that comes back is checked; on any failure the posters show our own drawing.
const TMDB_IMG = /^https:\/\/image\.tmdb\.org\/t\/p\/w\d+\/[\w-]+\.(jpg|png)$/;
const text = (v, max) => (typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, max) : "");

/** { tagline, overview, pictures: [url] } (posters first, then stills, interleaved), or null. */
export async function loadHomage(script, tmdb, lang = "es") {
  try {
    const r = await script.call("homage", { tmdb, lang });
    const posters = (r?.posters || []).filter((u) => TMDB_IMG.test(u)), stills = (r?.stills || []).filter((u) => TMDB_IMG.test(u));
    const pictures = [];
    for (let i = 0; i < Math.max(posters.length, stills.length); i++) { if (posters[i]) pictures.push(posters[i]); if (stills[i]) pictures.push(stills[i]); }
    return { tagline: text(r?.tagline, 160), overview: text(r?.overview, 500), pictures };
  } catch { return null; }
}
