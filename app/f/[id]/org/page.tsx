"use client";
// The whole company, and what the founder has sent to whom. Every person shows
// how many items they've received; click someone to see their inbox. Picking a
// hand-off replays its flight down the org chart.
import { use, useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import OrgTree from "@/app/OrgTree";
import { Avatar } from "@/app/Visuals";
import { byId, FOUNDER_ID, ORG, orgPath } from "@/lib/org";
import type { Route } from "@/lib/team";
import "../go/go.css";

const when = (iso: string) => new Date(iso).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

export default function OrgPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [routes, setRoutes] = useState<Route[]>([]);
  const [picked, setPicked] = useState("");
  const [fly, setFly] = useState<{ to: string; title: string; run: number } | null>(null);
  const load = useCallback(() => fetch(`/api/founders/${id}/team`, { cache: "no-store" }).then((r) => r.ok ? r.json() : { routes: [] }).then((t) => setRoutes(t.routes ?? [])), [id]);
  useEffect(() => { load(); const t = setInterval(load, 5000); return () => clearInterval(t); }, [load]);

  const inOrg = useMemo(() => routes.filter((r) => byId.has(r.to)).sort((a, b) => b.at.localeCompare(a.at)), [routes]);
  const counts = useMemo(() => inOrg.reduce<Record<string, number>>((m, r) => ((m[r.to] = (m[r.to] ?? 0) + 1), m), {}), [inOrg]);
  const go = (to: string, title: string) => setFly((f) => ({ to, title, run: (f?.run ?? 0) + 1 }));
  const person = picked ? byId.get(picked) : null;
  const list = person ? inOrg.filter((r) => r.to === picked) : inOrg;
  const via = (to: string) => orgPath(to).slice(1, -1).map((k) => byId.get(k)!.name.split(" ")[0]);
  const people = Object.keys(counts).length;

  return (
    <main className="go-main" style={{ maxWidth: 1240 }}>
      <div className="go-top">
        <Link className="go-back" href={`/f/${id}/go`}>← Back</Link>
        <strong>Your company</strong>
        <span className="mute">{ORG.length - 1} people + you</span>
      </div>
      <p className="go-how">{inOrg.length ? `${inOrg.length} item${inOrg.length > 1 ? "s" : ""} sent to ${people} ${people > 1 ? "people" : "person"}.` : "Nothing sent yet."} Click anyone to see what they've received.</p>
      <div className="org-grid">
        <div className="go-card org-scroll">
          <OrgTree to={fly?.to} title={fly?.title} run={fly?.run} counts={counts} picked={picked} onPick={(k) => setPicked((p) => (p === k || k === FOUNDER_ID ? "" : k))} />
        </div>
        <aside className="go-card org-inbox" aria-live="polite">
          {person ? <>
            <h2 className="org-who"><Avatar id={person.id} size={36} />{person.name}</h2>
            <div className="mute">{person.role}{via(person.id).length ? ` · reports via ${via(person.id).join(" → ")}` : ""}</div>
            <button type="button" className="org-act" onClick={() => setPicked("")}>Show everyone</button>
          </> : <>
            <h2>Everything you've sent</h2>
            <div className="mute">Newest first. Tap one to watch where it went.</div>
          </>}
          {list.length ? <ul>{list.map((r) => {
            const m = byId.get(r.to)!;
            return (
              <li key={r.id}>
                <a href={r.url} target="_blank" rel="noreferrer">{r.title}</a>
                <div className="mute">{person ? "" : `To ${m.name} · `}{when(r.at)} · {r.topicLabel}{r.answer ? ` · ${r.answer === "yes" ? "they said it's theirs" : "they said not theirs"}` : ""}</div>
                {r.task && <div className="mute">For your task: {r.task}</div>}
                <div className="mute">Why them: {r.why}</div>
                <button type="button" className="org-act" onClick={() => go(r.to, r.title)}>Replay hand-off</button>
              </li>
            );
          })}</ul> : <p className="mute" style={{ marginTop: 12 }}>{person ? `Nothing sent to ${person.name.split(" ")[0]} yet.` : "Say Yes to a card and it shows up here."}</p>}
          {person && <button type="button" className="org-act" onClick={() => go(person.id, "Test card")}>Watch a card travel to {person.name.split(" ")[0]}</button>}
        </aside>
      </div>
    </main>
  );
}
