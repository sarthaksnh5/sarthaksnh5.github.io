import { useEffect, useMemo, useState } from "react";
import { caseStudies, jobs, notOnList, openSource, process, profile, proof, services, skills, story } from "../content";
import { Route } from "../routes";
import { poiById, tours } from "../world/layout";
import { flight, flyTo, spawn, teleport, Tour, useWorld, world } from "../world/state";
import { ContactForm, DirectContact } from "./ContactForm";

const serviceById = Object.fromEntries(services.map((s) => [`ws-${s.id}`, s]));
const jobById = Object.fromEntries(jobs.map((j) => [j.id, j]));
const kindFor: Record<string, string> = { ai: "AI agent / automation", web: "Web app", mobile: "Mobile app", backend: "Backend / integration", maps: "Backend / integration", scale: "Fix or scale something" };

export function startTour(name: "resume" | "services", index = 0) {
  world.set({ tour: { name, index }, dismissed: null });
  flyTo(tours[name][index]);
}

function TourNav({ tour, at }: { tour: NonNullable<Tour>; at: string | null }) {
  const stops = tours[tour.name];
  const i = tour.index;
  const arrived = at === stops[i];
  return (
    <div className="tournav" role="navigation" aria-label="Guided tour">
      <button className="btn btn--ghost btn--small" disabled={i === 0} onClick={() => startTour(tour.name, i - 1)} aria-label="Previous stop">←</button>
      <span className="tournav__label">
        {tour.name === "resume" ? "Career tour" : "Services tour"} · {i + 1}/{stops.length}
        {!arrived && <em> · flying…</em>}
      </span>
      {i < stops.length - 1 ? (
        <button className="btn btn--primary btn--small" onClick={() => startTour(tour.name, i + 1)}>Next stop →</button>
      ) : (
        <button className="btn btn--ghost btn--small" onClick={() => world.set({ tour: null })}>End tour</button>
      )}
    </div>
  );
}

function ServicePanel({ id, onStart }: { id: string; onStart: (kind: string) => void }) {
  const s = serviceById[id];
  return (
    <>
      <p className="panel__hook">{s.hook}</p>
      <p>{s.what}</p>
      <ul className="ticks">{s.youGet.map((g) => <li key={g}>{g}</li>)}</ul>
      <p className="muted small"><strong>Proof:</strong> {s.proof}</p>
      <p className="muted small">{s.timeline}</p>
      <button className="btn btn--primary" onClick={() => onStart(kindFor[s.id] ?? "Not sure yet")}>Start a project like this</button>
    </>
  );
}

function Launch({ preferRole }: { preferRole: boolean }) {
  const [mode, setMode] = useState<"idea" | "role">(preferRole ? "role" : "idea");
  const preset = useWorld((s) => s.preset);
  return (
    <>
      <div className="tabs" role="tablist">
        <button role="tab" aria-selected={mode === "idea"} className={mode === "idea" ? "is-on" : ""} onClick={() => setMode("idea")}>I have an idea</button>
        <button role="tab" aria-selected={mode === "role"} className={mode === "role" ? "is-on" : ""} onClick={() => setMode("role")}>Talk about a role</button>
      </div>
      <ContactForm key={mode + (preset ?? "")} mode={mode} preset={mode === "idea" ? preset : undefined} />
      <DirectContact compact />
    </>
  );
}

