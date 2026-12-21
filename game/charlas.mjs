// Lines for the neighbours, the enemies and Rollo, written by ClaudIA in ONE ask while the level loads and he walks: so when
// he gets somewhere, they already have something to say. API KIMDb gives her real facts about the film the level pays homage
// to. The story itself stays scripted; this is only the seasoning, and our own lines stand in when she can't answer.
// Everything she answers is untrusted: cut, cleaned, and dropped when it names the original film's people or things.
import { t } from "./kit/index.mjs";
import { clean } from "./cartelera.mjs";

/** Who speaks, how, and how many lines each one gets. */
export const ROLES = {
  vendor: { n: 3, es: "un panadero que vive el mismo martes para siempre y vende el mismo pan", en: "a baker who lives the same Tuesday forever and sells the same bread" },
  mailman: { n: 2, es: "un cartero que entrega la misma carta todos los martes", en: "a mailman who delivers the same letter every Tuesday" },
  flyer: { n: 2, es: "una chica que reparte volantes para salvar la torre del reloj", en: "a girl handing out flyers to save the clock tower" },
  maton: { n: 4, es: "un matón grande hecho de estática de televisor, burlón y tonto", en: "a big bully made of TV static, mocking and dim" },
  estatica: { n: 3, es: "la Estática, un ruido gris que susurra y quiere borrar las películas", en: "the Static, a grey noise that whispers and wants to erase films" },
  rollo: { n: 4, es: "Rollo, una cinta de cine vieja y dramática que cuenta curiosidades reales de cine", en: "Rollo, an old dramatic film reel who tells real movie trivia" },
};

/** Longer movie facts, only for the poster sign (a bubble must stay short). */
export const FACTS = () => [t({ es: "Las primeras películas no tenían sonido: una orquesta o un pianista tocaban en vivo mientras se proyectaban.", en: "The first films had no sound: an orchestra or a pianist played live while they were shown." }),
  t({ es: "Una película es una tira de fotos que pasa a 24 imágenes por segundo; por eso nuestros ojos la ven moverse.", en: "A film is a strip of pictures shown at 24 a second, which is why our eyes see it move." }),
  t({ es: "Las películas viajaban a los cines en latas de metal, una por cada carrete, y se proyectaban carrete tras carrete.", en: "Films travelled to cinemas in metal cans, one per reel, and were shown reel after reel." })];

/** Our own lines: what each one says when ClaudIA is not there. */
export const OWN = () => ({
  vendor: [t({ es: "¡Pan del martes! Como ayer, que también fue martes.", en: "Tuesday bread! Like yesterday, also a Tuesday." }), t({ es: "Hoy hay oferta: dos martes por el precio de uno.", en: "Today's deal: two Tuesdays for the price of one." })],
  mailman: [t({ es: "Tengo una carta para usted. La misma de siempre.", en: "I have a letter for you. The usual one." })],
  flyer: [t({ es: "¡Salva la torre! Ya nadie sabe de qué, pero sálvala.", en: "Save the tower! Nobody remembers from what, but save it." })],
  maton: [t({ es: "¿Qué miras, pantallita?", en: "What are you looking at, screen face?" }), t({ es: "¡Aquí los martes mando yo!", en: "I run Tuesdays around here!" })],
  estatica: [t({ es: "Shhh… borrando…", en: "Shhh… erasing…" }), t({ es: "Shhh… qué final…", en: "Shhh… what ending…" }), t({ es: "Shhh… nadie te recordará.", en: "Shhh… no one will remember you." }), t({ es: "Shhh… dicen que tienes virus…", en: "Shhh… they say you have a virus…" })],
  rollo: [t({ es: "Dato de cine: las primeras películas eran mudas.", en: "Movie fact: the first films were silent." }), t({ es: "Dato de cine: el cine mudo tenía música en vivo.", en: "Movie fact: silent films had live music." }),
    t({ es: "Dato de cine: una película son 24 imágenes por segundo.", en: "Movie fact: a film is 24 pictures a second." }), t({ es: "Dato de cine: antes se rodaba en rollos de celuloide.", en: "Movie fact: films were once shot on celluloid reels." })],
});

// Names that belong to the original film: a line that says one is dropped, whatever the AI meant.
const FORBIDDEN = /\b(marty|mcfly|doc\b|emmett|brown|delorean|biff|lorraine|george|einstein|flux|hill valley|great scott|condensador|gigawatt)/i;
export const safeLine = (s, max = 70) => { const c = clean(s, max); return c && !FORBIDDEN.test(c) ? c : null; };

