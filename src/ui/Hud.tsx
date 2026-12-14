import { useEffect, useMemo, useState } from "react";
import { archive, caseStudies, jobs, notOnList, openSource, process, profile, proof, Repo, services, skills, story } from "../content";
import { Route } from "../routes";
import { poiById, tours } from "../world/layout";
import { flight, flyTo, launchPlane, spawn, teleport, Tour, useWorld, world } from "../world/state";
import { bestTime, GATES, startRace, stopRace } from "../world/Race";
import { ContactForm, DirectContact } from "./ContactForm";

const serviceById = Object.fromEntries(services.map((s) => [`ws-${s.id}`, s]));
// Official logos from each organisation's public website; shown only here in the panel, never on the buildings.
const LOGOS: Record<string, { src: string; h: number }> = {
  niti: { src: "/logos/niti.png", h: 52 },
  dassault: { src: "/logos/dassault.png", h: 40 },
};
const jobById = Object.fromEntries(jobs.map((j) => [j.id, j]));
const kindFor: Record<string, string> = { ai: "AI agent / automation", web: "Web app", mobile: "Mobile app", backend: "Backend / integration", maps: "Backend / integration", scale: "Fix or scale something" };

export function startTour(name: "resume" | "services", index = 0) {
  world.set({ tour: { name, index }, dismissed: null });
  flyTo(tours[name][index]);
}

// The button Enter or Space presses at the current stop.
function Primary({ children, onClick, small = false }: { children: React.ReactNode; onClick: () => void; small?: boolean }) {
  return (
    <button className={`btn btn--primary${small ? " btn--small" : ""}`} data-primary onClick={onClick}>
      {children}<kbd className="kbd" aria-hidden>↵</kbd>
    </button>
  );
}

function Repos({ items }: { items: Repo[] }) {
  return (
    <ul className="repos">
      {items.map((r) => (
        <li key={r.url}><a href={r.url} target="_blank" rel="noreferrer"><strong>{r.name}</strong><span>{r.what}</span></a></li>
      ))}
    </ul>
  );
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
        <button className="btn btn--primary btn--small" data-next onClick={() => startTour(tour.name, i + 1)}>Next stop →</button>
      ) : (
        <button className="btn btn--ghost btn--small" onClick={() => world.set({ tour: null })}>End tour</button>
      )}
    </div>
  );
}

const serviceOrder = [...services.map((x) => `ws-${x.id}`), "ws-open"];

function ServicePanel({ id, onStart }: { id: string; onStart: (kind: string) => void }) {
  const s = serviceById[id];
  const next = serviceOrder[(serviceOrder.indexOf(id) + 1) % serviceOrder.length];
  return (
    <>
      <p className="panel__hook">{s.hook}</p>
      <dl className="facts">
        <dt>What it is</dt><dd>{s.what}</dd>
        <dt>What you get</dt><dd><ul className="ticks">{s.youGet.map((g) => <li key={g}>{g}</li>)}</ul></dd>
        <dt>Already built</dt><dd><Repos items={s.built} /><p className="muted small">At work: {s.proof}</p></dd>
        <dt>How long</dt><dd>{s.timeline}</dd>
        <dt>How we start</dt><dd>You describe it in two minutes. You get a written plan within 48 hours, free.</dd>
      </dl>
      <div className="row">
        <Primary onClick={() => onStart(kindFor[s.id] ?? "Not sure yet")}>Start a project like this</Primary>
        <button className="btn btn--ghost" onClick={() => flyTo(next)}>Next service →</button>
      </div>
    </>
  );
}

const LAUNCH_CHOICES = [
  { mode: "idea" as const, title: "I have a project", text: "Tell me what to build. Plan in 48 hours." },
  { mode: "role" as const, title: "I'm hiring", text: "A role, a team, or a contract." },
  { mode: "hi" as const, title: "Just saying hi", text: "A question, feedback, anything." },
];

