import { Line, Text } from "@react-three/drei";
import { ThreeEvent, useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { profile } from "../content";
import { flight } from "./state";
import { CORE_POS, groundHeight, groundLabels, NAPKIN, roads, Vec, workshopPos, openPlot } from "./layout";

const GRAPHITE = "#2a2a31";
export const HAND_FONT = "/fonts/caveat-latin-600-normal.woff";
export const UI_FONT = "/fonts/inter-latin-600-normal.woff";

function rng(seed: number) {
  return () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
}

function napkinTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 512;
  const g = c.getContext("2d")!;
  g.fillStyle = "#808080"; g.fillRect(0, 0, 512, 512);
  // quilted diamonds, embossed
  g.strokeStyle = "#9a9a9a"; g.lineWidth = 6;
  for (let i = -512; i < 1024; i += 64) {
    g.beginPath(); g.moveTo(i, 0); g.lineTo(i + 512, 512); g.stroke();
    g.beginPath(); g.moveTo(i, 512); g.lineTo(i + 512, 0); g.stroke();
  }
  const r = rng(7);
  for (let i = 0; i < 9000; i++) { // paper fibres
    g.fillStyle = `rgba(${r() > 0.5 ? 255 : 0},${r() > 0.5 ? 255 : 0},128,0.05)`;
    g.fillRect(r() * 512, r() * 512, 1 + r() * 3, 1);
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(26, 26);
  t.anisotropy = 8;
  return t;
}

function woodTexture() {
  const c = document.createElement("canvas");
  c.width = 1024; c.height = 256;
  const g = c.getContext("2d")!;
  const r = rng(3);
  for (let y = 0; y < 256; y++) {
    const v = 0.5 + 0.5 * Math.sin(y * 0.09 + Math.sin(y * 0.013) * 6);
    const l = 14 + v * 12 + r() * 3;
    g.fillStyle = `hsl(22, 45%, ${l}%)`;
    g.fillRect(0, y, 1024, 1);
  }
  for (let i = 0; i < 400; i++) {
    g.strokeStyle = `rgba(20,8,2,${0.05 + r() * 0.12})`;
    g.beginPath(); const y = r() * 256; g.moveTo(0, y);
    for (let x = 0; x <= 1024; x += 64) g.lineTo(x, y + Math.sin(x * 0.01 + i) * 3);
    g.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(3, 12);
  t.anisotropy = 8;
  return t;
}

function Napkin({ onPick }: { onPick: (p: THREE.Vector3) => void }) {
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(NAPKIN, NAPKIN, 220, 220);
    g.rotateX(-Math.PI / 2);
    const pos = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) pos.setY(i, groundHeight(pos.getX(i), pos.getZ(i)));
    g.computeVertexNormals();
    return g;
  }, []);
  const bump = useMemo(napkinTexture, []);
  const down = useRef<[number, number] | null>(null);
  return (
    <mesh
      geometry={geo}
      receiveShadow
      onPointerDown={(e: ThreeEvent<PointerEvent>) => { down.current = [e.clientX, e.clientY]; }}
      onPointerUp={(e: ThreeEvent<PointerEvent>) => {
        if (!down.current) return;
        const moved = Math.hypot(e.clientX - down.current[0], e.clientY - down.current[1]);
        down.current = null;
        if (moved < 8) onPick(e.point.clone());
      }}
    >
      <meshStandardMaterial color="#efece6" roughness={0.95} bumpMap={bump} bumpScale={1.4} />
    </mesh>
  );
}

function Desk() {
  const tex = useMemo(woodTexture, []);
  return (
    <mesh rotation-x={-Math.PI / 2} position-y={-0.06} receiveShadow>
      <planeGeometry args={[900, 900]} />
      <meshPhysicalMaterial map={tex} roughness={0.38} clearcoat={0.6} clearcoatRoughness={0.12} />
    </mesh>
  );
}

const lift = (p: Vec, h = 0.05): [number, number, number] => [p[0], groundHeight(p[0], p[2]) + h, p[2]];

function smoothPath(pts: Vec[], n = 80): Vec[] {
  const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)));
  return curve.getPoints(n).map((v) => [v.x, 0, v.z]);
}

function offsetPath(pts: Vec[], d: number): Vec[] {
  return pts.map((p, i) => {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
    const dx = b[0] - a[0], dz = b[2] - a[2], l = Math.hypot(dx, dz) || 1;
    return [p[0] - (dz / l) * d, 0, p[2] + (dx / l) * d];
  });
}

