import { useSyncExternalStore } from "react";
import { CatmullRomCurve3, Vector3 } from "three";
import { createStore } from "../routes";
import { CRUISE, models, poiById, spawnFor, Vec } from "./layout";

// Mutable flight state, read every frame (not React state).
export const flight = {
  pos: new Vector3(0, 3, 6),
  heading: 0,
  speed: 0,
  turn: 0,
  target: null as Vector3 | null,
  path: [] as Vector3[], // unused by tours; kept for the plain seek-to-target fallback
  // the autopilot flies one smooth, timed curve between places (y on the curve is height above the ground)
  hop: null as { curve: CatmullRomCurve3; t: number; dur: number } | null,
  face: null as Vector3 | null, // turn toward this once the plane has arrived
  keys: new Set<string>(),
  snapCamera: true,
  alt: 3.2,      // height above the paper, changed with E / Q
  launch: 0,     // seconds left of the "message sent" take-off
  crash: 0,      // seconds left of the crash animation
};

export function launchPlane() {
  flight.target = null;
  flight.path = []; flight.hop = null;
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
  flight.path = []; flight.hop = null;
  flight.face = null;
  flight.snapCamera = true;
}

export function spawn(page: keyof typeof spawnFor) {
  const s = spawnFor[page];
  teleport(s.at, s.heading);
}

const solidModels = models.filter((m) => m.radius > 0);

// The height needed to fly from a to b without touching anything tall along the way.
function clearance(a: Vector3, b: Vector3, skip?: Vector3 | null) {
  let need = 0;
  const ab = new Vector3().subVectors(b, a).setY(0);
  const len = ab.length() || 1;
  for (const m of solidModels) {
    if (skip && Math.hypot(m.pos[0] - skip.x, m.pos[2] - skip.z) < 1) continue;
    const p = new Vector3(m.pos[0] - a.x, 0, m.pos[2] - a.z);
    const t = Math.max(0, Math.min(1, p.dot(ab) / (len * len)));
    const closest = new Vector3(a.x + ab.x * t, 0, a.z + ab.z * t);
    if (closest.distanceTo(new Vector3(m.pos[0], 0, m.pos[2])) < m.radius + 4) need = Math.max(need, (m.height ?? 8) + 3.5);
  }
  return need;
}

/** One smooth flight from here to the next place: a short climbing turn round the building we are
 *  leaving, a gentle arc high enough to clear everything on the way, and a soft landing facing the next one. */
export function planRoute(from: Vector3, fromAlt: number, to: Vector3, leaving: Vector3 | null, look: Vector3 | null): Vector3[] {
  const pts: Vector3[] = [new Vector3(from.x, fromAlt, from.z)];
  const dist = Math.hypot(to.x - from.x, to.z - from.z);
  const high = Math.max(CRUISE + 4, Math.min(18, CRUISE + dist * 0.18), clearance(from, to, look) );
  let cur = pts[0];
  if (leaving && dist > 12) {
    // a quarter to a third of a lap round the building we are leaving, climbing as we go
    const r = Math.min(18, Math.max(9, Math.hypot(from.x - leaving.x, from.z - leaving.z)));
    const a0 = Math.atan2(from.z - leaving.z, from.x - leaving.x);
    const aT = Math.atan2(to.z - leaving.z, to.x - leaving.x);
    let sweep = Math.atan2(Math.sin(aT - a0), Math.cos(aT - a0));
    const sign = Math.sign(sweep || 1);
    sweep = sign * Math.min(Math.PI * 0.65, Math.max(Math.PI * 0.35, Math.abs(sweep)));
    const steps = Math.max(2, Math.round(Math.abs(sweep) / 0.5));
    for (let i = 1; i <= steps; i++) {
      const a = a0 + (sweep * i) / steps;
      cur = new Vector3(leaving.x + Math.cos(a) * r, fromAlt + (high - fromAlt) * (i / steps), leaving.z + Math.sin(a) * r);
      pts.push(cur);
    }
  }
  // come in toward the building we will look at, but only if that point is on our way (no U-turns)
  let end = to;
  if (look) {
    const dir = new Vector3(to.x - look.x, 0, to.z - look.z).normalize();
    const approach = new Vector3(to.x + dir.x * 9, 0, to.z + dir.z * 9);
    if (Math.hypot(approach.x - cur.x, approach.z - cur.z) + 3 < Math.hypot(to.x - cur.x, to.z - cur.z)) {
      approach.y = Math.max(CRUISE + 2, clearance(approach, to, look));
      end = approach;
    }
  }
  const legLen = Math.hypot(end.x - cur.x, end.z - cur.z);
  if (legLen > 14) pts.push(new Vector3((cur.x + end.x) / 2, Math.max(high, clearance(cur, end, look)), (cur.z + end.z) / 2));
  if (end !== to) pts.push(end);
  pts.push(new Vector3(to.x, CRUISE, to.z));
  return pts;
}

function startHop(pts: Vector3[]) {
  const curve = new CatmullRomCurve3(pts, false, "centripetal");
  const len = curve.getLength();
  flight.hop = { curve, t: 0, dur: Math.min(8, Math.max(2.8, len / 10)) };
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
  flight.path = [];
  startHop(planRoute(flight.pos, flight.alt, flight.target, leaving, look));
  flight.face = look;
  world.set({ dismissed: null });
}

/** Fly to a point picked on the ground, at the current height. */
export function flyToPoint(pt: Vector3) {
  flight.target = new Vector3(pt.x, 0, pt.z);
  flight.path = [];
  const y = Math.max(flight.alt, clearance(flight.pos, pt));
  const mid = new Vector3((flight.pos.x + pt.x) / 2, y, (flight.pos.z + pt.z) / 2);
  startHop([new Vector3(flight.pos.x, flight.alt, flight.pos.z), mid, new Vector3(pt.x, flight.alt, pt.z)]);
  flight.face = null;
}
