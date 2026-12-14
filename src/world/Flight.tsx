import { Trail, useGLTF } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { CRUISE, groundHeight, models, NAPKIN, pois } from "./layout";
import { flight, world } from "./state";

const MAX_SPEED = 16;
const TURN_RATE = 1.9;
const fwd = new THREE.Vector3();
const camGoal = new THREE.Vector3();
const lookGoal = new THREE.Vector3();
const look = new THREE.Vector3();

function useKeys() {
  useEffect(() => {
    const map: Record<string, string> = {
      ArrowUp: "up", KeyW: "up", ArrowDown: "down", KeyS: "down",
      ArrowLeft: "left", KeyA: "left", ArrowRight: "right", KeyD: "right",
    };
    const typing = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      return t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable);
    };
    const down = (e: KeyboardEvent) => {
      if (typing(e) || !map[e.code]) return;
      e.preventDefault();
      flight.keys.add(map[e.code]);
      flight.target = null;
      flight.face = null;
    };
    const up = (e: KeyboardEvent) => { if (map[e.code]) flight.keys.delete(map[e.code]); };
    const blur = () => flight.keys.clear();
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", blur);
    return () => { window.removeEventListener("keydown", down); window.removeEventListener("keyup", up); window.removeEventListener("blur", blur); };
  }, []);
}

const solids = models.filter((m) => m.radius > 0);

