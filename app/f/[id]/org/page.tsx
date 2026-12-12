"use client";
// The founder's org chart. Replays every hand-off the founder made (the card
// travels down to the person), or sends a test card to anyone in the company.
import { use, useEffect, useState } from "react";
import Link from "next/link";
import OrgTree from "@/app/OrgTree";
import { byId, FOUNDER_ID, ORG, orgPath } from "@/lib/org";
import type { Route } from "@/lib/team";
import "../go/go.css";

export default function OrgPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [routes, setRoutes] = useState<Route[]>([]);
  const [fly, setFly] = useState<{ to: string; title: string; run: number } | null>(null);
  useEffect(() => { fetch(`/api/founders/${id}/team`, { cache: "no-store" }).then((r) => r.ok ? r.json() : { routes: [] }).then((t) => setRoutes(t.routes ?? [])); }, [id]);
  const sent = routes.filter((r) => byId.has(r.to)).slice(-6).reverse();
  const go = (to: string, title: string) => setFly((f) => ({ to, title, run: (f?.run ?? 0) + 1 }));
  const x = fly ? byId.get(fly.to) : null;
  const via = fly ? orgPath(fly.to).slice(1, -1).map((k) => byId.get(k)!.name.split(" ")[0]) : [];

  return (
    <main className="go-main" style={{ maxWidth: 940 }}>
      <div className="go-top">
        <Link className="go-back" href={`/f/${id}/go`}>← Back</Link>
        <strong>Your company</strong>
        <span className="mute">{ORG.length - 1} people + you</span>
      </div>
      <p className="go-how">Every Yes goes to the person who will use it. Tap a hand-off to watch where it went.</p>
      <div className="org-bar">
        {sent.map((r) => <button key={r.id} type="button" className="org-chip" onClick={() => go(r.to, r.title)}>{byId.get(r.to)!.name.split(" ")[0]} · {r.title.slice(0, 32)}</button>)}
        <label className="org-try">Send a test card to
          <select value="" onChange={(e) => e.target.value && go(e.target.value, "Test card")}>
            <option value="">pick someone</option>
            {ORG.filter((p) => p.id !== FOUNDER_ID).map((p) => <option key={p.id} value={p.id}>{p.name}, {p.role}</option>)}
          </select>
        </label>
      </div>
      <p className="org-status" aria-live="polite">{x ? <><b>Sent to {x.name}</b> <span className="mute">{x.role}{via.length ? ` · via ${via.join(" → ")}` : ""}</span></> : <span className="mute">No card in flight.</span>}</p>
      <div className="go-card org-scroll"><OrgTree to={fly?.to} title={fly?.title} run={fly?.run} /></div>
    </main>
  );
}
