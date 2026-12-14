import { Billboard, Text, useGLTF } from "@react-three/drei";
import { services } from "../content";
import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { HAND_FONT } from "./Ground";
import { groundHeight, Model, models, signs } from "./layout";
import { flight, world } from "./state";

const DRACO = "/draco/";
const BUILD_DISTANCE = 34;
const SKETCH = new THREE.Color("#2a2a31");

function styleMaterial(src: THREE.Material): THREE.Material {
  const m = src as THREE.MeshStandardMaterial;
  const name = src.name || "";
  if (name.startsWith("Glow") || (m.emissive && m.emissive.getHex() !== 0 && m.emissiveIntensity > 0.5)) {
    const c = m.emissive && m.emissive.getHex() !== 0 ? m.emissive.clone() : m.color.clone();
    return new THREE.MeshStandardMaterial({ name, color: "#000", emissive: c, emissiveIntensity: 3.2, toneMapped: false });
  }
  if (name.startsWith("Glass") || name === "Glass") {
    return new THREE.MeshPhysicalMaterial({ name, color: "#eef2ff", roughness: 0.04, metalness: 0, transmission: 1, thickness: 0.6, ior: 1.45, transparent: true, opacity: 0.35 });
  }
  if (name.startsWith("Paper") || name.startsWith("Napkin")) {
    return new THREE.MeshStandardMaterial({ name, color: "#f1ede4", roughness: 0.88 });
  }
  const c = m.clone();
  if ((c as THREE.MeshStandardMaterial).metalness > 0.5) (c as THREE.MeshStandardMaterial).envMapIntensity = 1.2;
  return c;
}

type Prepared = { root: THREE.Group; mats: THREE.Material[]; lines: THREE.LineBasicMaterial };

function prepare(scene: THREE.Group): Prepared {
  const root = scene.clone(true);
  // the NITI pediment was modelled side-on and reads as a stray fin; the dome carries the silhouette
  const ped = root.getObjectByName("Cone003") ?? root.getObjectByName("Cone.003");
  if (ped && root.getObjectByName("Entablature")) ped.visible = false;
  const mats: THREE.Material[] = [];
  const lines = new THREE.LineBasicMaterial({ color: SKETCH, transparent: true, opacity: 1 });
  const cache = new Map<THREE.Material, THREE.Material>();
  root.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh) return;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    const list = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    const styled = list.map((m) => {
      if (!cache.has(m)) { const s = styleMaterial(m); cache.set(m, s); mats.push(s); }
      return cache.get(m)!;
    });
    mesh.material = Array.isArray(mesh.material) ? styled : styled[0];
    const pos = mesh.geometry.attributes.position;
    if (pos && pos.count < 6000) {
      const edges = new THREE.LineSegments(new THREE.EdgesGeometry(mesh.geometry, 28), lines);
      edges.raycast = () => {};
      mesh.add(edges);
    }
  });
  return { root, mats, lines };
}

function setBuilt(p: Prepared, t: number) {
  const solid = t > 0.995;
  for (const m of p.mats) {
    const sm = m as THREE.MeshStandardMaterial & { _baseOpacity?: number };
    if (sm._baseOpacity === undefined) sm._baseOpacity = sm.opacity;
    const isGlass = m.name.startsWith("Glass");
    sm.transparent = isGlass || !solid;
    sm.opacity = (sm._baseOpacity ?? 1) * t;
    sm.depthWrite = solid && !isGlass;
  }
  p.lines.opacity = 0.9 - 0.75 * t;
  p.lines.visible = t < 0.999;
}

// names that float above places, so you can tell what is what from a distance
const LABELS: Record<string, { text: string; y: number }> = {
  ...Object.fromEntries(services.map((s) => [s.id, { text: s.name, y: 7.5 }])),
  core: { text: "AI Core · all services", y: 14 },
  niti: { text: "NITI Aayog", y: 12 },
  dassault: { text: "Dassault Systèmes", y: 21 },
  gladminds: { text: "Gladminds", y: 11 },
  library: { text: "Open source", y: 12 },
  hangar: { text: "Selected work", y: 11 },
  launch: { text: "Launch pad · say hello", y: 6 },
};