function Pencil({ pts, width = 0.09, dashed = false, color = GRAPHITE }: { pts: Vec[]; width?: number; dashed?: boolean; color?: string }) {
  const r = useMemo(() => rng(pts.length * 13 + Math.round(pts[0][0] * 7)), [pts]);
  const points = useMemo(() => pts.map((p) => lift([p[0] + (r() - 0.5) * 0.025, 0, p[2] + (r() - 0.5) * 0.025])), [pts, r]);
  return <Line points={points} color={color} lineWidth={width} worldUnits dashed={dashed} dashSize={1.2} gapSize={1.1} transparent opacity={0.85} />;
}

function Roads() {
  return (
    <>
      {roads.map((r, i) => {
        const mid = smoothPath(r);
        return (
          <group key={i}>
            <Pencil pts={offsetPath(mid, 1.3)} />
            <Pencil pts={offsetPath(mid, -1.3)} />
            <Pencil pts={mid} dashed width={0.08} />
          </group>
        );
      })}
    </>
  );
}

function Streams() {
  // glowing data streams from each workshop into the AI Core; dashes flow inward
  const refs = useRef<any[]>([]);
  useFrame((_, dt) => refs.current.forEach((l) => { if (l?.material) l.material.dashOffset += dt * 2.2; }));
  const all = [...workshopPos, openPlot];
  return (
    <>
      {all.map((w, i) => {
        const pts: Vec[] = [];
        for (let k = 0; k <= 24; k++) {
          const t = k / 24;
          const x = w[0] + (CORE_POS[0] - w[0]) * t, z = w[2] + (CORE_POS[2] - w[2]) * t;
          const wob = Math.sin(t * Math.PI) * 0.8 * (i % 2 ? 1 : -1);
          pts.push([x + wob * 0.3, 0, z - wob * 0.3]);
        }
        const trimmed = pts.slice(4, 21);
        return (
          <group key={i}>
            <Line ref={(l: any) => (refs.current[i] = l)} points={trimmed.map((p) => lift(p, 0.09))} color={i === 6 ? "#9aa3b8" : "#8b5cff"}
              lineWidth={0.22} worldUnits dashed dashSize={0.7} gapSize={0.9} toneMapped={false} />
            <Pencil pts={offsetPath(trimmed, 0.6)} width={0.05} />
            <Pencil pts={offsetPath(trimmed, -0.6)} width={0.05} />
          </group>
        );
      })}
    </>
  );
}

function SpawnRing() {
  const pts = useMemo(() => {
    const out: Vec[] = [];
    for (let i = 0; i <= 80; i++) { const a = (i / 80) * Math.PI * 2.08; out.push([Math.cos(a) * 3.6, 0, 11 + Math.sin(a) * 3.6]); }
    return out;
  }, []);
  return <Pencil pts={pts} width={0.11} />;
}

function GroundText({ text, pos, rot = 0, size = 2, font = HAND_FONT, color = GRAPHITE }: { text: string; pos: Vec; rot?: number; size?: number; font?: string; color?: string }) {
  return (
    <Text font={font} fontSize={size} color={color} position={lift(pos, 0.42)} rotation={[-Math.PI / 2, 0, rot]}
      anchorX="center" anchorY="middle" maxWidth={60} textAlign="center" fillOpacity={0.9}>
      {text}
    </Text>
  );
}

export function Ground({ onPick }: { onPick: (p: THREE.Vector3) => void }) {
  return (
    <group>
      <Desk />
      <Napkin onPick={onPick} />
      <Roads />
      <Streams />
      <SpawnRing />
      <GroundText text={"From napkin sketch\nto running in production."} pos={[0, 0, 1.6]} size={1.9} />
      <Pencil pts={smoothPath([[-10, 0, 4.2], [0, 0, 4.6], [10, 0, 4.1]], 30)} width={0.14} />
      <GroundText text={`${profile.name} · ${profile.role}`} pos={[0, 0, 5.6]} size={0.75} font={UI_FONT} color="#55555e" />
      {groundLabels.map((g) => <GroundText key={g.text} text={g.text} pos={g.pos} rot={g.rot} size={g.size} />)}
    </group>
  );
}

export function useFollowShadow(light: React.RefObject<THREE.DirectionalLight | null>) {
  useFrame(() => {
    const l = light.current;
    if (!l) return;
    const p = flight.pos;
    l.position.set(p.x + 30, 45, p.z + 20);
    l.target.position.set(p.x, 0, p.z);
    l.target.updateMatrixWorld();
  });
}
