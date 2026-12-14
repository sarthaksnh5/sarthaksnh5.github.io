import { ImprovedNoise } from "three/examples/jsm/math/ImprovedNoise.js";
import { Route } from "../routes";

// World units are metres. Ground is y = 0, "north" is -Z (away from the first camera).
export const NAPKIN = 170;
export const CRUISE = 3.2;

const perlin = new ImprovedNoise();
export const FLY_RADIUS = 235; // the plane can roam this far from the centre: napkin plus the free-flight valleys
export const ALT_MIN = 1.6, ALT_MAX = 16;

export function groundHeight(x: number, z: number) {
  if (Math.max(Math.abs(x), Math.abs(z)) > NAPKIN / 2) return 0; // the paper landscape around the napkin
  let y = 0.25 * perlin.noise(x * 0.035, z * 0.035, 0.3) + 0.06 * perlin.noise(x * 0.2, z * 0.2, 1.7);
  y -= 0.08 * Math.exp(-((x / 0.5) ** 2)) + 0.08 * Math.exp(-((z / 0.5) ** 2)); // old fold creases
  const d = Math.max(Math.abs(x), Math.abs(z)) / (NAPKIN / 2);
  y += 12 * Math.max(0, d - 0.93) ** 2 * 4; // edges lift
  return y + 0.12;
}

export type Vec = [number, number, number];

export type Model = {
  id: string;
  url: string;
  pos: Vec;
  rotY?: number;
  scale?: number;
  radius: number; // for collisions
  height?: number; // how tall it is, so the autopilot and camera clear it
  alwaysBuilt?: boolean;
};

const CORE: Vec = [40, 0, -20];
export const CORE_POS = CORE;
export const ARCHIVE: Vec = [-24, 0, -40]; // the ring of year towers
const RING = 18;
const ringAt = (i: number, n = 7): Vec => {
  const a = Math.PI * 0.75 + (i / n) * Math.PI * 2;
  return [CORE[0] + Math.cos(a) * RING, 0, CORE[2] + Math.sin(a) * RING];
};
const faceTo = (from: Vec, to: Vec) => Math.atan2(to[0] - from[0], to[2] - from[2]);

export const WORKSHOP_IDS = ["ai", "web", "mobile", "backend", "maps", "scale"] as const;
export const workshopPos = WORKSHOP_IDS.map((_, i) => ringAt(i));
export const openPlot = ringAt(6);

export const models: Model[] = [
  { id: "niti", height: 11, url: "/models/bld_niti.glb", pos: [-30, 0, -14], rotY: 0.35, radius: 6.5 },
  { id: "dassault", height: 20.5, url: "/models/bld_dassault.glb", pos: [-46, 0, -22], rotY: 0.5, radius: 5 },
  { id: "gladminds", height: 9, url: "/models/bld_gladminds.glb", pos: [-60, 0, -36], rotY: 0.9, radius: 7.5 },
  { id: "library", height: 8.5, url: "/models/library.glb", pos: [-58, 0, -58], rotY: 1.6, radius: 7 },
  { id: "core", height: 11.5, url: "/models/core.glb", pos: CORE, radius: 6 },
  ...WORKSHOP_IDS.map((id, i) => ({
    id, url: `/models/ws_${id}.glb`, pos: workshopPos[i], rotY: faceTo(workshopPos[i], CORE) + Math.PI, radius: 4.8, height: 6.5,
  })),
  { id: "hangar", height: 7.5, url: "/models/hangar.glb", pos: [44, 0, -62], rotY: 0, radius: 9 },
  { id: "launch", height: 3.5, url: "/models/launch_pad.glb", pos: [0, 0, -46], radius: 0 },
  { id: "pencil", height: 1.2, url: "/models/pencil.glb", pos: [16, 0, 24], rotY: -0.45, radius: 1.5, alwaysBuilt: true },
  { id: "cup", height: 6, url: "/models/cup.glb", pos: [-104, 0, -80], radius: 7.5, alwaysBuilt: true },
];

export type Poi = {
  id: string;
  title: string;
  route: Route["page"];
  at: Vec; // where the plane parks to read it
  radius: number;
  look?: Vec; // what the camera turns to face once parked
};

const stand = (p: Vec, toward: Vec, d: number): Vec => {
  const dx = toward[0] - p[0], dz = toward[2] - p[2], l = Math.hypot(dx, dz) || 1;
  return [p[0] + (dx / l) * d, 0, p[2] + (dz / l) * d];
};