/**
 * One ask to ClaudIA (door `ai`) for every role, with facts from API KIMDb about the film the level is inspired by
 * (`homage`: { query, year }). Resolves { role: [lines] }, always complete: our own lines fill whatever is missing.
 */
export async function loadCharlas(plugins, { level, homage, heard = [] }) {
  const own = OWN(), out = Object.fromEntries(Object.keys(ROLES).map((k) => [k, own[k]]));
  const es = (globalThis.kino?.device?.lang || "es").startsWith("es");
  let facts = "";
  try { // API KIMDb: the real film behind the homage, as facts for her trivia
    const hit = (await plugins.call("imdb", "search", homage))?.[0];
    const info = hit?.id ? await plugins.call("imdb", "title", { id: hit.id }) : null;
    const bits = [info?.year && `${info.year}`, info?.genres?.slice?.(0, 3).join(", "), info?.directors?.map?.((d) => d?.name || d).slice(0, 2).join(", "), clean(info?.overview, 300)].filter(Boolean);
    if (bits.length) facts = bits.join(". ");
  } catch { /* she knows enough without them */ }
  try {
    const roles = Object.entries(ROLES).map(([k, r]) => `- "${k}": ${r.n} ${es ? "frases de" : "lines by"} ${es ? r.es : r.en}`).join("\n");
    const r = await plugins.call("claudia", "askJson", {
      system: es
        ? "Escribes diálogos cortos y graciosos para un videojuego familiar de plataformas. Kino es un televisor que entra a películas. Cada frase: máximo 10 palabras, sin emojis ni comillas. NUNCA uses nombres de personajes, lugares, objetos ni frases textuales de películas reales: solo alusiones y datos curiosos generales."
        : "You write short funny lines for a family platform video game. Kino is a TV set who jumps into films. Each line: 10 words at most, no emojis or quotes. NEVER use names of characters, places, objects or quoted lines of real films: only hints and general trivia.",
      prompt: (es ? `Nivel: «${level}», una parodia de una película famosa de viajes en el tiempo de los años 80, ambientada en un pueblo de los años 50 atrapado en un martes eterno, con una torre del reloj y una tormenta.` : `Level: «${level}», a parody of a famous 1980s time-travel film, set in a 1950s town stuck in an endless Tuesday, with a clock tower and a storm.`)
        + (facts ? (es ? `\nDatos reales de la película que se homenajea (úsalos para las curiosidades de Rollo, sin nombres propios): ${facts}` : `\nReal facts about the film it pays homage to (use them for Rollo's trivia, no proper names): ${facts}`) : "")
        + (heard.length ? (es ? `\nEsta persona ya escuchó estas frases en otras partidas: no las repitas ni las parafrasees:\n- ${heard.slice(-30).join("\n- ")}` : `\nThis player already heard these lines in other games: don't repeat or paraphrase them:\n- ${heard.slice(-30).join("\n- ")}`) : "")
        + (es ? `\nEscribe:\n${roles}` : `\nWrite:\n${roles}`),
      schema: `{${Object.keys(ROLES).map((k) => `"${k}": ["string"]`).join(", ")}}`, language: es ? "es" : "en", maxTokens: 1400,
    });
    const o = JSON.parse(r?.json ?? "null") || {};
    for (const k of Object.keys(ROLES)) {
      const lines = (Array.isArray(o[k]) ? o[k] : []).map((l) => safeLine(l)).filter(Boolean).slice(0, ROLES[k].n);
      if (k === "estatica" && lines.length) lines.push(own.estatica.at(-1)); // her wink at those who ask for the code stays in
      if (lines.length) out[k] = lines;
    }
  } catch { /* our own lines stay */ }
  return out;
}

/** The lines this player already heard (kino.storage, this device), at most 60, newest last. */
export async function heardLines(storage) {
  try { const v = JSON.parse((await storage.get("salta.heard")) || "[]"); return Array.isArray(v) ? v.filter((l) => typeof l === "string").slice(-60) : []; } catch { return []; }
}
export async function rememberHeard(storage, lines) {
  const all = [...(await heardLines(storage)), ...lines].filter((l, i, a) => a.indexOf(l) === i).slice(-60);
  try { await storage.set("salta.heard", JSON.stringify(all)); } catch { /* nothing to remember then */ }
}

/** Takes the lines of one role in turn, round and round. */
export function speaker(lines) {
  let i = 0;
  return () => { const l = lines[i % lines.length]; i++; return l; };
}
