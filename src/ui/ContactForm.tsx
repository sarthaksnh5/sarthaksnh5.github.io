import { useState } from "react";
import { buildKinds, profile, timelines } from "../content";

const KEY = (import.meta as any).env?.VITE_WEB3FORMS_KEY as string | undefined;

type Mode = "idea" | "role" | "hi";

async function send(subject: string, fields: Record<string, string>) {
  if (!KEY) {
    // No form service configured: hand the message to the visitor's mail app instead.
    const body = Object.entries(fields).map(([k, v]) => `${k}: ${v}`).join("\n");
    window.location.href = `mailto:${profile.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    return true;
  }
  const res = await fetch("https://api.web3forms.com/submit", {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({ access_key: KEY, subject, from_name: "Portfolio", ...fields }),
  });
  const data = await res.json().catch(() => ({}));
  return res.ok && data.success !== false;
}

export function DirectContact({ compact = false }: { compact?: boolean }) {
  return (
    <div className={compact ? "direct direct--compact" : "direct"}>
      <a href={`mailto:${profile.email}`}>✉ {profile.email}</a>
      <a href={profile.whatsapp} target="_blank" rel="noreferrer">WhatsApp</a>
      <a href={profile.phoneHref}>☎ {profile.phone}</a>
      <a href={profile.linkedin} target="_blank" rel="noreferrer">LinkedIn</a>
      <a href={profile.github} target="_blank" rel="noreferrer">GitHub</a>
    </div>
  );
}

export function ContactForm({ mode, preset, onSent }: { mode: Mode; preset?: string; onSent?: () => void }) {
  const [step, setStep] = useState(0);
  const [kind, setKind] = useState(preset ?? "");
  const [idea, setIdea] = useState("");
  const [timeline, setTimeline] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [extra, setExtra] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!name || !emailOk) return;
    setState("sending");
    const ok =
      mode === "idea"
        ? await send(`New idea: ${kind || "not sure"}`, { name, email, whatsapp: extra, building: kind, idea, timeline })
        : mode === "hi"
        ? await send(`Hello from the portfolio: ${name}`, { name, email, message: idea })
        : await send(`Role conversation: ${name}`, { name, email, company: extra, message: idea });
    setState(ok ? "sent" : "error");
    if (ok) onSent?.();
  }

  if (state === "sent")
    return (
      <div className="form-done" role="status">
        <div className="form-done__plane" aria-hidden>✈</div>
        <h3>{mode === "idea" ? "Idea received." : "Message received."}</h3>
        <p>
          {mode === "idea"
            ? "You'll have a written plan from me within 48 hours: what I'd build and how long it takes."
            : "Thanks. I'll reply within a day."}
        </p>
      </div>
    );

  if (mode === "role" || mode === "hi")
    return (
      <form className="form" onSubmit={submit}>
        <div className="form__row">
          <label>Your name<input value={name} onChange={(e) => setName(e.target.value)} required autoComplete="name" /></label>
          <label>{mode === "hi" ? "Your email" : "Work email"}<input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" /></label>
        </div>
        {mode === "role" && <label>Company (optional)<input value={extra} onChange={(e) => setExtra(e.target.value)} autoComplete="organization" /></label>}
        <label>{mode === "hi" ? "Message" : "About the role"}<textarea rows={3} value={idea} onChange={(e) => setIdea(e.target.value)} placeholder={mode === "hi" ? "Say hi, ask anything…" : "Team, stack, remote or relocation…"} /></label>
        <button className="btn btn--primary" data-primary disabled={state === "sending" || !name || !emailOk}>
          {state === "sending" ? "Sending…" : "Send"}
        </button>
        {state === "error" && <p className="form__error">That didn't go through. Email me directly at {profile.email}.</p>}
      </form>
    );

  return (
    <form className="form" onSubmit={submit}>
      <ol className="form__steps" aria-label="Steps">
        {["What", "Describe", "Reply to"].map((s, i) => (
          <li key={s} className={i === step ? "is-on" : i < step ? "is-done" : ""}>{i + 1}. {s}</li>
        ))}
      </ol>
      {step === 0 && (
        <fieldset>
          <legend>What are you building?</legend>
          <div className="chips">
            {buildKinds.map((k) => (
              <button type="button" key={k} className={`chip ${kind === k ? "is-on" : ""}`} aria-pressed={kind === k}
                onClick={() => { setKind(k); setStep(1); }}>{k}</button>
            ))}
          </div>
        </fieldset>
      )}
      {step === 1 && (
        <fieldset>
          <legend>Tell me about it</legend>
          <textarea rows={4} autoFocus value={idea} onChange={(e) => setIdea(e.target.value)}
            placeholder="Describe it like you'd explain it to a friend. Rough is fine." />
          <div className="chips chips--small" aria-label="Timeline (optional)">
            {timelines.map((t) => (
              <button type="button" key={t} className={`chip ${timeline === t ? "is-on" : ""}`} aria-pressed={timeline === t}
                onClick={() => setTimeline(timeline === t ? "" : t)}>{t}</button>
            ))}
          </div>
          <div className="form__nav">
            <button type="button" className="btn btn--ghost" onClick={() => setStep(0)}>Back</button>
            <button type="button" className="btn btn--primary" onClick={() => setStep(2)}>Next</button>
          </div>
        </fieldset>
      )}
      {step === 2 && (
        <fieldset>
          <legend>Where do I reply?</legend>
          <div className="form__row">
            <label>Name<input autoFocus value={name} onChange={(e) => setName(e.target.value)} required autoComplete="name" /></label>
            <label>Email<input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" /></label>
          </div>
          <label>WhatsApp (optional)<input value={extra} onChange={(e) => setExtra(e.target.value)} autoComplete="tel" /></label>
          <div className="form__nav">
            <button type="button" className="btn btn--ghost" onClick={() => setStep(1)}>Back</button>
            <button className="btn btn--primary" disabled={state === "sending" || !name || !emailOk}>
              {state === "sending" ? "Sending…" : "Send my idea"}
            </button>
          </div>
          {state === "error" && <p className="form__error">That didn't go through. Email me directly at {profile.email}.</p>}
        </fieldset>
      )}
      <p className="form__promise">A written plan within 48 hours. Free, no obligation.</p>
    </form>
  );
}
