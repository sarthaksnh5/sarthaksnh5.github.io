import { Billboard, Line, Text } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { HAND_FONT, UI_FONT } from "./Ground";
import { groundHeight } from "./layout";
import { flight, teleport, world } from "./state";

// "Test your flying skills": an FPV-style course of glowing gates through the south valley.
// y is the gate's height above the ground, in the same units as the plane's height (E / Q).
export const GATES: [number, number, number][] = [
  [0, 4, 48], [8, 6, 62], [-6, 8, 76], [-2, 5, 95], [12, 10, 110], [24, 14, 125],
  [14, 9, 142], [-4, 6, 155], [-20, 12, 168], [-10, 18, 185], [6, 8, 198], [0, 4, 212],
];
export const RACE_START: [number, number, number] = [0, 0, 36];
const GATE_R = 3.4;

export function startRace() {
  teleport(RACE_START, Math.PI); // facing south, down the course
  flight.alt = GATES[0][1];
  world.set({ race: { next: 0, start: performance.now() + 3000, end: 0 }, tour: null, dismissed: "race" });
}

export function stopRace() {
  world.set({ race: null });
}

export function bestTime(): number | null {
  const v = Number(localStorage.getItem("race-best"));
  return v > 0 ? v : null;
}

function gateWorld(i: number) {
  const [x, y, z] = GATES[i];
  return new THREE.Vector3(x, groundHeight(x, z) + y, z);
}

export function RaceCourse() {
  const gates = useMemo(
    () =>
      GATES.map((g, i) => {
        const p = gateWorld(i);
        const n = GATES[Math.min(i + 1, GATES.length - 1)], prev = GATES[Math.max(i - 1, 0)];
        const dir = i < GATES.length - 1 ? [n[0] - g[0], n[2] - g[2]] : [g[0] - prev[0], g[2] - prev[2]];
        return { p, rot: Math.atan2(dir[0], dir[1]) };
      }),
    []
  );
  const mats = useRef<THREE.MeshStandardMaterial[]>([]);
  useFrame(({ clock }) => {
    const race = world.get().race;
    const t = clock.elapsedTime;
    mats.current.forEach((m, i) => {
      if (!m) return;
      const next = race ? race.next : 0;
      const done = race ? i < next : false;
      const isNext = i === next;
      m.emissive.set(done ? "#34d399" : isNext ? "#8b5cff" : "#38bdf8");
      m.emissiveIntensity = isNext ? 2.4 + Math.sin(t * 6) * 0.8 : done ? 1.2 : 0.7;
      m.opacity = isNext || !race ? 1 : done ? 0.35 : 0.6;
    });
  });
  const guide = useMemo(() => gates.map((g) => [g.p.x, g.p.y, g.p.z] as [number, number, number]), [gates]);
  return (
    <group>
      <Line points={[[RACE_START[0], groundHeight(0, RACE_START[2]) + 4, RACE_START[2]], ...guide]} color="#8b5cff" lineWidth={0.08} worldUnits dashed dashSize={1} gapSize={1.6} transparent opacity={0.5} />
      {gates.map((g, i) => (
        <group key={i} position={g.p} rotation-y={g.rot}>
          <mesh castShadow>
            <torusGeometry args={[GATE_R, 0.22, 12, 48]} />
            <meshStandardMaterial ref={(m) => { if (m) mats.current[i] = m; }} color="#111" emissive="#38bdf8" emissiveIntensity={0.8} toneMapped={false} transparent />
          </mesh>
          {/* the pole down to the ground */}
          <mesh position={[0, -(g.p.y - groundHeight(g.p.x, g.p.z)) / 2 - GATE_R / 2, 0]}>
            <cylinderGeometry args={[0.08, 0.08, Math.max(0.1, g.p.y - groundHeight(g.p.x, g.p.z) - GATE_R), 6]} />
            <meshStandardMaterial color="#3a3a42" />
          </mesh>
          <Billboard position={[0, GATE_R + 0.9, 0]}>
            <Text font={UI_FONT} fontSize={0.9} color="#1d1d24" outlineWidth={0.05} outlineColor="#f4f1ea">{i === GATES.length - 1 ? "FINISH" : String(i + 1)}</Text>
          </Billboard>
        </group>
      ))}
      {/* the start: a pencil line and a sign */}
      <Line points={[[-6, groundHeight(-6, 36) + 0.06, 36], [6, groundHeight(6, 36) + 0.06, 36]]} color="#2a2a31" lineWidth={0.25} worldUnits />
      <Text font={HAND_FONT} fontSize={2.2} color="#2a2a31" position={[0, groundHeight(0, 31) + 0.45, 31]} rotation={[-Math.PI / 2, 0, Math.PI]} anchorX="center">
        Test your flying skills
      </Text>
    </group>
  );
}

// Called every frame from the flight loop: has the plane flown through the next gate?
export function checkGates() {
  const race = world.get().race;
  if (!race || race.end || performance.now() < race.start) return;
  const g = gateWorld(race.next);
  const d = Math.hypot(flight.pos.x - g.x, flight.pos.y - g.y, flight.pos.z - g.z);
  if (d < GATE_R + 0.6) {
    const next = race.next + 1;
    if (next >= GATES.length) {
      const time = (performance.now() - race.start) / 1000;
      const best = bestTime();
      if (!best || time < best) localStorage.setItem("race-best", time.toFixed(2));
      world.set({ race: { ...race, next, end: performance.now() } });
    } else world.set({ race: { ...race, next } });
  }
}