export function Flight({ reduced }: { reduced: boolean }) {
  useKeys();
  const { scene } = useGLTF("/models/plane.glb", "/draco/");
  const plane = useMemo(() => {
    const s = scene.clone(true);
    s.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh) return;
      m.castShadow = true;
      const name = (m.material as THREE.Material).name || "";
      if (name.startsWith("Graphite")) m.material = new THREE.MeshStandardMaterial({ color: "#151519", roughness: 0.5 });
      else m.material = new THREE.MeshStandardMaterial({ color: "#f6f3ec", roughness: 0.8, side: THREE.DoubleSide });
    });
    return s;
  }, [scene]);
  const body = useRef<THREE.Group>(null);
  const tipL = useRef<THREE.Mesh>(null);
  const { camera } = useThree();
  const lastActive = useRef<string | null>(null);
  const frame = useRef(0);

  useFrame((state, rawDt) => {
    const dt = Math.min(rawDt, 0.05);
    const k = flight.keys;
    let turn = 0;
    let throttle = 0;
    if (k.size) {
      turn = (k.has("left") ? 1 : 0) - (k.has("right") ? 1 : 0);
      throttle = (k.has("up") ? 1 : 0) - (k.has("down") ? 1 : 0);
      if (!k.has("up") && !k.has("down") && turn !== 0) throttle = 0.35;
    } else if (flight.target) {
      const dx = flight.target.x - flight.pos.x, dz = flight.target.z - flight.pos.z;
      const dist = Math.hypot(dx, dz);
      const want = Math.atan2(-dx, -dz);
      let diff = want - flight.heading;
      diff = Math.atan2(Math.sin(diff), Math.cos(diff));
      turn = THREE.MathUtils.clamp(diff * 2.2, -1, 1);
      throttle = dist < 1.2 ? 0 : THREE.MathUtils.clamp(dist / 9, 0.15, 1) * (Math.abs(diff) > 1.2 ? 0.3 : 1);
      if (dist < 1.2) flight.target = null;
    } else if (flight.face) {
      // parked: turn on the spot to look at the place
      const want = Math.atan2(-(flight.face.x - flight.pos.x), -(flight.face.z - flight.pos.z));
      let diff = want - flight.heading;
      diff = Math.atan2(Math.sin(diff), Math.cos(diff));
      if (Math.abs(diff) < 0.02) flight.face = null;
      else flight.heading += diff * Math.min(1, dt * 2.5);
      turn = THREE.MathUtils.clamp(diff, -0.6, 0.6);
    }
    flight.heading += turn * TURN_RATE * dt * (0.4 + 0.6 * Math.min(1, flight.speed / 6 + (flight.target ? 1 : 0.4)));
    const goalSpeed = Math.max(0, throttle) * MAX_SPEED;
    const brake = throttle < 0 ? 4 : 1.6;
    flight.speed += (goalSpeed - flight.speed) * Math.min(1, dt * brake);
    flight.turn += (turn - flight.turn) * Math.min(1, dt * 4);

    fwd.set(-Math.sin(flight.heading), 0, -Math.cos(flight.heading));
    flight.pos.addScaledVector(fwd, flight.speed * dt);

    // soft collisions: slide around buildings
    for (const m of solids) {
      const dx = flight.pos.x - m.pos[0], dz = flight.pos.z - m.pos[2];
      const d = Math.hypot(dx, dz), r = m.radius + 1.2;
      if (d < r && d > 0.001) { flight.pos.x = m.pos[0] + (dx / d) * r; flight.pos.z = m.pos[2] + (dz / d) * r; }
    }
    const lim = NAPKIN / 2 - 4;
    flight.pos.x = THREE.MathUtils.clamp(flight.pos.x, -lim, lim);
    flight.pos.z = THREE.MathUtils.clamp(flight.pos.z, -lim, lim);
    const t = state.clock.elapsedTime;
    flight.pos.y = groundHeight(flight.pos.x, flight.pos.z) + CRUISE + (reduced ? 0 : Math.sin(t * 1.6) * 0.18);

    if (body.current) {
      body.current.position.copy(flight.pos);
      body.current.rotation.set(0, flight.heading, 0);
      body.current.rotateZ(-flight.turn * 0.45);
      body.current.rotateX(flight.speed > 1 ? -0.04 : 0.02 * Math.sin(t));
    }

    // camera: behind and above, looking a little ahead
    const back = 11 + flight.speed * 0.25;
    camGoal.copy(flight.pos).addScaledVector(fwd, -back);
    camGoal.y = flight.pos.y + 5.2;
    lookGoal.copy(flight.pos).addScaledVector(fwd, 5);
    lookGoal.y = flight.pos.y - 0.3;
    if (flight.snapCamera) {
      camera.position.copy(camGoal); look.copy(lookGoal); flight.snapCamera = false;
    } else {
      const a = 1 - Math.exp(-dt * (reduced ? 6 : 2.6));
      camera.position.lerp(camGoal, a);
      look.lerp(lookGoal, a);
    }
    camera.lookAt(look);
    // keep the plane in the part of the screen the info panel does not cover
    const cam = camera as THREE.PerspectiveCamera;
    const w = state.size.width, h = state.size.height;
    const panelOpen = !!document.querySelector(".panel");
    const ox = panelOpen && w > 640 ? Math.min(230, w * 0.16) : 0;
    const oy = panelOpen && w <= 640 ? h * 0.24 : 0;
    const v = cam.view;
    if (!v || Math.abs(v.offsetX - ox) > 1 || Math.abs(v.offsetY - oy) > 1) {
      const cx = v ? v.offsetX + (ox - v.offsetX) * Math.min(1, dt * 5) : ox;
      const cy = v ? v.offsetY + (oy - v.offsetY) * Math.min(1, dt * 5) : oy;
      cam.setViewOffset(w, h, cx, cy, w, h);
    }

    // which place are we at?
    if (++frame.current % 6 === 0) {
      let best: string | null = null, bestD = Infinity;
      for (const p of pois) {
        const d = Math.hypot(flight.pos.x - p.at[0], flight.pos.z - p.at[2]);
        if (d < p.radius && d < bestD) { best = p.id; bestD = d; }
      }
      const moving = flight.speed > 2.5;
      const s = world.get();
      if (best !== lastActive.current || s.moving !== moving) {
        lastActive.current = best;
        world.set({ active: best, moving, ...(best !== s.dismissed ? {} : {}) });
      }
    }
  });

  return (
    <group ref={body}>
      <primitive object={plane} rotation-y={0} scale={1.6} />
      {!reduced && (
        <>
          <Trail width={0.9} length={7} color="#8b5cff" attenuation={(w) => w * w} decay={1.2}>
            <mesh ref={tipL} position={[-0.8, 0.23, 1.1]}><sphereGeometry args={[0.01]} /><meshBasicMaterial visible={false} /></mesh>
          </Trail>
          <Trail width={0.9} length={7} color="#38bdf8" attenuation={(w) => w * w} decay={1.2}>
            <mesh position={[0.8, 0.23, 1.1]}><sphereGeometry args={[0.01]} /><meshBasicMaterial visible={false} /></mesh>
          </Trail>
        </>
      )}
    </group>
  );
}
