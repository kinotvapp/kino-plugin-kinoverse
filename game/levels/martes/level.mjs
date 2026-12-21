// Level 1, «Regreso al Martes»: everything that belongs to this film and not to the game. The `play` scene (game/main.js) is generic
// and runs whatever level it is given (see docs/superpowers/specs/2026-12-20-ficha-de-nivel-design.md): the map, the song, the town
// and its art, the script, the storm, the clock tower, El Matón and La Estática are all here. `engine` is what the level may use of
// the game, so that a level inside a downloaded pack needs no path into the base game. The scene's state (ctx) is `S`.
import { MARTES, MARTES_LANES, paintStorm } from "./martes-art.mjs";
import { buildingOf, partsOf } from "./martes-parts.mjs";
import { song } from "./song.mjs";

export default function level(engine) {
  const { t, ctx, canvas, view, snap, thing, blit, preload, paint, drawText, INK, rng, createStreet, drawNpc, drawPeds, NPC, estaticaPose, matonFrame, matonPose, MATON_CELL, sound, AHEAD, H } = engine;
  const ROLLO = "Rollo", KINO = "Kino", MATON = t({ es: "El Matón", en: "The Bully" }), STATIC = t({ es: "La Estática", en: "The Static" }), VENDOR = t({ es: "Vendedor", en: "Baker" });
  const town = createStreet(1955, MARTES_LANES, MARTES);
  const WIND = 70, matonSeen = { boss: null, state: "", at: 0 };
  // State of this level only (the scene's own lives in S): reset in enter().
  let buildings, tower, TOWER_X, CLOCK, VENTS, boltX = 0, nextBolt, finale, hands, color, healX, healTarget, weather, storm = null, healCan = null, buzz = false;

  const lines = {
    chat: {
      intro: [[ROLLO, "Bienvenido a «Regreso al Martes». El héroe iba a volver a su época, pero la Estática borró el final.", "Welcome to «Back to Tuesday». The hero was about to go back to his time, but the Static erased the ending."],
        [KINO, "¿Y sin final qué pasa?", "And with no ending, what happens?"], [ROLLO, "Que el martes no se acaba nunca. Imagínate: ni viernes.", "Tuesday never ends. Imagine: no Friday, ever."],
        [ROLLO, "Aquí se sube por los techos: toldos, balcones, escaleras. Busca las 5 cintas.", "Here you climb the rooftops: awnings, balconies, stairs. Find the 5 tapes."]],
      frame1: [[ROLLO, "Eso. Mira, volvió el color. Cada cinta le devuelve color al pueblo.", "That's it. Look, the colour is back. Each tape gives the town its colour back."]],
      frame3: [[KINO, "Esto empieza a ser un maratón.", "This is turning into a marathon."]],
      frame4: [[ROLLO, "Solo falta una. ¡Sigue la flecha del borde!", "Only one left. Follow the arrow at the edge!"]],
      gateOpen: [[ROLLO, "Los cinco. La Estática ya no puede tapar el camino.", "All five. The Static can't block the way any more."],
        [ROLLO, "La torre del reloj está al final de la calle.", "The clock tower is at the end of the street."]],
      gate: [[STATIC, "Los finales se olvidan. Déjalo todo en gris.", "Endings are forgotten. Leave it all grey."]],
      skate: [[KINO, "¡Una patineta! Agárrate fuerte, Rollo.", "A skateboard! Hold on tight, Rollo."],
        [ROLLO, "Kino… ¿escuchas ese zumbido? Viene de atrás.", "Kino… do you hear that buzzing? It's coming from behind.", () => { buzz = true; }],
        [ROLLO, "Es la Estática. ¡Rueda y no pares!", "It's the Static. Roll and don't stop!"]],
      bossDown: [[MATON, "¡No… mi martes! ¡Shhh… se me va la señal!", "No… my Tuesday! Shhh… I'm losing signal!"],
        [KINO, "Uno menos. ¿Hay intermedio?", "One down. Is there an intermission?"],
        [ROLLO, "¡Se deshizo en puntitos! Vamos, Kino: la plaza está cerca.", "He fell apart into dots! Let's go, Kino: the square is close."]],
      climb: [[ROLLO, "¡Plano cenital, Kino! La Estática sube desde abajo: no mires atrás.", "Overhead shot, Kino! The Static is rising from below: don't look back."],
        [ROLLO, "Si nos alcanza, volvemos al pie de la torre.", "If it catches us, we go back to the foot of the tower."]],
      gateShut: (S) => {
        const got = S.sim.frames, total = S.sim.framesTotal, need = total - got;
        return [[ROLLO, `Esta pared solo se abre con las ${total} cintas. Tienes ${got}: ${need === 1 ? "te falta 1" : `te faltan ${need}`}.`, `This wall only opens with all ${total} tapes. You have ${got}: ${need} to go.`],
          [ROLLO, "Brillan en dorado. Sigue la flecha del borde de la pantalla: te lleva al más cercano.", "They shine gold. Follow the arrow at the edge of the screen: it leads to the nearest one."]];
      },
      tower: [[ROLLO, "¡El rayo necesita un pararrayos! Algo alto, de metal, con puntas.", "The lightning needs a lightning rod! Something tall, metal, with spikes."], [KINO, "¿Algo alto, de metal, con puntas? Mis antenas… ¡Ay, no!", "Something tall, metal, with spikes? My antennas… Oh, no!"],
        [ROLLO, "Trepa la torre: techos, franjas de piedra, el alero. ¡Hasta la punta!", "Climb the tower: the roofs, the stone bands, the eaves. All the way to the top!"]],
      end: [[VENDOR, "¿Miércoles? ¡MIÉRCOLES! ¡No preparé nada para el miércoles!", "Wednesday? WEDNESDAY! I didn't bake anything for Wednesday!"],
        [ROLLO, "Una película salvada. Quedan muchas.", "One film saved. Many to go."]],
      power: [[ROLLO, "Kino, el rayo recargó tu control. Ahora rebobinar es tuyo para siempre.", "Kino, the bolt recharged your remote. Now rewinding is yours for good."],
        [ROLLO, "Rebobinar: retrocedes 3 segundos. Si caes o te golpean, rebobina solo mientras tengas carga.", "Rewind: you go back 3 seconds. If you fall or get hit, it rewinds by itself while you have charge."],
        [ROLLO, "Cada 10 latas, una carga más. Ojo: no funciona después de la patineta.", "Every 10 reels, one more charge. Careful: it doesn't work after the skateboard."],
        [KINO, "Electrizante.", "Electrifying."]],
      meet: [[STATIC, "Subiste hasta aquí… por un final que nadie recuerda.", "You climbed all this way… for an ending no one remembers."],
        [KINO, "Yo sí lo recuerdo. Y lo voy a encender.", "I remember it. And I'm going to light it up."],
        [STATIC, "Cuando caiga el rayo, me lo trago también. Shhh.", "When the lightning falls, I'll swallow it too. Shhh."],
        [ROLLO, "No la escuches, Kino. El pararrayos. ¡Dale!", "Don't listen, Kino. The lightning rod. Go!"]],
    },
    // What is said in passing (does not stop the game). A function gets what the event brings.
    say: {
      checkpoint: { es: "¡Corte! Si te pasa algo, volvemos aquí.", en: "Cut! If anything happens, we come back here." },
      skateAgain: { es: "¡Otra vez a la patineta! ¡Rápido!", en: "Back on the board! Quick!" },
      climbAgain: { es: "Otra vez. ¡Arriba, arriba!", en: "Again. Up, up!" },
      climbFail: { es: "Nos alcanzó. De vuelta abajo…", en: "It caught us. Back down…" },
      tradeHint: { es: "Aquí no rebobino. Cambia una carga por una vida: botón +1.", en: "No rewinding here. Trade a charge for a life: the +1 button." },
      lastLife: { es: "¡Última vida! Canjea una carga por una vida: botón +1.", en: "Last life! Trade a charge for a life: the +1 button." },
      chaseStart: { es: "¡La Estática nos persigue! Corre y no pares.", en: "The Static is after us! Run and don't stop." },
      chaseSurge: { es: "¡Se acelera! Corre.", en: "It's speeding up! Run." },
      stumble: { es: "Cuidado, Kino. Si tropiezas, la Estática te alcanza.", en: "Careful, Kino. Trip and the Static catches you." },
      chaseEnd: { es: "La dejamos atrás. Uf.", en: "We left her behind. Phew." },
      saved: { es: "¡Uf! Rebobinado justo a tiempo.", en: "Phew! Rewound just in time." },
      fell: { es: "Cuidado con las caídas: una pantalla no rebota.", en: "Mind the falls: a screen doesn't bounce." },
      reels: { es: "Esas latas de película te dan cargas para rebobinar.", en: "Those film reels give you rewind charges." },
      charge: (e) => ({ es: `Una carga más para rebobinar (${e.charges}).`, en: `One more rewind charge (${e.charges}).` }),
      gateNag: { es: "¡La flecha, Kino!", en: "The arrow, Kino!" },
      bossAgain: { es: "¿Otra vez tú? Ven, ven.", en: "You again? Come on, then." },
      bossStun: { es: "¡Está mareado! ¡Sáltale en la cabeza!", en: "He's dizzy! Jump on his head!" },
      bossHit2: { es: "¡Eso no me dolió!", en: "That didn't hurt!" },
      bossHit1: { es: "¡Ahora sí me enojaste!", en: "Now you've made me mad!" },
      finalStun: { es: "¡Mareada! ¡Salta encima!", en: "She's dizzy! Jump on her!" },
      finalHit: { es: "Bzzt… ¡Eso zumbó!", en: "Bzzt… that stung!" },
      finalDown: { es: "Silencio… por fin… silencio…", en: "Silence… at last… silence…" },
      newsboy: { es: "¡Extra, extra! ¡Piden el código de Kino!", en: "Extra, extra! They want Kino's code!" }, // an easter egg: the newsboy shouts, Kino and Rollo answer
      newsKino: { es: "Kino es mío. Los plugins sí son libres.", en: "Kino is mine. The plugins are free." },
      newsRollo: { es: "Y no, no tiene virus. Solo estática.", en: "And no, it has no virus. Just static." },
    },
  };
  const say = lines.say;

  // The Matón: a short talk before the fight, where the player picks Kino's answer; on a retry, just a taunt.
  const bossTalk = (S) => {
    const { sim, said, box } = S;
    if (said.has("boss")) { S.pass(S.voices.maton?.() || t(say.bossAgain), sim.boss.x + sim.boss.w / 2, sim.boss.y - 20, 2500); sim.bossStart(); return; }
    said.add("boss");
    S.queue(async () => {
      await box.say(MATON, t({ es: "¿Y tú qué eres? ¿Un televisor con patas? Este estacionamiento es mío.", en: "And what are you? A TV with legs? This parking lot is mine." }));
      const i = await box.choose(KINO, "…", [t({ es: "Vengo por el martes.", en: "I came for Tuesday." }), t({ es: "Solo voy de paso…", en: "Just passing through…" }), t({ es: "¿Y tú qué eres, una nube de mal genio?", en: "And what are you, a grumpy cloud?" })]);
      const reply = [["¿El martes? El martes se queda gris. Como todo.", "Tuesday? Tuesday stays grey. Like everything."],
        ["Nadie pasa. Aquí todo se repite… y tú también, pero en el suelo.", "Nobody passes. Here everything repeats… and so do you, but on the floor."],
        ["¡¿Nube?! ¡Te voy a dejar sin señal!", "Cloud?! I'm going to knock your signal out!"]][i] ?? ["…", "…"];
      await box.say(MATON, t({ es: reply[0], en: reply[1] }));
      await box.say(ROLLO, t({ es: "Cuando embiste no sabe frenar. Salta por encima y deja que choque contra la pared.", en: "When he charges he can't stop. Jump over him and let him hit the wall." }));
      await box.say(ROLLO, t({ es: "Cuando quede sentado y mareado, ¡sáltale en la cabeza! Tres veces.", en: "When he's sitting there dizzy, jump on his head! Three times." }));
      sim.bossStart();
    });
  };
  async function meetTalk(S) { // she faces him on the rooftop; the fight starts only once the talk is over (the sim is frozen meanwhile)
    for (const [who, es, en] of lines.chat.meet) await S.box.say(who, t({ es, en }));
    S.box.close();
    S.sim.finalGo();
  }

  const drawStorm = () => {
    if (storm?.width !== canvas.width || storm.height !== canvas.height) storm = paint(canvas.width, canvas.height, (c) => paintStorm(c, canvas.width, canvas.height, view.art, rng(1955)));
    ctx.drawImage(storm, 0, 0, storm.width / view.art, storm.height / view.art);
  };

  return {
    collectible: { name: { es: "cinta", en: "tape" }, plural: { es: "cintas", en: "tapes" }, total: 5, // the five `frame` objects of the map, drawn as VHS tapes; the first pickup opens a card
      intro: { title: { es: "¡Encontraste una cinta!", en: "You found a tape!" }, body: { es: "Junta las 5 cintas para abrir el camino a la torre del reloj.", en: "Collect all 5 tapes to open the way to the clock tower." }, ok: { es: "¡Vamos!", en: "Let's go!" } } },
    id: "martes", name: "Regreso al Martes", map: new URL("level1.tmj", import.meta.url).href, song, power: "rewind", parMs: 360000, // par for the rank: 6 min (about 282 s on foot)
    seed: 1955, lanes: MARTES_LANES, kinds: MARTES, parts: partsOf,
    homage: { q: "Back to the Future", year: 1985, tmdb: 105 }, // what the level winks at: only to fetch its pictures and facts
    // Our own blurb for the parody, by archetype only (no name, line or image of the original): what the reading signs tell about the film.
    synopsis: {
      es: "Un pueblo de los cincuenta quedó atrapado en un martes que no termina: el reloj de la torre se detuvo y el tiempo con él. Dicen que un aprendiz curioso y un viejo relojero intentan darle cuerda para que al fin llegue el miércoles. Pero la Estática se alimenta del final olvidado, y cada rayo de la tormenta es su última oportunidad.",
      en: "A 1950s town got stuck in a Tuesday that never ends: the clock-tower froze, and time with it. They say a curious apprentice and an old clockmaker are trying to wind it back so Wednesday can finally come. But the Static feeds on the forgotten ending, and every bolt of the storm is their last chance.",
    },
    cast: { npcs: { vendor: "VENDOR", mailman: "MAILMAN", flyer: "FLYER" }, // map NPC line -> the art prefix of npcs-art.mjs
      movers: { lift: ["basket", 0, 438], swing: ["hangsign", 0, 0], slide: ["rollawning", 0, 0], sag: ["clothesline", 0, 0], crumble: ["flowerbox", 0, 16], truck: ["truck50", 50, 36] } }, // sim mover type -> [thing, dx, dy]
    lines,
    camTop: () => tower.y - 100, // the camera may look up this high: the top of the clock tower

    enter(S) {
      const { map, sim } = S;
      buildings = map.objects.filter((o) => o.type === "building").map((o) => ({ kind: o.properties.kind, ...buildingOf(o), x: o.x, y: o.y }));
      tower = buildings.find((b) => b.kind === "clocktower"); TOWER_X = tower.x; CLOCK = { x: tower.x + 300, y: tower.y + 370 }; // its clock face (LEVEL_ART.clocktower)
      VENTS = Array.from({ length: Math.floor(map.width / 2900) }, (_, i) => 1700 + i * 2900); // steam from the drains, all along the street
      nextBolt = 4000; finale = null; hands = 0; color = 0; healX = healTarget = sim.player.x - view.viewW; // the whole town starts grey, ahead and behind
      weather = { rain: 0.5 + Math.random() * 0.8, wind: (Math.random() - 0.3) * 160 }; // every game its own storm
    },

    update(S, dt) {
      const { sim } = S, p = sim.player;
      // The Static's hiss: from Rollo's "buzzing" line, louder as its wall closes in during the chase; the music steps back meanwhile.
      const ch = sim.chase, near = ch?.active ? Math.max(0, Math.min(1, 1 - (p.x - (ch.x + ch.w)) / 1400)) : 0;
      if (ch?.active || ch?.done || sim.state !== "play") buzz = false;
      S.hiss = ch?.active ? 0.06 + 0.22 * near : buzz ? 0.28 : 0;
      S.duck = buzz && !ch?.active ? 0.3 : ch?.active ? 0.75 : 1;
      if (!sim.rewind.allowed && sim.rewind.charges > 0 && sim.state === "play" && S.rollo && !S.said.has("tradeHint")) { S.said.add("tradeHint"); S.pass(t(say.tradeHint), S.rollo.x + 45, S.rollo.y, 6000); } // Rollo explains the trade once, the first time he crosses the line with a charge
      if (!sim.rewind.allowed && sim.rewind.charges > 0 && sim.lives === 1 && sim.state === "play" && S.rollo && !S.said.has("lastLife")) { S.said.add("lastLife"); S.pass(t(say.lastLife), S.rollo.x + 45, S.rollo.y, 5000); S.pulse = 2000; } // last life with a charge to trade: say it once and pulse the +1 button
      const want = sim.framesTotal ? sim.frames / sim.framesTotal : 1;
      color += (want - color) * Math.min(1, dt / 400);
      healX += (healTarget - healX) * Math.min(1, dt / 600); // the colour sweeps up to the newest frame
      if (Math.random() < dt / 260) for (const v of VENTS) if (Math.abs(v - sim.cam.x - view.viewW / 2) < view.viewW) S.fog.puff(v + (Math.random() - 0.5) * 30, 676, { vy: -50, size: 12, grow: 26, life: 2200, color: "#c8c6d8" });
      for (const b of buildings) if (b.chimney && Math.random() < dt / 700 && Math.abs(b.x - sim.cam.x - view.viewW / 2) < view.viewW) S.fog.puff(b.x + b.w - 100, b.y + 30, { vy: -45, size: 14, grow: 30, life: 2600, color: "#8f8a9c" });
      if (finale && finale.t > 700 && Math.random() < dt / 90) S.fog.puff(p.x + p.w / 2 + (Math.random() - 0.5) * 40, p.y - 40, { vy: -90, size: 10, grow: 34, life: 1500, color: "#6d6878" });
      S.wind = WIND + weather.wind;
      if ((nextBolt -= dt) <= 0) { S.flash = 160; boltX = sim.cam.x + 200 + Math.random() * (view.viewW - 400); nextBolt = 7000 - sim.frames * 900 + Math.random() * 4000; }
      if (finale) {
        finale.t += dt; color = 1; healTarget = S.map.width + 8000; // the ending heals the whole town, tower and all
        if (finale.t > 400 && finale.t < 1400) S.flash = Math.max(S.flash, finale.t < 700 ? 200 : 0);
        hands = Math.min(1, Math.max(0, (finale.t - 1600) / 1800));
        if (finale.t > 3600 && finale.done) { finale.done(); finale.done = null; }
      }
    },

    onEvent(S, e) {
      const { sim, fx } = S;
      if (e.type === "frame") { healTarget = Math.max(healTarget, e.x + 700); if (e.count === 1) S.tell("frame1"); if (e.count === 3) S.tell("frame3"); if (e.count === 4) S.tell("frame4"); }
      else if (e.type === "coin" && !S.said.has("reels")) { S.said.add("reels"); S.say("reels", 4000); } // Rollo presents the reels the first time one is picked // each frame heals the town up to where it was found
      else if (e.type === "bossArena") bossTalk(S);
      else if (e.type === "bossStun") { sound.play("break"); S.flash = 120; S.pass(t(say.bossStun), S.rollo.x + 45, S.rollo.y, 1800); fx.burst(e.x, e.y, { count: 18, speed: [150, 450], life: [300, 700], size: [8, 14], colors: ["#b9b4c4", "#ffffff"], gravity: 400 }); }
      else if (e.type === "bossHit") { sound.play("stomp"); const b = sim.boss; S.pass(e.hp === 2 ? t(say.bossHit2) : e.hp === 1 ? t(say.bossHit1) : "", b.x + b.w / 2, b.y - 20, 2500); }
      else if (e.type === "bossDefeated") { sound.play("win"); fx.burst(sim.boss.x + sim.boss.w / 2, sim.boss.y + 80, { count: 40, speed: [150, 600], life: [500, 1200], size: [10, 20], colors: ["#b9b4c4", "#6d6878", "#ffffff", "#4f8a94"], gravity: 200 }); S.tell("bossDown"); }
      else if (e.type === "finalArena") meetTalk(S); // she faces him on the rooftop; after the talk her attacks begin (sim.finalGo)
      else if (e.type === "finalWave") sound.play("bump");
      else if (e.type === "finalStun") { sound.play("break"); S.flash = 100; S.pass(t(say.finalStun), S.rollo.x + 45, S.rollo.y, 1600); }
      else if (e.type === "finalHit") { sound.play("stomp"); if (e.hp > 0) S.pass(t(say.finalHit), e.x, e.y - 20, 1800); S.flash = 160; fx.burst(e.x, e.y, { count: 24, speed: [150, 500], life: [400, 900], size: [8, 16], colors: ["#bfefff", "#8fe6ff", "#ffffff"], gravity: 200 }); }
      else if (e.type === "finalDefeated") { sound.play("win"); S.pass(t(say.finalDown), e.x, e.y - 20, 2500); S.flash = 260; fx.burst(e.x, e.y, { count: 46, speed: [180, 680], life: [500, 1300], size: [10, 22], colors: ["#bfefff", "#6d6878", "#ffffff", "#4f8a94"], gravity: 150 }); S.finish(); }
    },

    /** She is down: the bolt hits his antennas, the Static goes and the clock moves on to Wednesday. Resolves when it is over. */
    outro(S) {
      finale = { t: 0 }; S.hold = finale;
      return new Promise((done) => { finale.done = done; });
    },

    /** The storm sky, the far town and the street's lamps and cars (scenery), the night haze, the colour the Static ate, the town he climbs, its townsfolk and its clock. */
    drawBack(S) {
      const { sim, clock, cx, cy, W, vis } = S;
      drawStorm();
      MARTES_LANES.forEach((lane, i) => {
        if (lane.name === "buildings") return;
        const x0 = cx * lane.factor, lift = (lane.factor === 1 ? 54 : 0) - cy * (lane.factor === 1 ? 1 : 0.35);
        for (const o of town.visible(i, x0 - AHEAD, x0 + W + AHEAD)) {
          if (lane.factor === 1 && o.x + o.w > TOWER_X - 80) continue;
          if (o.x < x0 + W && o.x + o.w > x0) blit(o, o.x - x0, o.y + lift); else preload(o);
        }
        if (i === 0 && S.flash > 0) { ctx.globalAlpha = 0.9; blit(thing.bolt, boltX - 60, -40); ctx.globalAlpha = 1; }
      });
      // A night haze over the far town, grey until the frames come back.
      ctx.fillStyle = "rgba(16,14,40,0.42)"; ctx.fillRect(0, 0, W + 4, H);
      // The colour the Static ate comes back by zone: a grey copy shown only right of the healing frontier, with a soft edge.
      const scale = canvas.width / W, hx = (healX - cx) * scale, FW = 240; // frontier and feather, in canvas pixels
      if (hx < canvas.width) {
        if (!healCan || healCan.width !== canvas.width || healCan.height !== canvas.height) { healCan = document.createElement("canvas"); healCan.width = canvas.width; healCan.height = canvas.height; }
        const g = healCan.getContext("2d");
        g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = "source-over"; g.globalAlpha = 1;
        g.filter = "grayscale(0.92)"; g.clearRect(0, 0, healCan.width, healCan.height); g.drawImage(canvas, 0, 0); g.filter = "none";
        const grad = g.createLinearGradient(hx, 0, hx + FW, 0); grad.addColorStop(0, "rgba(0,0,0,0)"); grad.addColorStop(1, "rgba(0,0,0,1)"); // keep only the grey, fading in to the right
        g.globalCompositeOperation = "destination-in"; g.fillStyle = grad; g.fillRect(0, 0, healCan.width, healCan.height); g.globalCompositeOperation = "source-over";
        ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(healCan, 0, 0); ctx.restore();
      }
      // The town he climbs heals building by building as the frontier passes each one.
      for (const b of buildings) if (vis(b)) {
        const c = Math.min(1, Math.max(0, (healX - (b.x + b.w / 2)) / 600 + 0.5));
        ctx.filter = c > 0.98 ? "none" : `grayscale(${(0.55 * (1 - c)).toFixed(2)})`;
        blit(b, b.x - cx, b.y - cy); // the clock tower is one of them: he climbs it
      }
      ctx.filter = "none";
      // Townsfolk on the street behind Kino (in front of the facades), each stuck in the same Tuesday walk; grey until their stretch heals
      drawPeds(cx, cy, W, clock, (wx) => { const c = Math.min(1, Math.max(0, (healX - wx) / 600 + 0.5)); return c > 0.98 ? "none" : `grayscale(${(0.6 * (1 - c)).toFixed(2)})`; });
      // The clock's hands: stuck at a quarter to four until the finale turns them to midnight, Wednesday.
      ctx.save(); ctx.translate(snap(CLOCK.x - cx), snap(CLOCK.y - cy)); ctx.fillStyle = INK;
      for (const [len, turns, width] of [[48, 0.62 + hands * 1.38, 10], [66, -0.25 + hands * 1.25 * 12, 7]]) { ctx.save(); ctx.rotate(turns * Math.PI * 2); ctx.fillRect(-width / 2, -len, width, len); ctx.restore(); }
      ctx.fillRect(-9, -9, 18, 18); ctx.restore();
    },

    /** Inside the world (translated by the camera). layer 0: under the checkpoints and the chase; 1: over the hazards, under the goal; 2: behind Kino
     *  and the foreground; 3: over Kino, under the sparks and the steam. */
    drawWorld(S, layer) {
      const { sim, clock, cx, cy, W, vis } = S, P0 = sim.player;
      if (layer === 0) {
        const B = sim.boss;
        if (B?.arena?.locked) for (const wx of [B.arena.x0, B.arena.x1]) { ctx.globalAlpha = 0.8; blit(thing["staticWall" + (Math.floor(clock / 70) % 3)], wx - 150, cy - 48); ctx.globalAlpha = 1; } // the arena walls under him: crashed into one, he sits in front of it
        if (B && (B.state !== "gone" || clock - (B.goneAt ??= clock) < 1800) && vis(B, 200)) { // the Matón, drawn from his pixel frames; art faces right
          if (matonSeen.boss !== B || matonSeen.state !== B.state) Object.assign(matonSeen, { boss: B, state: B.state, at: clock });
          const f = matonFrame(matonPose(B.state, clock - matonSeen.at)), k = 1 / view.art, shake = B.state === "windup" ? Math.sin(clock / 30) * 6 : 0;
          ctx.save(); ctx.translate(snap(B.x + B.w / 2 + shake), 0); if (B.dir < 0) ctx.scale(-1, 1); if (B.state === "gone") ctx.globalAlpha = Math.min(1, Math.max(0, (1800 - (clock - B.goneAt)) / 900));
          ctx.drawImage(f, -f.width / 2 * k, snap(B.y + B.h) - (MATON_CELL.feet + 1) * k, f.width * k, f.height * k); ctx.restore();
          if (B.state === "stunned") { // a bobbing arrow over his head: this is when to jump on him
            const ax = snap(B.x + B.w / 2), ay = snap(B.y - 70 - Math.abs(Math.sin(clock / 160)) * 30);
            ctx.fillStyle = "#ffd54a"; ctx.strokeStyle = "#3a2600"; ctx.lineWidth = 6;
            ctx.beginPath(); ctx.moveTo(ax - 34, ay - 40); ctx.lineTo(ax + 34, ay - 40); ctx.lineTo(ax, ay); ctx.closePath(); ctx.stroke(); ctx.fill();
          }
        }
        const C = sim.climb;
        if (C?.active) for (let x = Math.floor(cx / 600) * 600; x < cx + W; x += 600) blit(thing["staticFlood" + ((Math.floor(clock / 70) + x / 600) % 3)], x, C.y - 40); // the static flooding up the tower
      } else if (layer === 1) {
        const F = sim.finalBoss; // La Estática, the final boss over the rooftop: her body and her erasure waves
        if (F && F.state !== "intro" && (F.state !== "gone" || finale)) {
          for (const w of F.waves || []) { ctx.fillStyle = "#bfefff"; // sheets of static crawling along the ledge; jump them
            for (let i = 0; i < 6; i++) { let x = w.x + 12 + Math.random() * 48, y = F.ledge.y - 4; for (let k = 0; k < 7; k++) { ctx.fillRect(snap(x), snap(y), 3 / view.art, 3 / view.art); x += (Math.random() - 0.5) * 20; y -= 10 + Math.random() * 14; } }
          }
          ctx.globalAlpha = finale ? Math.max(0, 1 - Math.max(0, finale.t - 1200) / 1500) : 0.96; // the bolt scatters her
          const shake = F.state === "windup" ? Math.sin(clock / 28) * 8 : Math.sin(clock / 260) * 10, c = NPC.ESTATICA.cell, k = 1 / view.art;
          // The old art was 560 x 420 around her middle: the new cell's bottom-centre goes where that box's was.
          drawNpc(NPC.ESTATICA, estaticaPose(F.state, F.t, finale ? finale.t : null), F.x + F.w / 2 + shake, F.y + F.h / 2 + 210 - (c.h - 1 - c.feet) * k, F.state === "charge" && F.dir < 0); // the beam goes the way she charges
          ctx.globalAlpha = 1;
        }
      } else if (layer === 2) {
        // Once the gate is open, the way up the tower is shown: an arrow over the next ledge he has not stood above yet.
        if (!sim.gate && sim.goal && !finale && P0.x > TOWER_X - 1600 && Math.floor(clock / 400) % 2 === 0) {
          const steps = sim.buildings.find((b) => b.obj.properties.kind === "clocktower")?.parts ?? [], next = steps.filter((q) => q.y < P0.y + P0.h - 10).sort((a, b) => b.y - a.y)[0];
          if (next) drawText("⬆", next.x + next.w / 2, next.y - 40 - Math.abs(Math.sin(clock / 180)) * 30, 90, "center", "#ffe27a");
        }
      } else if (layer === 3) {
        if (finale && finale.t < 1500) { ctx.globalAlpha = finale.t < 1100 ? 1 : 0.5; blit(thing.bolt, P0.x + P0.w / 2 - 60, P0.y - 700 + 40); ctx.globalAlpha = 1; }
      }
    },

    /** Over the whole screen, on its pixels: the rain (its strength is this game's own) and its splashes. */
    drawFront(S) {
      const { clock, cx, cy } = S;
      ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = "rgba(190,205,235,0.55)";
      const drops = finale ? 0 : Math.round((50 + (1 - color) * 70) * weather.rain);
      for (let i = 0; i < drops; i++) { const x = (i * 97 + clock * 0.05 + (cx * view.art)) % (canvas.width + 20), y = (i * 53 + clock * 0.4) % canvas.height; ctx.fillRect(Math.floor(canvas.width - x), Math.floor(y), 1, 5); }
      if (!finale) { ctx.fillStyle = "rgba(210,220,245,0.6)"; const fy = Math.round((676 - cy) * view.art), tick = Math.floor(clock / 90); for (let i = 0; i < 14 * weather.rain; i++) { const x = (i * 211 + tick * 97 * (i + 1)) % canvas.width; ctx.fillRect(x - 1, fy - 1, 1, 1); ctx.fillRect(x + 1, fy - 1, 1, 1); ctx.fillRect(x, fy, 1, 1); } }
      ctx.restore();
    },

    /** The HUD of the level: the Matón's health, top centre. */
    drawHud(S) {
      const B = S.sim.boss;
      if (B?.arena?.locked && B.state !== "intro") {
        drawText(MATON, S.W / 2, 120, 34, "center", "#ffffff");
        for (let i = 0; i < B.maxHp; i++) blit(i < B.hp ? thing.chargePip : thing.chargePipOff, S.W / 2 - B.maxHp * 22 + i * 44, 136);
      }
    },

    ambient: () => 0.5 + 0.42 * color, // the night gets lighter as the colour comes back
    /** The night lights: the rod that calls once the gate is open, the street lamps. */
    lights(S, light) {
      const { sim, clock, cx, cy, W, vis } = S;
      if (!sim.gate && sim.goal && vis(sim.goal, 400)) light(sim.goal.x + 48 - cx, sim.goal.y + 60 - cy, 260 + 80 * Math.sin(clock / 220), "#ffe27a", 1.3);
      const lamps = MARTES_LANES.findIndex((l) => l.name === "props");
      for (const o of town.visible(lamps, cx - 200, cx + W + 200)) if (o.kind === "lamp50") light(o.x + o.w / 2 - cx, o.y + 94 - cy, 300, "#ffcf7a", 1.2);
    },
  };
}
