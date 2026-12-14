import { AdaptiveDpr, Environment, Lightformer, PerformanceMonitor, useProgress } from "@react-three/drei";
import { Canvas } from "@react-three/fiber";
import { Bloom, EffectComposer, Vignette } from "@react-three/postprocessing";
import { Suspense, useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { Flight } from "./Flight";
import { Ground, useFollowShadow } from "./Ground";
import { Places } from "./Places";
import { Landscape } from "./Landscape";
import { ArchiveRing } from "./Archive";
import { RaceCourse } from "./Race";
import { flight, flyToPoint, world } from "./state";

function Sun() {
  const light = useRef<THREE.DirectionalLight>(null);
  useFollowShadow(light);
  return (
    <directionalLight ref={light} intensity={2.6} color="#fff1df" castShadow
      shadow-mapSize={[2048, 2048]} shadow-bias={-0.0004} shadow-normalBias={0.04}
      shadow-camera-left={-40} shadow-camera-right={40} shadow-camera-top={40} shadow-camera-bottom={-40}
      shadow-camera-near={1} shadow-camera-far={140} />
  );
}

function Loaded() {
  useEffect(() => { world.set({ loaded: true }); }, []);
  return null;
}

export function LoadProgress() {
  const { progress } = useProgress();
  return Math.round(progress);
}

export default function World({ reduced }: { reduced: boolean }) {
  const [high, setHigh] = useState(true);
  return (
    <Canvas
      className="world-canvas"
      shadows
      dpr={[1, 1.75]}
      gl={{ antialias: true, powerPreference: "high-performance" }}
      camera={{ fov: 50, near: 0.3, far: 3200, position: [0, 9, 20] }}
      onCreated={({ gl }) => { gl.toneMapping = THREE.ACESFilmicToneMapping; gl.toneMappingExposure = 1.0; }}
      aria-label="3D world: a paper napkin with places to fly to"
    >
      <color attach="background" args={["#e2e3e2"]} />
      <fog attach="fog" args={["#e2e3e2", 140, 1100]} />
      <PerformanceMonitor onDecline={() => { setHigh(false); world.set({ quality: "low" }); }} />
      <AdaptiveDpr pixelated={false} />
      <hemisphereLight args={["#e8eeff", "#6b4a33", 0.6]} />
      <Sun />
      <Environment resolution={128}>
        <Lightformer form="rect" intensity={2.2} position={[0, 12, -20]} scale={[40, 12, 1]} color="#ffffff" />
        <Lightformer form="rect" intensity={1.4} position={[-25, 8, 10]} rotation-y={Math.PI / 2} scale={[30, 8, 1]} color="#ffe6cc" />
        <Lightformer form="ring" intensity={1.2} position={[20, 10, 15]} scale={10} color="#c8b8ff" />
      </Environment>
      <Suspense fallback={null}>
        <Ground onPick={(p) => { flyToPoint(p); flight.keys.clear(); world.set({ dismissed: null, tour: null }); }} />
        <Places />
        <Landscape />
        <ArchiveRing />
        <RaceCourse />
        <Flight reduced={reduced} />
        <Loaded />
      </Suspense>
      {high && (
        <EffectComposer multisampling={0}>
          <Bloom mipmapBlur intensity={0.9} luminanceThreshold={1.0} luminanceSmoothing={0.2} />
          <Vignette offset={0.25} darkness={0.45} />
        </EffectComposer>
      )}
    </Canvas>
  );
}
