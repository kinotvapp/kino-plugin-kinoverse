// The solid / one-way / bounce parts of a map `building` object, built from the same art the page paints (MARTES kind + seed).
// The art stores a bounce as a jump multiplier (1.15..1.6); the sim wants a launch speed: speed = round(JUMP_SPEED * multiplier).
import { MARTES } from "./martes-art.mjs";
import { rng } from "./street.mjs";

export const JUMP_SPEED = 1250; // TUNING.jumpSpeed in sim.mjs

/** The art choices (w, h, ...) of a building object: the same ones the page paints. */
export const buildingOf = (obj) => MARTES[obj.properties.kind].make(rng(Number(obj.properties.seed)));

/** parts of a building object, relative to its top-left, ready for createSim({ parts }). */
export function partsOf(obj) {
  const art = MARTES[obj.properties.kind];
  return (art.parts?.(buildingOf(obj)) ?? []).map((q) => (q.type === "bounce" ? { ...q, bounce: Math.round(JUMP_SPEED * q.bounce) } : q));
}
