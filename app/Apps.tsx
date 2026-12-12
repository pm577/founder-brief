"use client";
// Demo connectors, front end only. The catalogue is searchable and grouped by category; a tap
// toggles "connected" in this browser (localStorage). /go shows the connected ones as a strip.
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { CATEGORIES, CONNECTORS, DEFAULT_ON, logoSrc } from "@/lib/connectors";

const KEY = "relay-apps";
function useConnected(initial: string[] = DEFAULT_ON) {
  const [on, setOn] = useState<string[]>(initial);
  useEffect(() => { try { const s = localStorage.getItem(KEY); if (s) setOn(JSON.parse(s)); } catch {} }, []);
  const save = (next: string[]) => { setOn(next); try { localStorage.setItem(KEY, JSON.stringify(next)); } catch {} };
  return [on, save] as const;
}

export function AppLogo({ id, size = 20 }: { id: string; size?: number }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={logoSrc(id)} width={size} height={size} alt="" loading="lazy" style={{ width: size, height: size, objectFit: "contain" }} />;
}

export function ReadingFrom({ href }: { href: string }) {
  const [on] = useConnected();
  const shown = on.slice(0, 8), more = on.length - shown.length; // only what is connected; never imply the whole catalogue is read
  const name = (id: string) => CONNECTORS.find((c) => c.id === id)?.name ?? id;
  return (
    <Link className="ap-strip" href={href} aria-label={`Reading from ${on.length} connected tools. Connect more`}>
      <span className="mute">{on.length ? "Reading from" : "Connect your tools"}</span>
      <span className="ap-logos">{shown.map((id) => <span key={id} className="ap-chip" title={name(id)}><AppLogo id={id} size={14} /></span>)}</span>
      {more > 0 && <span className="ap-more">+{more} more</span>}
    </Link>
  );
}

export function AppCatalog() {
  const [on, save] = useConnected();
  const [q, setQ] = useState(""), [cat, setCat] = useState(-1);
  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    return CONNECTORS.filter((c) => (cat < 0 || c.cat === cat) && (!s || c.name.toLowerCase().includes(s) || CATEGORIES[c.cat].toLowerCase().includes(s)));
  }, [q, cat]);
  const toggle = (id: string) => save(on.includes(id) ? on.filter((x) => x !== id) : [...on, id]);
  return (
    <section className="ap">
      <div className="ap-head">
        <h2>Connect your tools</h2>
        <span className="mute">{on.length} connected, {CONNECTORS.length} available</span>
      </div>
      <input className="ap-search" type="search" placeholder="Search apps" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search apps" />
      <div className="ap-cats" role="tablist" aria-label="Categories">
        <button type="button" role="tab" aria-selected={cat < 0} className="chip" onClick={() => setCat(-1)}>All</button>
        {CATEGORIES.map((c, i) => <button key={c} type="button" role="tab" aria-selected={cat === i} className="chip" onClick={() => setCat(i)}>{c}</button>)}
      </div>
      {CATEGORIES.map((c, i) => {
        const items = list.filter((x) => x.cat === i);
        if (!items.length) return null;
        return (
          <div key={c} className="ap-group">
            <h3>{c}</h3>
            <ul className="ap-grid">
              {items.map((x) => {
                const lit = on.includes(x.id);
                return (
                  <li key={x.id}>
                    <button type="button" className="ap-tile" aria-pressed={lit} onClick={() => toggle(x.id)}>
                      <span className="ap-icon"><AppLogo id={x.id} size={20} /></span>
                      <span className="ap-name">{x.name}</span>
                      <span className="ap-state">{lit ? "Connected" : "Connect"}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        );
      })}
      {!list.length && <p className="mute">No app matches “{q}”.</p>}
      <p className="mute ap-foot">Demo: connecting here is simulated. Nothing is linked or read.</p>
    </section>
  );
}

// Onboarding step: one company-level screen. Suggested tools first as big logo tiles; one tap connects
// with a drawn check; search reaches the whole catalogue. Front end only.
const SUGGESTED = ["discord", "github", "gmail", "google-calendar", "notion", "linear", "hugging-face", "slack", "google-drive"];
export function ConnectStep({ onDone }: { onDone: () => void }) {
  // Starts empty, so each tap visibly connects something; a saved choice from an earlier visit wins.
  const [on, save] = useConnected([]);
  const [q, setQ] = useState("");
  const s = q.trim().toLowerCase();
  const tiles = s ? CONNECTORS.filter((c) => c.name.toLowerCase().includes(s)).slice(0, 12).map((c) => c.id) : SUGGESTED;
  const name = (id: string) => CONNECTORS.find((c) => c.id === id)?.name ?? id;
  const toggle = (id: string) => save(on.includes(id) ? on.filter((x) => x !== id) : [...on, id]);
  const n = on.length;
  return (
    <section className="go-card ob-ask ap-step">
      <h1><span>Connect your tools</span></h1>
      <p className="mute">Relay reads them to tie each item to your team's work. Tap to connect.</p>
      <input className="ap-search" type="search" placeholder={`Search ${CONNECTORS.length} apps`} value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search apps" />
      <ul className="ap-big">
        {tiles.map((id) => {
          const lit = on.includes(id);
          return (
            <li key={id}>
              <button type="button" className="ap-bigtile" aria-pressed={lit} onClick={() => toggle(id)}>
                <span className="ap-bigicon"><AppLogo id={id} size={36} />{lit && <span className="ap-tick" aria-hidden="true"><svg viewBox="0 0 16 16"><path d="M4 8.5l2.6 2.5L12 5.5" /></svg></span>}</span>
                <span className="ap-name">{name(id)}</span>
                <span className="ap-state">{lit ? "Connected" : "Connect"}</span>
              </button>
            </li>
          );
        })}
      </ul>
      {s && !tiles.length && <p className="mute">No app matches that.</p>}
      <button type="button" className="go-yes go-wide" onClick={onDone}>{n ? `Continue with ${n} ${n === 1 ? "tool" : "tools"}` : "Skip for now"}</button>
    </section>
  );
}
