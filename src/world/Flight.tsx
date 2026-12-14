import { Trail, useGLTF } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { ALT_MAX, ALT_MIN, CRUISE, FLY_RADIUS, groundHeight, models, pois } from "./layout";
import { mountainHeight } from "./Landscape";
import { flight, world } from "./state";

const MAX_SPEED = 16;
const TURN_RATE = 1.9;
const CLIMB_RATE = 5;
const CRASH_SECONDS = 2.6; // crumple ~1.1 s, rest, unfold
const fwd = new THREE.Vector3();
const camGoal = new THREE.Vector3();
const lookGoal = new THREE.Vector3();
const look = new THREE.Vector3();

function useKeys() {
  useEffect(() => {
    const map: Record<string, string> = {
      ArrowUp: "up", KeyW: "up", ArrowDown: "down", KeyS: "down",
      ArrowLeft: "left", KeyA: "left", ArrowRight: "right", KeyD: "right",
      KeyE: "climb", PageUp: "climb", KeyQ: "dive", PageDown: "dive",
    };
    const typing = (e: Event) => {
      const t = e.target as HTMLElement;
      return t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable);
    };
    const down = (e: KeyboardEvent) => {
      if (typing(e) || !map[e.code]) return;
      e.preventDefault();
      flight.keys.add(map[e.code]);
      if (map[e.code] !== "climb" && map[e.code] !== "dive") { flight.target = null; flight.face = null; }
    };
    const up = (e: KeyboardEvent) => { if (map[e.code]) flight.keys.delete(map[e.code]); };
    const blur = () => flight.keys.clear();
    const wheel = (e: WheelEvent) => {
      if ((e.target as HTMLElement)?.closest?.(".panel, .places, .autopilot__menu")) return; // let panels scroll
      flight.alt = THREE.MathUtils.clamp(flight.alt - e.deltaY * 0.01, ALT_MIN, ALT_MAX);
    };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", blur);
    window.addEventListener("wheel", wheel, { passive: true });
    return () => {
      window.removeEventListener("keydown", down); window.removeEventListener("keyup", up);
      window.removeEventListener("blur", blur); window.removeEventListener("wheel", wheel);
    };
  }, []);
}

const solids = models.filter((m) => m.radius > 0);

function paperize(root: THREE.Object3D) {
  root.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh) return;
    m.castShadow = true;
    const name = (m.material as THREE.Material).name || "";
    if (name.startsWith("Graphite")) m.material = new THREE.MeshStandardMaterial({ color: "#151519", roughness: 0.5 });
    else m.material = new THREE.MeshStandardMaterial({ color: "#f6f3ec", roughness: 0.8, side: THREE.DoubleSide });
    if (m.morphTargetInfluences) m.frustumCulled = false;
  });
  return root;
}

