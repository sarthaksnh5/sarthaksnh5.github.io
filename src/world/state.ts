import { useSyncExternalStore } from "react";
import { Vector3 } from "three";
import { createStore } from "../routes";
import { poiById, spawnFor, Vec } from "./layout";

// Mutable flight state, read every frame (not React state).
export const flight = {
  pos: new Vector3(0, 3, 6),
  heading: 0,
  speed: 0,
  turn: 0,
  target: null as Vector3 | null,
  face: null as Vector3 | null, // turn toward this once the plane has arrived
  keys: new Set<string>(),
  snapCamera: true,
  alt: 3.2,      // height above the paper, changed with E / Q
  launch: 0,     // seconds left of the "message sent" take-off
  crash: 0,      // seconds left of the crash animation
};

export function launchPlane() {
  flight.target = null;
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
  flight.face = null;
  flight.snapCamera = true;
}

export function spawn(page: keyof typeof spawnFor) {
  const s = spawnFor[page];
  teleport(s.at, s.heading);
}

export function flyTo(poiId: string) {
  const p = poiById[poiId];
  if (!p) return;
  flight.target = new Vector3(p.at[0], 0, p.at[2]);
  flight.face = p.look ? new Vector3(p.look[0], 0, p.look[2]) : null;
  world.set({ dismissed: null });
}
