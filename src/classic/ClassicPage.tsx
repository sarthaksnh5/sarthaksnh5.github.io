import {
  archive, caseStudies, education, jobs, notOnList, openSource, process, profile, proof, services, skills, story,
} from "../content";
import { Route, routePath } from "../routes";
import { ContactForm, DirectContact } from "../ui/ContactForm";

type Nav = (r: Route) => void;

function Link({ to, nav, className, children }: { to: Route; nav: Nav; className?: string; children: React.ReactNode }) {
  return (
    <a href={routePath(to)} className={className}
      onClick={(e) => { if (e.metaKey || e.ctrlKey) return; e.preventDefault(); nav(to); }}>
      {children}
    </a>
  );
}

export function ClassicHeader({ route, nav, onWorld }: { route: Route; nav: Nav; onWorld?: () => void }) {
  return (
    <header className="topbar topbar--classic">
      <Link to={{ page: "home" }} nav={nav} className="logo">{profile.logo}</Link>
      <nav className="topbar__nav" aria-label="Main">
        <Link to={{ page: "resume" }} nav={nav} className={route.page === "resume" ? "is-on" : ""}>Hire me</Link>
        <Link to={{ page: "services" }} nav={nav} className={route.page === "services" || route.page === "work" ? "is-on" : ""}>Build with me</Link>
        <a href="#contact">Contact</a>
        {onWorld && <button className="btn btn--small btn--accent" onClick={onWorld}>Explore in 3D</button>}
      </nav>
    </header>
  );
}

function Proof() {
  return (
    <ul className="proof">
      {proof.map((p) => (
        <li key={p.label}><strong>{p.value}</strong><span>{p.label}</span></li>
      ))}
    </ul>
  );
}

function Home({ nav }: { nav: Nav }) {
  return (
    <>
      <section className="hero">
        <p className="eyebrow">{profile.name} · {profile.role}</p>
        <h1 className="hand">{profile.tagline}</h1>
        <p className="lead">{profile.intro}</p>
        <div className="doors">
          <Link to={{ page: "resume" }} nav={nav} className="door">
            <span className="door__kicker">Recruiters & teams</span>
            <span className="door__title">Hire me</span>
            <span className="door__text">Story, career, open source and resume PDF.</span>
            <span className="door__go">Career road →</span>
          </Link>
          <Link to={{ page: "services" }} nav={nav} className="door">
            <span className="door__kicker">Founders & businesses</span>
            <span className="door__title">Build with me</span>
            <span className="door__text">Any software you need, with AI built in. Plan in 48 hours.</span>
            <span className="door__go">See services →</span>
          </Link>
        </div>
      </section>
      <Proof />
    </>
  );
}

export function ResumeBody() {
  return (
    <>
      <section className="section">
        <h2>{story.title}</h2>
        {story.paragraphs.map((p) => <p key={p}>{p}</p>)}
      </section>
      <section className="section">
        <h2>Career</h2>
        <ol className="timeline">
          {jobs.map((j) => (
            <li key={j.id}>
              <h3>{j.role} <span>· {j.company}</span></h3>
              <p className="muted">{j.period} · {j.place}</p>
              <ul>{j.points.map((p) => <li key={p}>{p}</li>)}</ul>
            </li>
          ))}
        </ol>
      </section>
      <section className="section">
        <h2>Open source</h2>
        <ul className="cards cards--2">
          {openSource.map((o) => (
            <li key={o.name} className="card">
              <h3><a href={o.url} target="_blank" rel="noreferrer">{o.name} ↗</a></h3>
              <p>{o.what}</p>
            </li>
          ))}
        </ul>
      </section>
      <section className="section">
        <h2>Project archive · building since 2017</h2>
        <ol className="archive archive--classic">
          {archive.map((y) => (
            <li key={y.year}>
              <span className="archive__year">{y.year}</span>
              <ul>{y.items.map((r) => <li key={r.url}><a href={r.url} target="_blank" rel="noreferrer">{r.name}</a> <span className="muted small">{r.what}</span></li>)}</ul>
            </li>
          ))}
        </ol>
      </section>
      <section className="section">
        <h2>Toolkit</h2>
        <div className="skills">
          {skills.map((s) => (
            <div key={s.area}><h3>{s.area}</h3><p>{s.items.join(" · ")}</p></div>
          ))}
        </div>
        <p className="muted">{education}</p>
      </section>
    </>
  );
}

