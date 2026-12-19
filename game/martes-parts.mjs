// The solid / one-way / bounce parts of a map `building` object, built from the same art the page paints (MARTES kind + seed).
// The art stores a bounce as a jump multiplier (1.15..1.6); the sim wants a launch speed: speed = round(JUMP_SPEED * multiplier).
import { MARTES } from "./martes-art.mjs";
import { rng } from "./street.mjs";

export const JUMP_SPEED = 1250; // TUNING.jumpSpeed in sim.mjs

/** The art choices (w, h, ...) of a building object: the same ones the page paints. */
export const buildingOf = (obj) => MARTES[obj.properties.kind].make(rng(Number(obj.properties.seed)));

/**
 * parts of a building object, relative to its top-left, ready for createSim({ parts }). A roof can be jumped through from below
 * (one-way), like the rest of a building he climbs: otherwise an awning's bounce under a low roof only hits his head. A building
 * with the property solidRoof keeps it solid (the one over the static gate, so nobody walks over the gate).
 */
export function partsOf(obj) {
  const art = MARTES[obj.properties.kind], solidRoof = obj.properties.solidRoof === true;
  return (art.parts?.(buildingOf(obj)) ?? []).map((q) => (q.type === "bounce" ? { ...q, bounce: Math.round(JUMP_SPEED * q.bounce) } : q.type === "solid" && !solidRoof ? { ...q, type: "oneway" } : q));
}