function Launch({ preferRole }: { preferRole: boolean }) {
  const preset = useWorld((s) => s.preset);
  const [mode, setMode] = useState<"idea" | "role" | "hi" | null>(preset ? "idea" : null);
  if (!mode)
    return (
      <>
        <p>Your message takes off from here. What brings you?</p>
        <div className="choices">
          {LAUNCH_CHOICES.map((c, i) => (
            <button key={c.mode} className="choice" data-primary={(preferRole ? c.mode === "role" : i === 0) || undefined} onClick={() => setMode(c.mode)}>
              <strong>{c.title}</strong><span>{c.text}</span>
            </button>
          ))}
        </div>
        <p className="muted small">Or reach me directly:</p>
        <DirectContact compact />
      </>
    );
  return (
    <>
      <button className="linkish" onClick={() => setMode(null)}>← {LAUNCH_CHOICES.find((c) => c.mode === mode)!.title}</button>
      <ContactForm key={mode + (preset ?? "")} mode={mode} preset={mode === "idea" ? preset : undefined} onSent={launchPlane} />
      <DirectContact compact />
    </>
  );
}

function Archive() {
  const year = useWorld((s) => s.archiveYear);
  useEffect(() => {
    document.querySelector(".archive .is-on")?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [year]);
  return (
    <>
      <p className="panel__hook">Building things since 2017.</p>
      <p>One paper tower per year, one block per project. The camera circles them; the year you are facing lights up here.</p>
      <ol className="archive">
        {archive.map((y) => (
          <li key={y.year} className={y.year === year ? "is-on" : ""}>
            <span className="archive__year">{y.year}</span>
            <ul>{y.items.map((r) => <li key={r.url}><a href={r.url} target="_blank" rel="noreferrer">{r.name}</a> <span className="muted small">{r.what}</span></li>)}</ul>
          </li>
        ))}
      </ol>
      <a className="btn btn--ghost btn--small" href={profile.github} target="_blank" rel="noreferrer">All repos on GitHub ↗</a>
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
          <button className="door" data-primary onClick={() => { onNav({ page: "resume" }); }}>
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
        <button className="linkish small" onClick={() => flyTo("race")}>Just here to fly? Test your flying skills →</button>
        <ul className="proof proof--mini">{proof.slice(0, 4).map((p) => <li key={p.label}><strong>{p.value}</strong><span>{p.label}</span></li>)}</ul>
      </>
    );
  if (id === "story")
    return (
      <>
        <figure className="me">
          <img src="/me.jpg" alt={`${profile.name}, giving a talk`} width={88} height={88} />
          <figcaption><strong>{profile.name}</strong><span>{profile.role}</span></figcaption>
        </figure>
        {story.paragraphs.map((p) => <p key={p}>{p}</p>)}
        <div className="row">
          <a className="btn btn--primary btn--small" data-primary href={profile.resumePdf} download>Download resume (PDF)<kbd className="kbd" aria-hidden>↵</kbd></a>
          <span className="muted small">{profile.availability}</span>
        </div>
      </>
    );
  if (jobById[id]) {
    const j = jobById[id];
    return (
      <>
        {LOGOS[id] && <img className="panel__logo" src={LOGOS[id].src} alt={`${j.company} logo`} height={LOGOS[id].h} />}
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
  if (id === "archive") return <Archive />;
  if (id === "race") {
    const best = bestTime();
    return (
      <>
        <p className="panel__hook">Like FPV drone racing, with paper.</p>
        <p>Fly through {GATES.length} glowing gates down the south valley, as fast as you can. The next gate glows violet.</p>
        <ul className="ticks">
          <li><strong>W A S D</strong> or arrows to steer</li>
          <li><strong>E / Q</strong> to climb and dive to each gate's height</li>
          <li><strong>C</strong> for the cockpit view, if you are brave</li>
        </ul>
        <p className="muted small">{best ? `Your best: ${best.toFixed(2)} s` : "No time set yet on this device."}</p>
        <Primary onClick={startRace}>Start the race</Primary>
      </>
    );
  }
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
        <h4>Already built</h4>
        <Repos items={notOnList.built} />
        <Primary onClick={() => start("Not sure yet")}>Tell me the idea</Primary>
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
  if (id === "archive") return "Project archive";
  if (id === "race") return "Test your flying skills";
  return poiById[id]?.title ?? "";
}

const ALL_PLACES: { group: string; items: [string, string][] }[] = [
  { group: "Hire me", items: [["story", "My story"], ["niti", "NITI Aayog"], ["dassault", "Dassault Systèmes"], ["gladminds", "Gladminds"], ["library", "Open source"], ["archive", "Project archive (2017 → now)"]] },
  { group: "Build with me", items: [["core", "AI Core: all services"], ...services.map((s) => [`ws-${s.id}`, s.name] as [string, string]), ["hangar", "Selected work"]] },
  { group: "Talk", items: [["launch", "Launch pad: contact"], ["welcome", "Back to the start"]] },
  { group: "Play", items: [["race", "Test your flying skills (race)"]] },
];

function RaceHud() {
  const race = useWorld((s) => s.race);
  const [, tick] = useState(0);
  useEffect(() => {
    if (!race || race.end) return;
    const t = setInterval(() => tick((x) => x + 1), 100);
    return () => clearInterval(t);
  }, [race]);
  if (!race) return null;
  const now = performance.now();
  if (race.end) {
    const time = (race.end - race.start) / 1000;
    const best = bestTime();
    return (
      <div className="race race--done" role="status">
        <p className="hand race__big">Finished in {time.toFixed(2)} s</p>
        <p className="muted">{best && best < time - 0.005 ? `Your best is ${best.toFixed(2)} s` : "That's your best time!"}</p>
        <div className="row">
          <button className="btn btn--primary" data-primary onClick={startRace}>Race again<kbd className="kbd" aria-hidden>↵</kbd></button>
          <button className="btn btn--ghost" onClick={() => { stopRace(); flyTo("welcome"); }}>Back to the napkin</button>
        </div>
      </div>
    );
  }
  if (now < race.start) return <div className="race race--count" role="status"><span className="hand">{Math.ceil((race.start - now) / 1000)}</span></div>;
  return (
    <div className="race" role="status">
      <strong>Gate {race.next + 1}/{GATES.length}</strong>
      <span className="race__time">{((now - race.start) / 1000).toFixed(1)} s</span>
      <button className="btn btn--ghost btn--small" onClick={stopRace}>Quit</button>
    </div>
  );
}

export function Hud({ route, onNav, onClassic, touch }: { route: Route; onNav: (r: Route) => void; onClassic: () => void; touch: boolean }) {
  const active = useWorld((s) => s.active);
  const dismissed = useWorld((s) => s.dismissed);
  const tour = useWorld((s) => s.tour);
  const moving = useWorld((s) => s.moving);
  const loaded = useWorld((s) => s.loaded);
  const edge = useWorld((s) => s.edge);
  const cam = useWorld((s) => s.camera);
  const raceOn = useWorld((s) => !!s.race);
  const crashes = useWorld((s) => s.crashes);
  const [crashTip, setCrashTip] = useState(false);
  useEffect(() => {
    if (!crashes) return;
    setCrashTip(true);
    const t = setTimeout(() => setCrashTip(false), 3000);
    return () => clearTimeout(t);
  }, [crashes]);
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
  const [autoOpen, setAutoOpen] = useState(false);
  const [keyTip, setKeyTip] = useState(false);
  useEffect(() => {
    let shown = false;
    const k = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      const typing = t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.tagName === "SELECT" || t.isContentEditable);
      if (e.key === "Escape") { setMapOpen(false); setAutoOpen(false); if (active) world.set({ dismissed: active }); return; }
      if (typing) return;
      if ((e.key === "Enter" || e.key === " ") && !(t && (t.tagName === "BUTTON" || t.tagName === "A"))) {
        // press the main button of the place you are at; on a tour with nothing to press, go on
        const btn = document.querySelector<HTMLElement>(".panel [data-primary]:not(:disabled)") ?? document.querySelector<HTMLElement>(".race [data-primary]") ?? document.querySelector<HTMLElement>(".tournav [data-next]");
        if (btn) { e.preventDefault(); btn.click(); }
        return;
      }
      if (!shown && /^(Key[WASD]|Arrow)/.test(e.code) && !world.get().tour) {
        shown = true;
        setHint(false);
        setKeyTip(true);
        setTimeout(() => setKeyTip(false), 9000);
      }
    };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [active]);
  const show = !!active && active !== dismissed;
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

      <RaceHud />

      <div className="dock">
        <div className="autopilot">
          {autoOpen && (
            <div className="autopilot__menu" role="menu">
              <p className="small muted">Sit back. The plane flies you to every stop.</p>
              <button role="menuitem" onClick={() => { setAutoOpen(false); onNav({ page: "resume" }); }}><strong>Career tour</strong><span>7 stops · for recruiters</span></button>
              <button role="menuitem" onClick={() => { setAutoOpen(false); onNav({ page: "services" }); }}><strong>Services tour</strong><span>10 stops · for founders</span></button>
            </div>
          )}
          <button className={`btn btn--small autopilot__btn${tour ? " is-on" : ""}`} aria-expanded={autoOpen} onClick={() => { if (tour) { world.set({ tour: null }); flight.target = null; flight.path = []; flight.hop = null; flight.face = null; } else setAutoOpen((o) => !o); }}>
            <span aria-hidden>✈</span> {tour ? "Stop autopilot" : "Autopilot"}
          </button>
        </div>
        <button className="btn btn--small autopilot__btn" onClick={() => world.set({ camera: cam === "chase" ? "cockpit" : "chase" })} title="Switch camera (C)">
          {cam === "chase" ? "🎥 Cockpit view" : "🎥 Chase view"}<kbd className="kbd" aria-hidden>C</kbd>
        </button>
        {touch && (
          <div className="altitude" aria-label="Height">
            <button aria-label="Fly higher" onPointerDown={() => flight.keys.add("climb")} onPointerUp={() => flight.keys.delete("climb")} onPointerLeave={() => flight.keys.delete("climb")}>▲</button>
            <button aria-label="Fly lower" onPointerDown={() => flight.keys.add("dive")} onPointerUp={() => flight.keys.delete("dive")} onPointerLeave={() => flight.keys.delete("dive")}>▼</button>
          </div>
        )}
      </div>

      {(edge || crashTip) && (
        <p className="toast" role="status">
          {crashTip ? "Crumpled! Paper planes unfold. Press E to fly higher over things." : "That's the edge of the map for now. Turning you back."}
        </p>
      )}

      {keyTip && !tour && !autoOpen && !raceOn && (
        <div className="nudge nudge--top" role="status">
          <span>E / Q to climb and dive. Prefer to sit back?</span>
          <button className="btn btn--small btn--primary" onClick={() => { setKeyTip(false); setAutoOpen(true); }}>✈ Autopilot</button>
        </div>
      )}

      {nudge && !tour && !show && (
        <div className="nudge" role="status">
          <span>Not sure where to go? Let the plane fly you around.</span>
          <button className="btn btn--small btn--primary" onClick={() => { setNudge(false); onNav({ page: "resume" }); }}>Career tour</button>
          <button className="btn btn--small btn--primary" onClick={() => { setNudge(false); onNav({ page: "services" }); }}>Services tour</button>
        </div>
      )}

      {loaded && hint && !nudge && !tour && !(touch && show) && (
        <p className="hint" onClick={() => setHint(false)}>
          {touch ? "Tap anywhere to fly there, or press Autopilot for a guided tour." : "W A S D to fly, E / Q for height, C to switch camera, click to fly somewhere, or press Autopilot."}
        </p>
      )}
    </div>
  );
}

export { spawn };