function Place({ model }: { model: Model }) {
  const { scene } = useGLTF(model.url, DRACO);
  const prepared = useMemo(() => prepare(scene as THREE.Group), [scene]);
  const progress = useRef(model.alwaysBuilt ? 1 : 0);
  const group = useRef<THREE.Group>(null);
  const labelRef = useRef<THREE.Group>(null);
  const y = useMemo(() => groundHeight(model.pos[0], model.pos[2]) - 0.05, [model]);
  useMemo(() => setBuilt(prepared, progress.current), [prepared]);
  useFrame((state, dt) => {
    const s = world.get();
    if (labelRef.current) {
      // names help from a distance; up close the panel says it, so the label steps aside
      const d = Math.hypot(flight.pos.x - model.pos[0], flight.pos.z - model.pos[2]);
      labelRef.current.visible = d > 20 && d < 120;
    }
    const isBuilt = model.alwaysBuilt || s.built.includes(model.id);
    if (!isBuilt) {
      const d = Math.hypot(flight.pos.x - model.pos[0], flight.pos.z - model.pos[2]);
      if (d < BUILD_DISTANCE) world.set((w) => ({ built: [...w.built, model.id] }));
    }
    const target = isBuilt ? 1 : 0;
    if (Math.abs(progress.current - target) > 0.001) {
      progress.current += (target - progress.current) * Math.min(1, dt * 1.4);
      if (Math.abs(progress.current - target) < 0.004) progress.current = target;
      setBuilt(prepared, progress.current);
    }
    if (model.id === "core" && group.current) {
      // the AI Core's rings and network turn slowly
      group.current.children[0]?.traverse((o) => {
        if (o.name.startsWith("Torus") || o.name.startsWith("Synapses")) o.rotation.y += dt * 0.12;
      });
      group.current.position.y = y + Math.sin(state.clock.elapsedTime * 0.8) * 0.0;
    }
  });
  const label = LABELS[model.id];
  return (
    <group ref={group} position={[model.pos[0], y, model.pos[2]]} rotation-y={model.rotY ?? 0} scale={model.scale ?? 1}>
      <primitive object={prepared.root} />
      {label && (
        <Billboard ref={labelRef} position={[0, label.y, 0]}>
          <Text font={HAND_FONT} fontSize={1.25} color="#1d1d24" outlineWidth={0.06} outlineColor="#f4f1ea" anchorX="center" anchorY="bottom">{label.text}</Text>
        </Billboard>
      )}
    </group>
  );
}

function Signs() {
  const { scene } = useGLTF("/models/sign.glb", DRACO);
  return (
    <>
      {signs.map((s) => {
        const root = scene.clone(true);
        root.traverse((o) => {
          const m = o as THREE.Mesh;
          if (m.isMesh) { m.castShadow = true; m.material = new THREE.MeshStandardMaterial({ color: "#f4f1ea", roughness: 0.85, side: THREE.DoubleSide }); }
        });
        const tilt = Math.atan2(1.6, 0.7);
        return (
          <group key={s.title} position={[s.pos[0], groundHeight(s.pos[0], s.pos[2]), s.pos[2]]} rotation-y={s.rotY}>
            <primitive object={root} />
            <group position={[0, 0.82, 0.36]} rotation-x={-(Math.PI / 2 - tilt)}>
              <Text font={HAND_FONT} fontSize={0.62} color="#1f1f26" position={[0, 0.18, 0.02]} anchorX="center" anchorY="middle">{s.title}</Text>
              <Text font={HAND_FONT} fontSize={0.3} color="#55555e" position={[0, -0.42, 0.02]} anchorX="center" anchorY="middle">{s.sub} →</Text>
            </group>
          </group>
        );
      })}
    </>
  );
}

export function Places() {
  return (
    <>
      {models.map((m) => <Place key={m.id} model={m} />)}
      <Signs />
    </>
  );
}

models.forEach((m) => useGLTF.preload(m.url, DRACO));
useGLTF.preload("/models/sign.glb", DRACO);
useGLTF.preload("/models/plane.glb", DRACO);
