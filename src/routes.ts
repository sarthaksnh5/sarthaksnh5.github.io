import { caseStudies, profile } from "./content";

export type Route =
  | { page: "home" }
  | { page: "resume" }
  | { page: "services" }
  | { page: "work"; slug: string };

export function parseRoute(path: string): Route {
  const clean = path.replace(/\/+$/, "") || "/";
  if (clean === "/resume") return { page: "resume" };
  if (clean === "/services") return { page: "services" };
  const m = clean.match(/^\/work\/([a-z0-9-]+)$/);
  if (m && caseStudies.some((c) => c.slug === m[1])) return { page: "work", slug: m[1] };
  return { page: "home" };
}

export function routePath(r: Route): string {
  switch (r.page) {
    case "home": return "/";
    case "resume": return "/resume";
    case "services": return "/services";
    case "work": return `/work/${r.slug}`;
  }
}

export const SITE = "https://sarthaksnh5.github.io";

export function routeMeta(r: Route): { title: string; description: string } {
  switch (r.page) {
    case "home":
      return {
        title: `${profile.name} · ${profile.tagline}`,
        description: "Backend & full-stack engineer with AI. Hire me for a role, or bring me your idea and I'll build it, end to end.",
      };
    case "resume":
      return {
        title: `${profile.name} · Resume`,
        description: "Backend & full-stack engineer: Django, Kafka, Go, PostGIS, LLM pipelines. 4 years, 5 PyPI packages. Open to remote roles.",
      };
    case "services":
      return {
        title: `Any software you need · ${profile.name}`,
        description: "AI agents, web and mobile apps, backends, real-time maps, and rescue & scale. Tell me the idea; get a written plan in 48 hours.",
      };
    case "work": {
      const c = caseStudies.find((x) => x.slug === r.slug)!;
      return { title: `${c.title} · ${profile.name}`, description: c.result };
    }
  }
}

// tiny global store, no extra dependency
type Listener = () => void;
export function createStore<T>(initial: T) {
  let state = initial;
  const listeners = new Set<Listener>();
  return {
    get: () => state,
    set: (patch: Partial<T> | ((s: T) => Partial<T>)) => {
      const p = typeof patch === "function" ? (patch as (s: T) => Partial<T>)(state) : patch;
      state = { ...state, ...p };
      listeners.forEach((l) => l());
    },
    subscribe: (l: Listener) => {
      listeners.add(l);
      return () => { listeners.delete(l); };
    },
  };
}
