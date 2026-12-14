import { Line, useGLTF } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { FLY_RADIUS, groundHeight, models, NAPKIN } from "./layout";

// Everything outside the napkin: an endless paper landscape, folded-paper mountains, trees and clouds.
// Mountains near the napkin can be flown around (and crashed into); the far ranges are scenery.

const DRACO = "/draco/";

function rng(seed: number) {
  return () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
}

export type Peak = { x: number; z: number; r: number; h: number; kind: number; rot: number; far: boolean };

// Mountains are placed once, deterministically, so the crash test and the visuals agree.
export const peaks: Peak[] = (() => {
  const r = rng(42);
  const out: Peak[] = [];
  // scenic mountains in the free-flight valleys, leaving gaps so you can fly out between them
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2 + (r() - 0.5) * 0.25;
    const d = 150 + r() * 60;
    const px = Math.cos(a) * d, pz = Math.sin(a) * d;
    if (Math.abs(px) < 55 && pz > 80) { r(); r(); r(); continue; } // keep the race course valley open
    out.push({ x: Math.cos(a) * d, z: Math.sin(a) * d, r: 22 + r() * 14, h: 26 + r() * 22, kind: i % 3, rot: r() * 6.28, far: false });
  }
  // small hills on the empty south half of the napkin, so the start is not a blank page
  for (const [x, z, rr, h] of [[-58, 52, 11, 7], [-70, 70, 9, 5], [62, 58, 12, 8], [48, 76, 8, 5], [-34, 74, 7, 4.5], [72, 30, 8, 5]] as const) {
    out.push({ x, z, r: rr, h, kind: out.length % 3, rot: r() * 6.28, far: false });
  }
  // the big ranges on the horizon
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * Math.PI * 2 + (r() - 0.5) * 0.15;
    const d = 330 + r() * 160;
    out.push({ x: Math.cos(a) * d, z: Math.sin(a) * d, r: 70 + r() * 50, h: 80 + r() * 90, kind: (i + 1) % 3, rot: r() * 6.28, far: true });
  }
  return out;
})();

// Height of the mountain surface at (x, z), used to crash the plane into slopes.
export function mountainHeight(x: number, z: number) {
  let h = 0;
  for (const p of peaks) {
    if (p.far) continue;
    const d = Math.hypot(x - p.x, z - p.z) / p.r;
    if (d < 1) h = Math.max(h, p.h * (1 - d) ** 1.25 * 0.92);
  }
  return h;
}

function paperTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const g = c.getContext("2d")!;
  g.fillStyle = "#808080"; g.fillRect(0, 0, 256, 256);
  const r = rng(9);
  for (let i = 0; i < 5000; i++) {
    g.fillStyle = `rgba(${r() > 0.5 ? 255 : 0},${r() > 0.5 ? 255 : 0},128,0.06)`;
    g.fillRect(r() * 256, r() * 256, 1 + r() * 4, 1);
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(160, 160);
  t.anisotropy = 8;
  return t;
}

function Sky() {
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        fog: false,
        uniforms: { top: { value: new THREE.Color("#7fa6d9") }, mid: { value: new THREE.Color("#c9d9ee") }, low: { value: new THREE.Color("#ece5d8") } },
        vertexShader: "varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }",
        fragmentShader:
          "uniform vec3 top; uniform vec3 mid; uniform vec3 low; varying vec3 vP; void main(){ float h = vP.y; vec3 c = h > 0.0 ? mix(mid, top, smoothstep(0.02, 0.55, h)) : low; c = mix(low, c, smoothstep(-0.02, 0.08, h)); gl_FragColor = vec4(c, 1.); }",
      }),
    []
  );
  const ref = useRef<THREE.Mesh>(null);
  useFrame(({ camera }) => ref.current?.position.copy(camera.position));
  return (
    <mesh ref={ref} material={mat} renderOrder={-1} frustumCulled={false}>
      <sphereGeometry args={[1500, 32, 16]} />
    </mesh>
  );
}

function Plain() {
  const bump = useMemo(paperTexture, []);
  return (
    <mesh rotation-x={-Math.PI / 2} position-y={-0.08} receiveShadow>
      <circleGeometry args={[1450, 96]} />
      <meshStandardMaterial color="#e3ddd0" roughness={0.95} bumpMap={bump} bumpScale={0.8} />
    </mesh>
  );
}

