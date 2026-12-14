import { lazy, Suspense, useCallback, useEffect, useState } from "react";
import { ClassicPage } from "./classic/ClassicPage";
import { parseRoute, Route, routeMeta, routePath } from "./routes";

const WorldMode = lazy(() => import("./WorldMode"));

function canRun3D() {
  try {
    const c = document.createElement("canvas");
    return !!c.getContext("webgl2");
  } catch { return false; }
}

function initialMode(): "world" | "classic" {
  const saved = localStorage.getItem("view");
  if (!canRun3D()) return "classic";
  if (saved === "classic" || saved === "world") return saved;
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return "classic";
  if ((navigator as any).connection?.saveData) return "classic";
  return "world";
}

export function App() {
  const [route, setRoute] = useState<Route>(() => parseRoute(location.pathname));
  const [mode, setMode] = useState<"world" | "classic">(initialMode);
  const [has3D] = useState(canRun3D);

  const nav = useCallback((r: Route, replace = false) => {
    const path = routePath(r);
    if (path !== location.pathname) history[replace ? "replaceState" : "pushState"]({}, "", path);
    setRoute(r);
    if (!replace) window.scrollTo({ top: 0 });
  }, []);

  useEffect(() => {
    const pop = () => setRoute(parseRoute(location.pathname));
    window.addEventListener("popstate", pop);
    return () => window.removeEventListener("popstate", pop);
  }, []);
  useEffect(() => { document.title = routeMeta(route).title; }, [route]);
  useEffect(() => {
    document.documentElement.dataset.mode = mode;
    localStorage.setItem("view", mode);
  }, [mode]);

  if (mode === "classic")
    return <ClassicPage route={route} nav={nav} onWorld={has3D ? () => setMode("world") : undefined} />;
  return (
    <Suspense fallback={<div className="loader"><p className="hand loader__line">From napkin sketch to running in production.</p></div>}>
      <WorldMode route={route} onNav={nav} onClassic={() => setMode("classic")} />
    </Suspense>
  );
}
