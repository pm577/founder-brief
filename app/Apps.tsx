"use client";
// Demo connectors, front end only. The catalogue is searchable and grouped by category; a tap
// toggles "connected" in this browser (localStorage). /go shows the connected ones as a strip.
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { CATEGORIES, CONNECTORS, DEFAULT_ON, logoSrc } from "@/lib/connectors";

const KEY = "relay-apps";
function useConnected() {
  const [on, setOn] = useState<string[]>(DEFAULT_ON);
  useEffect(() => { try { const s = localStorage.getItem(KEY); if (s) setOn(JSON.parse(s)); } catch {} }, []);
  const save = (next: string[]) => { setOn(next); try { localStorage.setItem(KEY, JSON.stringify(next)); } catch {} };
  return [on, save] as const;
}

function AppLogo({ id, size = 20 }: { id: string; size?: number }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={logoSrc(id)} width={size} height={size} alt="" loading="lazy" style={{ width: size, height: size, objectFit: "contain" }} />;
}

export function ReadingFrom({ href }: { href: string }) {
  const [on] = useConnected();
  const shown = on.slice(0, 8), more = CONNECTORS.length - shown.length;
  const name = (id: string) => CONNECTORS.find((c) => c.id === id)?.name ?? id;
  return (
    <Link className="ap-strip" href={href} aria-label={`Reading from ${on.length} connected tools. Connect more`}>
      <span className="mute">Reading from</span>
      <span className="ap-logos">{shown.map((id) => <span key={id} className="ap-chip" title={name(id)}><AppLogo id={id} size={14} /></span>)}</span>
      <span className="ap-more">+{more} more</span>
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