function PanelBody({ id, onNav }: { id: string; onNav: (r: Route) => void }) {
  const [work, setWork] = useState<string | null>(null);
  const tour = useWorld((s) => s.tour);
  const start = (kind: string) => { world.set({ preset: kind, tour: null }); flyTo("launch"); };
  if (id === "welcome")
    return (
      <>
        <p className="panel__hook hand">{profile.tagline}</p>
        <p>{profile.intro}</p>
        <div className="doors doors--panel">
          <button className="door" onClick={() => { onNav({ page: "resume" }); }}>
            <span className="door__kicker">Recruiters & teams</span>
            <span className="door__title">Hire me</span>
            <span className="door__go">Take the career tour →</span>
          </button>
          <button className="door" onClick={() => { onNav({ page: "services" }); }}>
            <span className="door__kicker">Founders & businesses</span>
            <span className="door__title">Build with me</span>
            <span className="door__go">See what I build →</span>
          </button>
        </div>
        <ul className="proof proof--mini">{proof.slice(0, 4).map((p) => <li key={p.label}><strong>{p.value}</strong><span>{p.label}</span></li>)}</ul>
      </>
    );
  if (id === "story")
    return (
      <>
        {story.paragraphs.map((p) => <p key={p}>{p}</p>)}
        <div className="row">
          <a className="btn btn--primary btn--small" href={profile.resumePdf} download>Download resume (PDF)</a>
          <span className="muted small">{profile.availability}</span>
        </div>
      </>
    );
  if (jobById[id]) {
    const j = jobById[id];
    return (
      <>
        <p className="panel__hook">{j.role}</p>
        <p className="muted small">{j.period} · {j.place}</p>
        <ul className="ticks">{j.points.map((p) => <li key={p}>{p}</li>)}</ul>
      </>
    );
  }
  if (id === "library")
    return (
      <>
        <ul className="oss">
          {openSource.map((o) => <li key={o.name}><a href={o.url} target="_blank" rel="noreferrer">{o.name} ↗</a><span>{o.what}</span></li>)}
        </ul>
        <h4>Toolkit</h4>
        <div className="skills skills--mini">{skills.map((s) => <p key={s.area}><strong>{s.area}:</strong> {s.items.join(", ")}</p>)}</div>
        <a className="btn btn--primary btn--small" href={profile.resumePdf} download>Download resume (PDF)</a>
      </>
    );
  if (id === "core")
    return (
      <>
        <p>AI agents, apps, backends, and the boring infrastructure that keeps them up. One person, end to end. Pick one to fly to it:</p>
        <div className="svc-grid">
          {services.map((s) => (
            <button key={s.id} className="svc" onClick={() => { world.set({ tour: tour?.name === "services" ? { name: "services", index: tours.services.indexOf(`ws-${s.id}`) } : null }); flyTo(`ws-${s.id}`); }}>
              <strong>{s.name}</strong><span>{s.hook}</span>
            </button>
          ))}
          <button className="svc svc--open" onClick={() => flyTo("ws-open")}><strong>{notOnList.name}</strong><span>{notOnList.hook}</span></button>
        </div>
        <ol className="steps steps--mini">{process.map((p, i) => <li key={p.step}><span className="steps__n">{i + 1}</span><strong>{p.step}</strong> {p.text}</li>)}</ol>
      </>
    );
  if (serviceById[id]) return <ServicePanel id={id} onStart={start} />;
  if (id === "ws-open")
    return (
      <>
        <p className="panel__hook">{notOnList.hook}</p>
        <p>{notOnList.what}</p>
        <button className="btn btn--primary" onClick={() => start("Not sure yet")}>Tell me the idea</button>
      </>
    );
  if (id === "hangar") {
    const c = work ? caseStudies.find((x) => x.slug === work)! : null;
    return c ? (
      <>
        <button className="linkish" onClick={() => setWork(null)}>← All work</button>
        <h4>{c.title}</h4>
        <p className="muted small">{c.kind} · {c.stack}</p>
        <p><strong>Problem:</strong> {c.problem}</p>
        <ul className="ticks">{c.built.map((b) => <li key={b}>{b}</li>)}</ul>
        <p><strong>Result:</strong> {c.result}</p>
        <button className="btn btn--primary btn--small" onClick={() => start("Not sure yet")}>Want something like this?</button>
      </>
    ) : (
      <ul className="worklist">
        {caseStudies.map((x) => (
          <li key={x.slug}><button onClick={() => setWork(x.slug)}><strong>{x.title}</strong><span>{x.result}</span></button></li>
        ))}
      </ul>
    );
  }
  if (id === "launch") return <Launch preferRole={tour?.name === "resume"} />;
  return null;
}

function titleFor(id: string) {
  if (serviceById[id]) return serviceById[id].name;
  if (jobById[id]) return jobById[id].company;
  if (id === "welcome") return `Hi, I'm ${profile.short}.`;
  if (id === "launch") return "Launch pad: let's talk";
  return poiById[id]?.title ?? "";
}