function Resume() {
  return (
    <>
      <section className="hero hero--small">
        <img className="me__classic" src="/me.jpg" alt={profile.name} width={112} height={112} />
        <p className="eyebrow">Resume</p>
        <h1>{profile.name}</h1>
        <p className="lead">{profile.role}. {profile.availability}. {profile.location}.</p>
        <div className="row">
          <a className="btn btn--primary" href={profile.resumePdf} download>Download resume (PDF)</a>
          <a className="btn btn--ghost" href="#contact">Talk about a role</a>
        </div>
      </section>
      <Proof />
      <ResumeBody />
      <section className="section" id="contact">
        <h2>Let's talk about a role</h2>
        <ContactForm mode="role" />
        <DirectContact />
      </section>
    </>
  );
}

function Services({ nav }: { nav: Nav }) {
  return (
    <>
      <section className="hero hero--small">
        <p className="eyebrow">Build with me</p>
        <h1>Any software you need.</h1>
        <p className="lead">AI agents, apps, backends, and the boring infrastructure that keeps them up. One person, end to end. No prices on a page: tell me the idea and you get a written plan in 48 hours.</p>
        <div className="row"><a className="btn btn--primary" href="#contact">Start a project</a></div>
      </section>
      <section className="section">
        <ul className="cards cards--3">
          {services.map((s) => (
            <li key={s.id} className="card card--service">
              <p className="card__hook">{s.hook}</p>
              <h3>{s.name}</h3>
              <p>{s.what}</p>
              <ul className="ticks">{s.youGet.map((g) => <li key={g}>{g}</li>)}</ul>
              <p className="muted small">{s.proof}</p>
              <p className="small"><strong>Already built:</strong> {s.built.map((r, i) => <span key={r.url}>{i ? " · " : ""}<a href={r.url} target="_blank" rel="noreferrer">{r.name}</a></span>)}</p>
              <p className="muted small">{s.timeline}</p>
            </li>
          ))}
          <li className="card card--service card--open">
            <h3>{notOnList.name}</h3>
            <p className="card__hook">{notOnList.hook}</p>
            <p>{notOnList.what}</p>
            <p className="small"><strong>Already built:</strong> {notOnList.built.map((r, i) => <span key={r.url}>{i ? " · " : ""}<a href={r.url} target="_blank" rel="noreferrer">{r.name}</a></span>)}</p>
            <a className="btn btn--ghost btn--small" href="#contact">Tell me the idea</a>
          </li>
        </ul>
      </section>
      <section className="section">
        <h2>How it works</h2>
        <ol className="steps">
          {process.map((p, i) => (
            <li key={p.step}><span className="steps__n">{i + 1}</span><h3>{p.step}</h3><p>{p.text}</p></li>
          ))}
        </ol>
      </section>
      <section className="section">
        <h2>Selected work</h2>
        <ul className="cards cards--2">
          {caseStudies.map((c) => (
            <li key={c.slug} className="card">
              <p className="muted small">{c.kind}</p>
              <h3><Link to={{ page: "work", slug: c.slug }} nav={nav}>{c.title} →</Link></h3>
              <p>{c.result}</p>
            </li>
          ))}
        </ul>
      </section>
      <section className="section" id="contact">
        <h2>Start a project</h2>
        <ContactForm mode="idea" />
        <DirectContact />
      </section>
    </>
  );
}

export function WorkBody({ slug }: { slug: string }) {
  const c = caseStudies.find((x) => x.slug === slug)!;
  return (
    <div className="work">
      <p className="muted small">{c.kind} · {c.stack}</p>
      <h3>The problem</h3><p>{c.problem}</p>
      <h3>What I built</h3><ul>{c.built.map((b) => <li key={b}>{b}</li>)}</ul>
      <h3>The result</h3><p>{c.result}</p>
    </div>
  );
}

function Work({ slug, nav }: { slug: string; nav: Nav }) {
  const c = caseStudies.find((x) => x.slug === slug)!;
  return (
    <>
      <section className="hero hero--small">
        <p className="eyebrow"><Link to={{ page: "services" }} nav={nav}>← All work</Link></p>
        <h1>{c.title}</h1>
      </section>
      <section className="section"><WorkBody slug={slug} /></section>
      <section className="section" id="contact">
        <h2>Want something like this?</h2>
        <ContactForm mode="idea" />
        <DirectContact />
      </section>
    </>
  );
}

export function ClassicPage({ route, nav, onWorld }: { route: Route; nav: Nav; onWorld?: () => void }) {
  return (
    <div className="classic">
      <ClassicHeader route={route} nav={nav} onWorld={onWorld} />
      <main id="main">
        {route.page === "home" && <Home nav={nav} />}
        {route.page === "resume" && <Resume />}
        {route.page === "services" && <Services nav={nav} />}
        {route.page === "work" && <Work slug={route.slug} nav={nav} />}
      </main>
      <footer className="footer" id={route.page === "home" ? "contact" : undefined}>
        <p className="hand">{profile.tagline}</p>
        <DirectContact compact />
        <p className="muted small">© {new Date().getFullYear()} {profile.name}</p>
      </footer>
    </div>
  );
}
