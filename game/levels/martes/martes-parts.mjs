// The solid / one-way / bounce parts of a map `building` object, built from the same art the page paints (MARTES kind + seed).
// The art stores a bounce as a jump multiplier (1.15..1.6); the sim wants a launch speed: speed = round(JUMP_SPEED * multiplier).
import { MARTES } from "./martes-art.mjs";
import { rng } from "../../street.mjs";

export const JUMP_SPEED = 1250; // TUNING.jumpSpeed in sim.mjs

/**
 * The clock tower of the finale (LEVEL_ART.clocktower, drawn by the page, 600 wide, 860 + 200 per extra floor tall): he climbs
 * it, so its parts follow the drawing: the roofs of its base, a balcony per floor on alternating sides, the stone band under the
 * clock, the one under the belfry, the eaves and a ledge by the spire.
 */
export function clocktower(floors = 0) {
  const T = 200 * floors, parts = [{ x: 0, y: 570 + T, w: 170, h: 16, type: "oneway" }, { x: 430, y: 570 + T, w: 170, h: 16, type: "oneway" }];
  for (let f = floors - 1; f >= 0; f--) parts.push({ x: f % 2 === 0 ? 100 : 370, y: 476 + (f + 1) * 200 - 8, w: 130, h: 16, type: "oneway" });
  parts.push({ x: 170, y: 476, w: 260, h: 14, type: "oneway" }, { x: 170, y: 252, w: 260, h: 14, type: "oneway" },
    { x: 160, y: 150, w: 110, h: 14, type: "oneway" }, { x: 330, y: 150, w: 110, h: 14, type: "oneway" }, { x: 20, y: 56, w: 560, h: 14, type: "oneway" }); // the spire ledge is widened into the rooftop where La Estatica is fought
  return { w: 600, h: 860 + T, floors, parts };
}
const floorsOf = (obj) => Number(obj.properties.floors) || 0;

/** The art choices (w, h, ...) of a building object: the same ones the page paints. */
export const buildingOf = (obj) => obj.properties.kind === "clocktower" ? (({ w, h, floors }) => ({ w, h, floors }))(clocktower(floorsOf(obj))) : MARTES[obj.properties.kind].make(rng(Number(obj.properties.seed)));

/**
 * parts of a building object, relative to its top-left, ready for createSim({ parts }). A roof can be jumped through from below
 * (one-way), like the rest of a building he climbs: otherwise an awning's bounce under a low roof only hits his head. A building
 * with the property solidRoof keeps it solid (the one over the static gate, so nobody walks over the gate).
 */
export function partsOf(obj) {
  if (obj.properties.kind === "clocktower") return clocktower(floorsOf(obj)).parts;
  const art = MARTES[obj.properties.kind], solidRoof = obj.properties.solidRoof === true;
  return (art.parts?.(buildingOf(obj)) ?? []).map((q) => (q.type === "bounce" ? { ...q, bounce: Math.round(JUMP_SPEED * q.bounce) } : q.type === "solid" && !solidRoof ? { ...q, type: "oneway" } : q));
}
