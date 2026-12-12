"use client";
// Layer 3: every delegated item can become a small MVP for the teammate who got
// it. One click (or the teammate's "Yes" in the delegation email) drafts a
// one-page prototype and a one-screen spec and sends both to that teammate.
import { use, useCallback, useEffect, useState } from "react";
import type { Mvp } from "@/lib/mvp";
import type { Route, Teammate } from "@/lib/team";
import { Header } from "../../../Header";

type View = { routes: Route[]; team: Teammate[]; mvps: Omit<Mvp, "html">[]; sending: boolean };

export default function MvpPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [v, setV] = useState<View | null>(null);
  const [busy, setBusy] = useState("");
  const [err, setErr] = useState("");
  const [open, setOpen] = useState<string | null>(null);

  const load = useCallback(async () => {
    const r = await fetch(`/api/founders/${id}/mvp`, { cache: "no-store" });
    if (!r.ok) { setErr("This brief doesn't exist."); return; }
    const x: View = await r.json(); setV(x);
    setOpen((o) => o ?? x.mvps.at(-1)?.id ?? null);
  }, [id]);
  useEffect(() => { load(); }, [load]);

  async function build(route: string) {
    setBusy(route); setErr("");
    const r = await fetch(`/api/founders/${id}/mvp`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ route }) });
    const x = await r.json();
    if (!r.ok) setErr(x.error ?? "Build failed"); else { setV(x); setOpen(x.mvps.find((m: Mvp) => m.routeId === route)?.id ?? null); }
    setBusy("");
  }

  if (!v) return <main><div className="w"><p className={err ? "err" : "mute"}>{err || "Loading…"}</p></div></main>;
  const name = (to: string) => v.team.find((m) => m.id === to)?.name ?? to;
  const shown = v.mvps.find((m) => m.id === open);

  return (<>
    <Header step={3} />
    <main><div className="w grid">
      <div>
        <section className="card">
          <div className="row"><h2>From suggestion to MVP</h2><span className="mute"><a href={`/f/${id}/swipe`}>swipe view</a> · <a href={`/f/${id}`}>issue</a></span></div>
          <p className="mute">Each item you delegated can become a small prototype the teammate can try this week. It is also built automatically when a teammate answers “Yes” to a delegation.</p>
          {!v.routes.length && <p>Nothing delegated yet. Swipe an item down in the <a href={`/f/${id}/swipe`}>swipe view</a> first.</p>}
          <ul className="log">{[...v.routes].reverse().map((r) => {
            const m = v.mvps.find((x) => x.routeId === r.id);
            return (<li key={r.id}>
              <b>{r.title.slice(0, 80)}</b> → {name(r.to)}{r.answer ? ` · ${r.answer === "yes" ? "confirmed" : "not theirs"}` : ""}
              <div className="why">{m
                ? <>MVP: <a href="#" onClick={(e) => { e.preventDefault(); setOpen(m.id); }}>{m.spec.name}</a>{m.answer ? ` · ${m.answer === "build" ? "they're trying it" : "parked"}` : ""}</>
                : <button type="button" className="ghost" disabled={!!busy} onClick={() => build(r.id)}>{busy === r.id ? "Drafting prototype…" : `Make an MVP for ${name(r.to).split(" ")[0]}`}</button>}</div>
            </li>);
          })}</ul>
          {err && <p className="err">{err}</p>}
        </section>
        {shown && <section className="card">
          <div className="row"><h2>{shown.spec.name}</h2><a className="mute" href={`/api/mvp?founder=${id}&mvp=${shown.id}`} target="_blank" rel="noopener">open full page</a></div>
          <iframe title={shown.spec.name} sandbox="allow-scripts" src={`/api/mvp?founder=${id}&mvp=${shown.id}`} style={{ width: "100%", height: 520, border: "1px solid var(--line)", borderRadius: 6, background: "#fff" }} />
        </section>}
      </div>
      <aside>{shown && <section className="card">
        <h2>Spec</h2>
        <p><b>Problem.</b> {shown.spec.problem}</p>
        <p><b>What the source does.</b> {shown.spec.reference}</p>
        <p><b>Steps</b></p><ol>{shown.spec.steps.map((s) => <li key={s}>{s}</li>)}</ol>
        <p><b>End of week one.</b> {shown.spec.firstWeek}</p>
        <p><b>Success.</b> {shown.spec.metric}</p>
        {shown.spec.risks.length > 0 && <><p><b>Could fail because</b></p><ul>{shown.spec.risks.map((s) => <li key={s}>{s}</li>)}</ul></>}
        <p className="mute">Sent to {name(shown.to)} · {shown.source === "claude" ? "drafted by Claude" : "template (Claude not configured)"} · {shown.trigger === "teammate_yes" ? "after their Yes" : "on your request"}<br />{shown.delivery}</p>
      </section>}
      {!v.sending && <p className="mute">Dry run: MVP emails are saved to data/outbox/, nothing is sent. Set DELEGATE_SEND=1 with Resend to send.</p>}
      </aside>
    </div></main>
  </>);
}