// Turn a small GLTF into instanced meshes, one per part, so hundreds of copies cost a few draw calls.
function useInstanced(url: string, mats: (m: THREE.Material) => THREE.Material) {
  const { scene } = useGLTF(url, DRACO);
  return useMemo(() => {
    scene.updateMatrixWorld(true);
    const parts: { geo: THREE.BufferGeometry; mat: THREE.Material; local: THREE.Matrix4 }[] = [];
    scene.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.isMesh) parts.push({ geo: m.geometry, mat: mats(m.material as THREE.Material), local: m.matrixWorld.clone() });
    });
    return parts;
  }, [scene, mats]);
}

function Instances({ url, matrices, mats, shadows = true }: { url: string; matrices: THREE.Matrix4[]; mats: (m: THREE.Material) => THREE.Material; shadows?: boolean }) {
  const parts = useInstanced(url, mats);
  const meshes = useMemo(
    () =>
      parts.map((p) => {
        const im = new THREE.InstancedMesh(p.geo, p.mat, matrices.length);
        const tmp = new THREE.Matrix4();
        matrices.forEach((m, i) => im.setMatrixAt(i, tmp.multiplyMatrices(m, p.local)));
        im.castShadow = shadows;
        im.receiveShadow = true;
        im.instanceMatrix.needsUpdate = true;
        im.computeBoundingSphere();
        return im;
      }),
    [parts, matrices, shadows]
  );
  return <>{meshes.map((m, i) => <primitive key={i} object={m} />)}</>;
}

const paperMat = (m: THREE.Material) => {
  const s = m as THREE.MeshStandardMaterial;
  return new THREE.MeshStandardMaterial({ color: s.color, roughness: 0.92, flatShading: true });
};
const cloudMat = () => new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 1, emissive: "#dfe6f5", emissiveIntensity: 0.35, transparent: true, opacity: 0.95 });

function Mountains() {
  const byKind = useMemo(() => {
    const kinds: THREE.Matrix4[][] = [[], [], []];
    for (const p of peaks) {
      const m = new THREE.Matrix4().compose(
        new THREE.Vector3(p.x, -0.1, p.z),
        new THREE.Quaternion().setFromEuler(new THREE.Euler(0, p.rot, 0)),
        new THREE.Vector3(p.r, p.h, p.r)
      );
      kinds[p.kind].push(m);
    }
    return kinds;
  }, []);
  return (
    <>
      {["a", "b", "c"].map((k, i) => (
        <Instances key={k} url={`/models/mountain_${k}.glb`} matrices={byKind[i]} mats={paperMat} />
      ))}
    </>
  );
}

function Trees() {
  const [pines, rounds] = useMemo(() => {
    const r = rng(7);
    const a: THREE.Matrix4[] = [], b: THREE.Matrix4[] = [];
    let tries = 0;
    while (a.length + b.length < 220 && tries++ < 4000) {
      // groves: pick a centre, then scatter around it
      const ang = r() * Math.PI * 2, dist = NAPKIN / 2 + 10 + r() * (FLY_RADIUS - NAPKIN / 2 + 40);
      const cx = Math.cos(ang) * dist, cz = Math.sin(ang) * dist;
      const n = 3 + Math.floor(r() * 7);
      for (let k = 0; k < n; k++) {
        const x = cx + (r() - 0.5) * 22, z = cz + (r() - 0.5) * 22;
        if (Math.max(Math.abs(x), Math.abs(z)) < NAPKIN / 2 + 6) continue;
        if (Math.abs(x) < 30 && z > 80) continue; // race course valley
        if (mountainHeight(x, z) > 2) continue;
        const s = 1.4 + r() * 1.6;
        const m = new THREE.Matrix4().compose(new THREE.Vector3(x, 0, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, r() * 6.28, 0)), new THREE.Vector3(s, s * (0.9 + r() * 0.4), s));
        (r() > 0.4 ? a : b).push(m);
      }
    }
    // groves on the napkin's empty south half and east edge
    const groves: [number, number, number][] = [[-40, 40, 9], [-22, 58, 7], [30, 42, 9], [40, 62, 8], [-62, 30, 7], [70, 8, 6], [-75, 5, 6], [24, 22, 5], [-24, 24, 5], [60, -78, 7], [-78, -40, 6]];
    for (const [gx, gz, n] of groves) {
      for (let k = 0; k < n; k++) {
        const x = gx + (r() - 0.5) * 14, z = gz + (r() - 0.5) * 14;
        if (Math.abs(x) < 9 && z > 0) continue; // race lane and start
        const s = 1.1 + r() * 1.1;
        const m = new THREE.Matrix4().compose(new THREE.Vector3(x, groundHeight(x, z) - 0.05, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, r() * 6.28, 0)), new THREE.Vector3(s, s, s));
        (r() > 0.45 ? a : b).push(m);
      }
    }
    return [a, b];
  }, []);
  return (
    <>
      <Instances url="/models/tree_pine.glb" matrices={pines} mats={paperMat} />
      <Instances url="/models/tree_round.glb" matrices={rounds} mats={paperMat} />
    </>
  );
}