const ALL_PLACES: { group: string; items: [string, string][] }[] = [
  { group: "Hire me", items: [["story", "My story"], ["niti", "NITI Aayog"], ["dassault", "Dassault Systèmes"], ["gladminds", "Gladminds"], ["library", "Open source"]] },
  { group: "Build with me", items: [["core", "AI Core: all services"], ...services.map((s) => [`ws-${s.id}`, s.name] as [string, string]), ["hangar", "Selected work"]] },
  { group: "Talk", items: [["launch", "Launch pad: contact"], ["welcome", "Back to the start"]] },
];

export function Hud({ route, onNav, onClassic, touch }: { route: Route; onNav: (r: Route) => void; onClassic: () => void; touch: boolean }) {
  const active = useWorld((s) => s.active);
  const dismissed = useWorld((s) => s.dismissed);
  const tour = useWorld((s) => s.tour);
  const moving = useWorld((s) => s.moving);
  const loaded = useWorld((s) => s.loaded);
  const [mapOpen, setMapOpen] = useState(false);
  const [hint, setHint] = useState(true);
  const [nudge, setNudge] = useState(false);
  useEffect(() => {
    // a visitor who closed the welcome card and is not flying gets one gentle offer of a guided tour
    if (!loaded || tour || (active && active !== dismissed)) { setNudge(false); return; }
    const t = setTimeout(() => { if (flight.speed < 0.5 && !flight.target) setNudge(true); }, 9000);
    return () => clearTimeout(t);
  }, [loaded, tour, active, dismissed, moving]);
  useEffect(() => { const t = setTimeout(() => setHint(false), 12000); return () => clearTimeout(t); }, []);
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === "Escape") { setMapOpen(false); if (active) world.set({ dismissed: active }); } };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [active]);
  const show = active && active !== dismissed && !(moving && flight.keys.size > 0);
  const label = useMemo(() => (active ? titleFor(active) : ""), [active]);

  return (
    <div className="hud">
      <header className="topbar">
        <button className="logo" onClick={() => onNav({ page: "home" })}>{profile.logo}</button>
        <nav className="topbar__nav" aria-label="Main">
          <button className={route.page === "resume" ? "is-on" : ""} onClick={() => onNav({ page: "resume" })}>Hire me</button>
          <button className={route.page === "services" ? "is-on" : ""} onClick={() => onNav({ page: "services" })}>Build with me</button>
          <button onClick={() => setMapOpen((o) => !o)} aria-expanded={mapOpen}>Places</button>
          <button onClick={onClassic} title="Plain, fast page with the same content">Classic<span className="hide-sm"> view</span></button>
          <button className="btn btn--small btn--accent" onClick={() => { world.set({ tour: null }); teleport([0, 0, -26], 0); flyTo("launch"); }}>Let's talk</button>
        </nav>
      </header>

      {mapOpen && (
        <div className="places" role="dialog" aria-label="Places to fly to">
          {ALL_PLACES.map((g) => (
            <div key={g.group}>
              <h4>{g.group}</h4>
              {g.items.map(([id, name]) => (
                <button key={id} onClick={() => { setMapOpen(false); world.set({ tour: null }); flyTo(id); }}>{name}</button>
              ))}
            </div>
          ))}
        </div>
      )}

      {show && (
        <aside className="panel" aria-live="polite" aria-label={label}>
          <div className="panel__head">
            <h2>{label}</h2>
            <button className="panel__close" aria-label="Close" onClick={() => world.set({ dismissed: active })}>×</button>
          </div>
          <div className="panel__body"><PanelBody key={active!} id={active!} onNav={onNav} /></div>
        </aside>
      )}

      {tour && <TourNav tour={tour} at={active} />}

      {nudge && !tour && !show && (
        <div className="nudge" role="status">
          <span>Not sure where to go? Let the plane fly you around.</span>
          <button className="btn btn--small btn--primary" onClick={() => { setNudge(false); onNav({ page: "resume" }); }}>Career tour</button>
          <button className="btn btn--small btn--primary" onClick={() => { setNudge(false); onNav({ page: "services" }); }}>Services tour</button>
        </div>
      )}

      {loaded && hint && !nudge && !tour && !(touch && show) && (
        <p className="hint" onClick={() => setHint(false)}>
          {touch ? "Tap anywhere on the napkin to fly there." : "Fly with W A S D or the arrow keys, or click anywhere on the napkin."}
        </p>
      )}
    </div>
  );
}

export { spawn };