export const pois: Poi[] = [
  { id: "welcome", title: "Welcome", route: "home", at: [0, 0, 6], radius: 8, look: [0, 0, -40] },
  { id: "story", title: "The short version", route: "resume", at: [-16, 0, -6], radius: 6, look: [-30, 0, -14] },
  { id: "niti", look: [-30, 0, -14], title: "NITI Aayog", route: "resume", at: stand([-30, 0, -14], [-16, 0, -6], 10), radius: 7 },
  { id: "dassault", look: [-46, 0, -22], title: "Dassault Systèmes", route: "resume", at: stand([-46, 0, -22], [-48, 0, 0], 10), radius: 7 },
  { id: "gladminds", look: [-60, 0, -36], title: "Gladminds", route: "resume", at: stand([-60, 0, -36], [-44, 0, -46], 12), radius: 7 },
  { id: "library", look: [-58, 0, -58], title: "Open source & toolkit", route: "resume", at: stand([-58, 0, -58], [-60, 0, -36], 11), radius: 7 },
  { id: "archive", look: ARCHIVE, title: "Project archive", route: "resume", at: stand(ARCHIVE, [-24, 0, -70], 16), radius: 8 },
  { id: "core", look: CORE, title: "Any software you need", route: "services", at: stand(CORE, [0, 0, 0], 11), radius: 6 },
  ...WORKSHOP_IDS.map((id, i) => ({
    id: `ws-${id}`, look: workshopPos[i], title: id, route: "services" as const, at: stand(workshopPos[i], CORE, -8.5), radius: 5.5,
  })),
  { id: "ws-open", look: openPlot, title: "Not on the list?", route: "services", at: stand(openPlot, CORE, -6), radius: 5.5 },
  { id: "hangar", title: "Selected work", route: "services", at: [44, 0, -48], radius: 8, look: [44, 0, -62] },
  { id: "race", title: "Test your flying skills", route: "home", at: [0, 0, 30], radius: 6, look: [0, 0, 60] },
  { id: "launch", title: "Launch pad", route: "home", at: [0, 0, -38], radius: 8, look: [0, 0, -46] },
];

export const poiById = Object.fromEntries(pois.map((p) => [p.id, p]));

export const tours: Record<"resume" | "services", string[]> = {
  resume: ["story", "niti", "dassault", "gladminds", "library", "archive", "launch"],
  services: ["core", "ws-ai", "ws-web", "ws-mobile", "ws-backend", "ws-maps", "ws-scale", "ws-open", "hangar", "launch"],
};

export const spawnFor: Record<Route["page"], { at: Vec; heading: number }> = {
  home: { at: [0, 0, 11], heading: 0 },
  resume: { at: [-8, 0, -1], heading: Math.atan2(16 - 8, 6 - 1) },
  services: { at: [14, 0, -4], heading: Math.atan2(-(40 - 14), -(-20 + 4)) },
  work: { at: [44, 0, -40], heading: 0 },
};

// world-space roads drawn in pencil
export const roads: Vec[][] = [
  [[-5, 0, -1], [-14, 0, -5], [-24, 0, -9], [-36, 0, -16], [-50, 0, -26], [-58, 0, -42], [-56, 0, -50]],
  [[5, 0, -1], [14, 0, -5], [22, 0, -10], [27, 0, -14]],
  [[0, 0, -7], [0, 0, -22], [0, 0, -38]],
  [[40, 0, -38], [42, 0, -48]],
];
export const signs = [
  { pos: [-9, 0, -3] as Vec, rotY: 0.35, title: "Hire me", sub: "career road" },
  { pos: [9, 0, -3] as Vec, rotY: -0.35, title: "Build with me", sub: "services" },
];
export const groundLabels = [
  { text: "Career Road", pos: [-22, 0, -2] as Vec, rot: 0.4, size: 2.6 },
  { text: "Services", pos: [30, 0, -4] as Vec, rot: -0.3, size: 2.6 },
  { text: "Selected work", pos: [34, 0, -50] as Vec, rot: 0.1, size: 2.2 },
  { text: "Launch pad", pos: [-9, 0, -40] as Vec, rot: 0, size: 2.2 },
  { text: "Open source", pos: [-46, 0, -62] as Vec, rot: 0.6, size: 2.0 },
  { text: "Building since 2017", pos: [-24, 0, -30] as Vec, rot: 0, size: 1.8 },
];
