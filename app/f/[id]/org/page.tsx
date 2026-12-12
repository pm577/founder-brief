"use client";
// The whole company, and what the founder has sent to whom. Every person shows
// how many items they've received; click someone to see their inbox. Picking a
// hand-off replays its flight down the org chart.
import { use, useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import OrgTree from "@/app/OrgTree";
import { Avatar } from "@/app/Visuals";
import { FOUNDER_ID, ORG, orgOf, type OrgPerson } from "@/lib/org";
import { audience, LAYERS, layerOf, type Layer } from "@/lib/layers";
import type { Route } from "@/lib/team";
import type { Founder } from "@/lib/profile";
import "../go/go.css";

type Kept = { issue: number; idx: number; title: string; url: string; topicLabel: string; at: string };
const when = (iso: string) => new Date(iso).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

export default function OrgPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [routes, setRoutes] = useState<Route[]>([]);
  const [issues, setIssues] = useState<Founder["issues"]>([]);
  const [picked, setPicked] = useState("");
  const [layer, setLayer] = useState<Layer | "">("");
  // Cards the founder kept (Yes with no recipient): saved on this device by /go, plus any rated up in a past month.
  const [keptLocal, setKeptLocal] = useState<Kept[]>([]);
  useEffect(() => { try { setKeptLocal(JSON.parse(localStorage.getItem(`kept:${id}`) ?? "[]")); } catch {} }, [id, routes.length]);
  const [fly, setFly] = useState<{ to: string; title: string; run: number } | null>(null);
  const [org, setOrg] = useState<OrgPerson[] | null>(null); // the founder's own chart from onboarding, else the demo company
  const load = useCallback(() => fetch(`/api/founders/${id}/team`, { cache: "no-store" }).then((r) => r.ok ? r.json() : { routes: [] }).then((t) => { setRoutes(t.routes ?? []); if (t.org) setOrg(t.org); }), [id]);
  const O = useMemo(() => orgOf(org ?? ORG), [org]);
  const { byId, orgPath } = O;
  useEffect(() => { load(); const t = setInterval(load, 5000); return () => clearInterval(t); }, [load]);
  useEffect(() => { fetch(`/api/founders/${id}`, { cache: "no-store" }).then((r) => r.ok ? r.json() : null).then((f) => f && setIssues(f.issues)); }, [id, routes.length]);

  const inOrg = useMemo(() => routes.filter((r) => byId.has(r.to)).sort((a, b) => b.at.localeCompare(a.at)), [routes, byId]);
  // Every hand-off with its layer and who else sees it (escalation to the lead, € threshold to you).
  // The full card (value, three reasons) when it came from an issue, else the route's own text.
  const rows = useMemo(() => inOrg.map((r) => {
    const it = issues.find((x) => x.no === r.issue)?.items[r.idx];
    return { r, a: audience(it && it.title === r.title ? it : { topic: r.topic, title: r.title, take: r.take }, r.to, orgPath) };
  }), [inOrg, issues, orgPath]);
  const kept = useMemo(() => {
    const out = [...keptLocal];
    for (const is of issues) is.items.forEach((it, idx) => {
      if (it.vote === "up" && !routes.some((r) => r.issue === is.no && r.idx === idx) && !out.some((k) => k.issue === is.no && k.idx === idx))
        out.push({ issue: is.no, idx, title: it.title, url: it.url, topicLabel: it.topicLabel, at: is.at });
    });
    return out;
  }, [keptLocal, issues, routes]);
  const counts = useMemo(() => {
    const m = rows.reduce<Record<string, number>>((m, { r, a }) => {
      for (const k of [r.to, ...a.cc.map((c) => c.id)]) m[k] = (m[k] ?? 0) + 1;
      return m;
    }, {});
    if (kept.length) m[FOUNDER_ID] = (m[FOUNDER_ID] ?? 0) + kept.length;
    return m;
  }, [rows, kept]);
  const go = (to: string, title: string) => setFly((f) => ({ to, title, run: (f?.run ?? 0) + 1 }));
  const person = picked ? byId.get(picked) : null;
  const list = rows.filter(({ r, a }) => (!person || r.to === picked || a.cc.some((c) => c.id === picked)) && (!layer || layerOf(r.to, byId) === layer));
  const showKept = (!person || person.id === FOUNDER_ID) && (!layer || layer === "founder");
  const via = (to: string) => orgPath(to).slice(1, -1).map((k) => byId.get(k)!.name.split(" ")[0]);
  const people = Object.keys(counts).length;

  return (
    <main className="go-main" style={{ maxWidth: 1400 }}>
      <div className="go-top">
        <Link className="go-back" href={`/f/${id}/go`}>← Back</Link>
        <strong>Your company</strong>
        <span className="mute">{O.people.length - 1} people + you</span>
      </div>
      <p className="go-how">{inOrg.length ? `${inOrg.length} item${inOrg.length > 1 ? "s" : ""} sent to ${people} ${people > 1 ? "people" : "person"}.` : "Nothing sent yet."} Click anyone to see what they've received.</p>
      <div className="org-layers" role="group" aria-label="Which layer gets what">
        {LAYERS.map((l) => (
          <button key={l.id} type="button" className="org-layer" aria-pressed={layer === l.id} onClick={() => setLayer((x) => (x === l.id ? "" : l.id))}>
            <b>{l.label}<span>{l.id === "founder" ? `${kept.length} kept` : `${rows.filter((x) => layerOf(x.r.to, byId) === l.id).length} received`}</span></b>
            <small>{l.who}</small>
            <em>{l.gets}</em>
          </button>
        ))}
      </div>
      <div className="org-grid">
        <div className="go-card org-scroll">
          <OrgTree people={O.people} to={fly?.to} title={fly?.title} run={fly?.run} counts={counts} picked={picked} layer={layer} onPick={(k) => setPicked((p) => (p === k ? "" : k))} />
        </div>
        <aside className="go-card org-inbox" aria-live="polite">
          {person ? <>
            <h2 className="org-who"><Avatar id={person.id} size={36} name={person.name} dept={person.dept} />{person.name}</h2>
            <div className="mute">{person.role}{via(person.id).length ? ` · reports via ${via(person.id).join(" → ")}` : ""}</div>
            <button type="button" className="org-act" onClick={() => setPicked("")}>Show everyone</button>
          </> : <>
            <h2>Everything you've sent</h2>
            <div className="mute">Newest first. Tap one to watch where it went.</div>
          </>}
          {showKept && kept.length > 0 && <>
            <div className="org-kept-h">Kept by you · {kept.length}</div>
            <ul>{kept.map((k) => <li key={`${k.issue}-${k.idx}`}><div><span className="org-pill">{k.topicLabel}</span></div><a href={k.url} target="_blank" rel="noreferrer">{k.title}</a>{k.at && <div className="mute">{when(k.at)}</div>}</li>)}</ul>
          </>}
          {list.length ? <ul>{list.map(({ r, a }) => {
            const m = byId.get(r.to)!;
            const copy = person && r.to !== person.id ? a.cc.find((c) => c.id === person.id) : null;
            return (
              <li key={r.id}>
                <div><span className="org-pill">{r.topicLabel}</span>{copy && <span className="org-pill cc">Copy: {copy.why}</span>}</div>
                <a href={r.url} target="_blank" rel="noreferrer">{r.title}</a>
                <div className="mute">{!person || copy ? `To ${m.name} · ` : ""}{when(r.at)} · {r.topicLabel}{r.answer ? ` · ${r.answer === "yes" ? "they said it's theirs" : "they said not theirs"}` : ""}</div>
                {a.cc.length > 0 && !copy && <div className="mute">Also shown to {a.cc.map((c) => `${byId.get(c.id)!.name.split(" ")[0]} (${c.why})`).join(", ")}</div>}
                {r.task && <div className="mute">For your task: {r.task}</div>}
                <div className="mute">Why them: {r.why}</div>
                <button type="button" className="org-act" onClick={() => go(r.to, r.title)}>Replay hand-off</button>
              </li>
            );
          })}</ul> : showKept && kept.length ? null : <p className="mute" style={{ marginTop: 12 }}>{person ? (person.id === FOUNDER_ID ? "Nothing kept yet." : `Nothing sent to ${person.name.split(" ")[0]} yet.`) : "Say Yes to a card and it shows up here."}</p>}
          {person && person.id !== FOUNDER_ID && <button type="button" className="org-act" onClick={() => go(person.id, "Test card")}>Watch a card travel to {person.name.split(" ")[0]}</button>}
        </aside>
      </div>
    </main>
  );
}