export function Flight({ reduced }: { reduced: boolean }) {
  useKeys();
  const { scene } = useGLTF("/models/plane.glb", "/draco/");
  const crashGltf = useGLTF("/models/plane_crash.glb", "/draco/");
  const plane = useMemo(() => paperize(scene.clone(true)), [scene]);
  const crashed = useMemo(() => paperize(crashGltf.scene), [crashGltf.scene]);
  const mixer = useMemo(() => new THREE.AnimationMixer(crashed), [crashed]);
  const crashAction = useMemo(() => {
    const clip = crashGltf.animations[0];
    if (!clip) return null;
    const a = mixer.clipAction(clip);
    a.setLoop(THREE.LoopOnce, 1);
    a.clampWhenFinished = true;
    return a;
  }, [mixer, crashGltf.animations]);

  const body = useRef<THREE.Group>(null);
  const trails = useRef<THREE.Group>(null);
  const { camera } = useThree();
  const lastActive = useRef<string | null>(null);
  const frame = useRef(0);
  const bounce = useRef(new THREE.Vector3());
  const unfolding = useRef(false);

  function crash(away: THREE.Vector3) {
    if (flight.crash > 0) return;
    flight.crash = CRASH_SECONDS;
    flight.target = null;
    flight.face = null;
    flight.speed = 0;
    bounce.current.copy(away).setY(0).normalize().multiplyScalar(7);
    unfolding.current = false;
    if (crashAction) { crashAction.reset(); crashAction.timeScale = 1; crashAction.play(); }
    world.set({ crashes: world.get().crashes + 1 });
  }

  useFrame((state, rawDt) => {
    const dt = Math.min(rawDt, 0.05);
    const k = flight.keys;
    const t = state.clock.elapsedTime;
    mixer.update(dt);

    if (k.has("climb")) flight.alt = Math.min(ALT_MAX, flight.alt + CLIMB_RATE * dt);
    if (k.has("dive")) flight.alt = Math.max(ALT_MIN, flight.alt - CLIMB_RATE * dt);

    let turn = 0;
    let throttle = 0;
    if (flight.crash > 0) {
      // crumpled: tumble back from what we hit, then unfold and carry on
      flight.crash -= dt;
      flight.pos.addScaledVector(bounce.current, dt);
      bounce.current.multiplyScalar(1 - Math.min(1, dt * 2.5));
      if (flight.crash < 0.9 && !unfolding.current && crashAction) {
        unfolding.current = true;
        crashAction.paused = false;
        crashAction.timeScale = -1.6;
        crashAction.play();
      }
      if (flight.crash <= 0) { flight.crash = 0; flight.speed = 0; }
    } else if (flight.launch > 0) {
      // message sent: the plane takes off from the pad, circles up, and comes back down
      flight.launch -= dt;
      throttle = 0.8;
      turn = 0.55;
      flight.alt = flight.launch > 1.5 ? Math.min(ALT_MAX * 1.4, flight.alt + 7 * dt) : flight.alt + (CRUISE - flight.alt) * Math.min(1, dt * 2);
      if (flight.launch <= 0) { flight.launch = 0; flight.alt = CRUISE; }
    } else if (k.has("up") || k.has("down") || k.has("left") || k.has("right")) {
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
      // autopilot flies at a comfortable height and never into a slope
      const want_alt = Math.max(CRUISE, mountainHeight(flight.pos.x, flight.pos.z) + 3);
      flight.alt += (want_alt - flight.alt) * Math.min(1, dt * 1.5);
    } else if (flight.face) {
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
    if (flight.crash <= 0) flight.speed += (goalSpeed - flight.speed) * Math.min(1, dt * brake);
    flight.turn += (turn - flight.turn) * Math.min(1, dt * 4);

    fwd.set(-Math.sin(flight.heading), 0, -Math.cos(flight.heading));
    flight.pos.addScaledVector(fwd, flight.speed * dt);

    // crashes: buildings on the napkin (when low enough to hit them) and mountain slopes
    const manual = !flight.target && flight.launch <= 0;
    if (flight.crash <= 0 && manual && flight.speed > 4) {
      for (const m of solids) {
        const dx = flight.pos.x - m.pos[0], dz = flight.pos.z - m.pos[2];
        if (Math.hypot(dx, dz) < m.radius + 1.4 && flight.alt < 9) { crash(new THREE.Vector3(dx, 0, dz)); break; }
      }
      if (flight.crash <= 0 && mountainHeight(flight.pos.x, flight.pos.z) > flight.alt + 0.5) crash(fwd.clone().negate());
    }
    if (flight.crash <= 0) {
      // slow or on autopilot: slide around things instead of crashing
      for (const m of solids) {
        const dx = flight.pos.x - m.pos[0], dz = flight.pos.z - m.pos[2];
        const d = Math.hypot(dx, dz), r = m.radius + 1.2;
        if (d < r && d > 0.001 && flight.alt < 9) { flight.pos.x = m.pos[0] + (dx / d) * r; flight.pos.z = m.pos[2] + (dz / d) * r; }
      }
      const mh = mountainHeight(flight.pos.x, flight.pos.z);
      if (mh > flight.alt) flight.alt = Math.min(ALT_MAX * 3, mh + 0.6);
    }
    // the edge of the world turns you gently back toward the napkin
    const fromCentre = Math.hypot(flight.pos.x, flight.pos.z);
    if (fromCentre > FLY_RADIUS) {
      flight.pos.x *= FLY_RADIUS / fromCentre;
      flight.pos.z *= FLY_RADIUS / fromCentre;
      const home = Math.atan2(flight.pos.x, flight.pos.z);
      let diff = home - flight.heading;
      diff = Math.atan2(Math.sin(diff), Math.cos(diff));
      flight.heading += diff * Math.min(1, dt * 1.2);
      if (!world.get().edge) { world.set({ edge: true }); setTimeout(() => world.set({ edge: false }), 3500); }
    }

    const ground = groundHeight(flight.pos.x, flight.pos.z);
    const floor = flight.crash > 0 ? Math.max(ground, mountainHeight(flight.pos.x, flight.pos.z)) + 0.6 : ground + flight.alt;
    const bob = reduced || flight.crash > 0 ? 0 : Math.sin(t * 1.6) * 0.18;
    flight.pos.y += (floor + bob - flight.pos.y) * Math.min(1, dt * 6);

    const isCrashed = flight.crash > 0;
    plane.visible = !isCrashed;
    crashed.visible = isCrashed;
    if (trails.current) trails.current.visible = !isCrashed;
    if (body.current) {
      body.current.position.copy(flight.pos);
      body.current.rotation.set(0, flight.heading, 0);
      if (isCrashed) {
        const f = Math.min(1, Math.max(0, flight.crash - 0.9));
        body.current.rotateX(Math.sin(t * 9) * 0.35 * f);
        body.current.rotateZ(Math.cos(t * 7) * 0.4 * f);
      } else {
        body.current.rotateZ(-flight.turn * 0.45);
        const pitch = k.has("climb") || flight.launch > 1.5 ? 0.22 : k.has("dive") ? -0.22 : flight.speed > 1 ? -0.04 : 0.02 * Math.sin(t);
        body.current.rotateX(pitch);
      }
    }

    // camera: behind and above; pulls back as you climb so higher means a wider view
    const altExtra = Math.max(0, flight.alt - CRUISE);
    const back = 11 + flight.speed * 0.25 + altExtra * 0.9;
    camGoal.copy(flight.pos).addScaledVector(fwd, -back);
    camGoal.y = flight.pos.y + 5.2 + altExtra * 0.5;
    lookGoal.copy(flight.pos).addScaledVector(fwd, 5);
    lookGoal.y = flight.pos.y - 0.3;
    if (flight.snapCamera) {
      camera.position.copy(camGoal); look.copy(lookGoal); flight.snapCamera = false;
    } else {
      const a = 1 - Math.exp(-dt * (reduced ? 6 : 2.6));
      camera.position.lerp(camGoal, a);
      look.lerp(lookGoal, a);
    }
    const camFloor = Math.max(groundHeight(camera.position.x, camera.position.z) + 1, mountainHeight(camera.position.x, camera.position.z) + 1.5);
    if (camera.position.y < camFloor) camera.position.y = camFloor;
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
      if (flight.launch > 0) best = world.get().active;
      const moving = flight.speed > 2.5;
      const s = world.get();
      if (best !== lastActive.current || s.moving !== moving) {
        lastActive.current = best;
        world.set({ active: best, moving });
      }
    }
  });

  return (
    <group ref={body}>
      <primitive object={plane} scale={1.6} />
      <primitive object={crashed} scale={1.6} />
      {!reduced && (
        <group ref={trails}>
          <Trail width={0.9} length={7} color="#8b5cff" attenuation={(w) => w * w} decay={1.2}>
            <mesh position={[-0.8, 0.23, 1.1]}><sphereGeometry args={[0.01]} /><meshBasicMaterial visible={false} /></mesh>
          </Trail>
          <Trail width={0.9} length={7} color="#38bdf8" attenuation={(w) => w * w} decay={1.2}>
            <mesh position={[0.8, 0.23, 1.1]}><sphereGeometry args={[0.01]} /><meshBasicMaterial visible={false} /></mesh>
          </Trail>
        </group>
      )}
    </group>
  );
}
