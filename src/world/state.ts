import { useSyncExternalStore } from "react";
import { Vector3 } from "three";
import { createStore } from "../routes";
import { CRUISE, models, poiById, spawnFor, Vec } from "./layout";

// Mutable flight state, read every frame (not React state).
export const flight = {
  pos: new Vector3(0, 3, 6),
  heading: 0,
  speed: 0,
  turn: 0,
  target: null as Vector3 | null,
  path: [] as Vector3[], // autopilot waypoints; y is the height to fly at, the last one is the target
  face: null as Vector3 | null, // turn toward this once the plane has arrived
  keys: new Set<string>(),
  snapCamera: true,
  alt: 3.2,      // height above the paper, changed with E / Q
  launch: 0,     // seconds left of the "message sent" take-off
  crash: 0,      // seconds left of the crash animation
};

export function launchPlane() {
  flight.target = null;
  flight.path = [];
  flight.face = null;
  flight.launch = 4.5;
}

export type Tour = { name: "resume" | "services"; index: number } | null;

export const world = createStore({
  active: null as string | null,     // POI the plane is at
  dismissed: null as string | null,  // POI whose panel the visitor closed
  built: [] as string[],             // models that went from sketch to built
  tour: null as Tour,
  loaded: false,
  moving: false,
  quality: "high" as "high" | "low",
  crashes: 0,
  race: null as { next: number; start: number; end: number } | null,
  camera: "chase" as "chase" | "cockpit",
  archiveYear: 0, // the year tower the camera is facing at the archive
  edge: false, // the plane just reached the edge of the flyable area
  preset: undefined as string | undefined, // service picked before reaching the contact form
});

export function useWorld<T>(pick: (s: ReturnType<typeof world.get>) => T): T {
  return useSyncExternalStore(world.subscribe, () => pick(world.get()), () => pick(world.get()));
}

export function teleport(at: Vec, heading: number) {
  flight.pos.set(at[0], 3, at[2]);
  flight.alt = 3.2;
  flight.crash = 0;
  flight.launch = 0;
  flight.heading = heading;
  flight.speed = 0;
  flight.target = null;
  flight.path = [];
  flight.face = null;
  flight.snapCamera = true;
}

export function spawn(page: keyof typeof spawnFor) {
  const s = spawnFor[page];
  teleport(s.at, s.heading);
}

const solidModels = models.filter((m) => m.radius > 0);

// The height needed to fly from a to b without touching anything tall along the way.
function clearance(a: Vector3, b: Vector3) {
  let need = 0;
  const ab = new Vector3().subVectors(b, a).setY(0);
  const len = ab.length() || 1;
  for (const m of solidModels) {
    const p = new Vector3(m.pos[0] - a.x, 0, m.pos[2] - a.z);
    const t = Math.max(0, Math.min(1, p.dot(ab) / (len * len)));
    const closest = new Vector3(a.x + ab.x * t, 0, a.z + ab.z * t);
    if (closest.distanceTo(new Vector3(m.pos[0], 0, m.pos[2])) < m.radius + 4) need = Math.max(need, (m.height ?? 8) + 3.5);
  }
  return need;
}

/** Plan a cinematic autopilot route: rise while circling the place you are leaving,
 *  cruise above everything, then come in low toward the next place so you arrive facing it. */
export function planRoute(from: Vector3, to: Vector3, leaving: Vector3 | null, look: Vector3 | null): Vector3[] {
  const path: Vector3[] = [];
  const dist = Math.hypot(to.x - from.x, to.z - from.z);
  const high = Math.max(CRUISE + 6, Math.min(26, dist * 0.35 + CRUISE));
  let cur = from.clone();
  if (leaving && dist > 12) {
    // half a lap around the building we are leaving, climbing as we go
    const r = Math.min(20, Math.max(9, Math.hypot(from.x - leaving.x, from.z - leaving.z)));
    const a0 = Math.atan2(from.z - leaving.z, from.x - leaving.x);
    const aT = Math.atan2(to.z - leaving.z, to.x - leaving.x);
    let sweep = aT - a0;
    sweep = Math.atan2(Math.sin(sweep), Math.cos(sweep));
    // always go the long way round a little, so it reads as a circle and not a turn
    if (Math.abs(sweep) < Math.PI * 0.6) sweep += Math.sign(sweep || 1) * Math.PI * 0.6;
    const steps = Math.max(3, Math.round(Math.abs(sweep) / 0.4));
    for (let i = 1; i <= steps; i++) {
      const a = a0 + (sweep * i) / steps;
      const y = CRUISE + (high - CRUISE) * (i / steps);
      cur = new Vector3(leaving.x + Math.cos(a) * r, y, leaving.z + Math.sin(a) * r);
      path.push(cur);
    }
  }
  // approach point: a little way out, on the far side of the target from what we will look at
  const approachDir = look ? new Vector3(to.x - look.x, 0, to.z - look.z).normalize() : new Vector3(to.x - cur.x, 0, to.z - cur.z).normalize().negate();
  const approach = new Vector3(to.x + approachDir.x * 14, 0, to.z + approachDir.z * 14);
  const cruiseY = Math.max(high, clearance(cur, approach));
  if (Math.hypot(approach.x - cur.x, approach.z - cur.z) > 10) {
    path.push(new Vector3((cur.x + approach.x) / 2, cruiseY, (cur.z + approach.z) / 2));
    path.push(new Vector3(approach.x, Math.max(CRUISE + 3, clearance(approach, to)), approach.z));
  }
  path.push(new Vector3(to.x, CRUISE, to.z));
  return path;
}

export function flyTo(poiId: string) {
  const p = poiById[poiId];
  if (!p) return;
  const here = world.get().active ? poiById[world.get().active!] : null;
  // only circle the place we are leaving when it is a building right beside us
  const leaving = here?.look && here.id !== poiId && Math.hypot(flight.pos.x - here.at[0], flight.pos.z - here.at[2]) < here.radius + 2
    && Math.hypot(flight.pos.x - here.look[0], flight.pos.z - here.look[2]) < 22
    ? new Vector3(here.look[0], 0, here.look[2]) : null;
  const look = p.look ? new Vector3(p.look[0], 0, p.look[2]) : null;
  flight.target = new Vector3(p.at[0], 0, p.at[2]);
  flight.path = planRoute(flight.pos, flight.target, leaving, look);
  flight.face = look;
  world.set({ dismissed: null });
}

/** Fly to a point picked on the ground, at the current height. */
export function flyToPoint(pt: Vector3) {
  flight.target = new Vector3(pt.x, 0, pt.z);
  flight.path = [new Vector3(pt.x, Math.max(flight.alt, clearance(flight.pos, pt)), pt.z)];
  flight.face = null;
}
