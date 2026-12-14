import { useProgress } from "@react-three/drei";
import { lazy, Suspense, useEffect, useState } from "react";
import { profile } from "./content";
import { Route } from "./routes";
import { Hud, startTour } from "./ui/Hud";
import { poiById } from "./world/layout";
import { flyTo, spawn, teleport, useWorld, world } from "./world/state";

const World = lazy(() => import("./world/World"));

function Loader({ go, onClassic }: { go: (r: Route) => void; onClassic: () => void }) {
  const { progress } = useProgress();
  const loaded = useWorld((s) => s.loaded);
  const [gone, setGone] = useState(false);
  useEffect(() => { if (loaded) { const t = setTimeout(() => setGone(true), 900); return () => clearTimeout(t); } }, [loaded]);
  if (gone) return null;
  return (
    <div className={`loader ${loaded ? "loader--out" : ""}`} role="status" aria-live="polite">
      <svg viewBox="0 0 220 120" className="loader__sketch" aria-hidden>
        <path className="draw" d="M20 80 L200 30 L120 95 L105 70 Z M105 70 L200 30" />
        <path className="draw draw--2" d="M20 105 C 70 98, 140 112, 200 102" />
      </svg>
      <p className="hand loader__line">{profile.tagline}</p>
      <div className="loader__bar"><span style={{ width: `${Math.max(6, progress)}%` }} /></div>
      <p className="muted small">Sketching the world… {Math.round(progress)}%</p>
      <div className="loader__go">
        <button className="btn btn--ghost btn--small" onClick={() => go({ page: "resume" })}>I'm hiring</button>
        <button className="btn btn--ghost btn--small" onClick={() => go({ page: "services" })}>I need something built</button>
      </div>
      <button className="linkish small" onClick={onClassic}>In a hurry? Open the plain page</button>
    </div>
  );
}

// Put the plane where this URL lives, and start the right guided tour.
export function enterRoute(r: Route, first = false) {
  world.set({ dismissed: null, preset: undefined });
  if (r.page === "home") { spawn("home"); world.set({ tour: null }); }
  if (r.page === "resume") { spawn("resume"); startTour("resume"); }
  if (r.page === "services") { spawn("services"); startTour("services"); }
  if (r.page === "work") { teleport([44, 0, -36], 0); world.set({ tour: null }); flyTo("hangar"); }
  if (first && r.page === "home") world.set({ active: "welcome" });
}

export default function WorldMode({ route, onNav, onClassic }: { route: Route; onNav: (r: Route, replace?: boolean) => void; onClassic: () => void }) {
  const [reduced] = useState(() => typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches);
  const [touch] = useState(() => typeof matchMedia !== "undefined" && matchMedia("(pointer: coarse)").matches);
  useEffect(() => { enterRoute(route, true); /* eslint-disable-next-line */ }, []);
  const go = (r: Route) => { onNav(r); enterRoute(r); };
  // keep the address bar in step with where the plane is, so links can be shared from anywhere
  useEffect(() => world.subscribe(() => {
    const a = world.get().active;
    const page = a ? poiById[a]?.route : null;
    if (page && page !== "home" && page !== route.page && !(route.page === "work" && page === "services")) {
      onNav({ page } as Route, true);
    }
  }), [route, onNav]);
  return (
    <>
      <Suspense fallback={null}>
        <World reduced={reduced} />
      </Suspense>
      <Hud route={route} onNav={go} onClassic={onClassic} touch={touch} />
      <Loader go={go} onClassic={onClassic} />
    </>
  );
}
