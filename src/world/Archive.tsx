import { Billboard, Text } from "@react-three/drei";
import { useMemo } from "react";
import * as THREE from "three";
import { archive } from "../content";
import { HAND_FONT } from "./Ground";
import { ARCHIVE, groundHeight } from "./layout";

// The project archive: one paper tower per year, a block for every project, standing in a ring.
export const ARCHIVE_RING = 9.5;
const PAPERS = ["#f3efe6", "#e9e2d3", "#efe7da", "#e2ddd2"];
const ACCENTS = ["#8b5cff", "#38bdf8", "#f472b6", "#34d399", "#fbbf24", "#a78bfa", "#60a5fa", "#fb7185"];

export function yearAngle(i: number) {
  return (i / archive.length) * Math.PI * 2;
}

export function ArchiveRing() {
  const towers = useMemo(
    () =>
      archive.map((y, i) => {
        const a = yearAngle(i);
        return { year: y.year, count: y.items.length, x: ARCHIVE[0] + Math.cos(a) * ARCHIVE_RING, z: ARCHIVE[2] + Math.sin(a) * ARCHIVE_RING, a, accent: ACCENTS[i % ACCENTS.length] };
      }),
    []
  );
  const block = useMemo(() => new THREE.BoxGeometry(2.2, 1, 2.2), []);
  const base = groundHeight(ARCHIVE[0], ARCHIVE[2]);
  return (
    <group>
      {/* the plaza: a paper disc with a pencil ring */}
      <mesh position={[ARCHIVE[0], base + 0.06, ARCHIVE[2]]} rotation-x={-Math.PI / 2} receiveShadow>
        <circleGeometry args={[ARCHIVE_RING + 3.2, 48]} />
        <meshStandardMaterial color="#f7f4ee" roughness={0.9} />
      </mesh>
      <mesh position={[ARCHIVE[0], base + 0.08, ARCHIVE[2]]} rotation-x={-Math.PI / 2}>
        <ringGeometry args={[ARCHIVE_RING + 3.0, ARCHIVE_RING + 3.2, 64]} />
        <meshBasicMaterial color="#2a2a31" />
      </mesh>
      {towers.map((t, i) => (
        <group key={t.year} position={[t.x, base, t.z]} rotation-y={-t.a}>
          {Array.from({ length: t.count }).map((_, k) => (
            <mesh key={k} geometry={block} position={[0, 0.55 + k * 1.05, 0]} rotation-y={(k % 2 ? 0.12 : -0.08) + i * 0.3} castShadow receiveShadow>
              <meshStandardMaterial color={PAPERS[(k + i) % PAPERS.length]} roughness={0.85} />
            </mesh>
          ))}
          <mesh position={[0, 0.6 + t.count * 1.05, 0]} castShadow>
            <boxGeometry args={[2.4, 0.18, 2.4]} />
            <meshStandardMaterial color={t.accent} emissive={t.accent} emissiveIntensity={0.6} toneMapped={false} />
          </mesh>
          <Billboard position={[0, 1.6 + t.count * 1.05, 0]}>
            <Text font={HAND_FONT} fontSize={1.05} color="#1d1d24" outlineWidth={0.05} outlineColor="#f4f1ea" anchorX="center" anchorY="bottom">{String(t.year)}</Text>
            <Text font={HAND_FONT} fontSize={0.45} color="#55555e" position={[0, -0.15, 0]} anchorX="center" anchorY="top">{t.count} project{t.count > 1 ? "s" : ""}</Text>
          </Billboard>
        </group>
      ))}
    </group>
  );
}