function Clouds() {
  const group = useRef<THREE.Group>(null);
  const [a, b] = useMemo(() => {
    const r = rng(19);
    const out: THREE.Matrix4[][] = [[], []];
    for (let i = 0; i < 46; i++) {
      const ang = r() * Math.PI * 2, d = 40 + r() * 520;
      const low = i < 12; // a few drift low enough to fly through
      const y = low ? 10 + r() * 6 : 26 + r() * 50;
      const s = (low ? 1.4 : 2.2) + r() * (low ? 1 : 3.5);
      out[i % 2].push(new THREE.Matrix4().compose(new THREE.Vector3(Math.cos(ang) * d, y, Math.sin(ang) * d), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, r() * 6.28, 0)), new THREE.Vector3(s, s * 0.8, s)));
    }
    return out;
  }, []);
  useFrame((_, dt) => {
    if (group.current) group.current.position.x = ((group.current.position.x + dt * 0.8 + 120) % 240) - 120;
  });
  return (
    <group ref={group}>
      <Instances url="/models/cloud_a.glb" matrices={a} mats={cloudMat} shadows={false} />
      <Instances url="/models/cloud_b.glb" matrices={b} mats={cloudMat} shadows={false} />
    </group>
  );
}

// Where you can crash: a red pencil ring round every building, and flags along the edge of the map.
function Zones() {
  const rings = useMemo(
    () =>
      models.filter((m) => m.radius > 0 && !m.alwaysBuilt).map((m) => {
        const r = m.radius + 1.4;
        const pts: [number, number, number][] = [];
        for (let i = 0; i <= 64; i++) {
          const a = (i / 64) * Math.PI * 2;
          const x = m.pos[0] + Math.cos(a) * r, z = m.pos[2] + Math.sin(a) * r;
          pts.push([x, groundHeight(x, z) + 0.07, z]);
        }
        return pts;
      }),
    []
  );
  const edge = useMemo(() => {
    const pts: [number, number, number][] = [];
    for (let i = 0; i <= 256; i++) {
      const a = (i / 256) * Math.PI * 2;
      pts.push([Math.cos(a) * FLY_RADIUS, 0.05, Math.sin(a) * FLY_RADIUS]);
    }
    return pts;
  }, []);
  const flags = useMemo(() => Array.from({ length: 64 }, (_, i) => (i / 64) * Math.PI * 2), []);
  return (
    <>
      {rings.map((pts, i) => (
        <Line key={i} points={pts} color="#d9480f" lineWidth={0.12} worldUnits dashed dashSize={0.7} gapSize={0.5} transparent opacity={0.75} />
      ))}
      <Line points={edge} color="#d9480f" lineWidth={0.6} worldUnits dashed dashSize={4} gapSize={3} />
      {flags.map((a) => (
        <group key={a} position={[Math.cos(a) * FLY_RADIUS, 0, Math.sin(a) * FLY_RADIUS]} rotation-y={-a}>
          <mesh position={[0, 3, 0]} castShadow><cylinderGeometry args={[0.12, 0.12, 6, 6]} /><meshStandardMaterial color="#3a3a42" /></mesh>
          <mesh position={[0, 5.2, 0.9]}><boxGeometry args={[0.05, 1.2, 1.8]} /><meshStandardMaterial color="#e8590c" roughness={0.8} /></mesh>
        </group>
      ))}
    </>
  );
}

export function Landscape() {
  return (
    <>
      <Sky />
      <Plain />
      <Mountains />
      <Trees />
      <Clouds />
      <Zones />
    </>
  );
}

["mountain_a", "mountain_b", "mountain_c", "tree_pine", "tree_round", "cloud_a", "cloud_b", "plane_crash"].forEach((n) => useGLTF.preload(`/models/${n}.glb`, DRACO));
