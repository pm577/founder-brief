"use client";
// Connect screen: plug in the tools the team uses. Sign-in is simulated
// (fake OAuth against the fake TheAgentCompany workspace in lib/workspace), so
// the demo shows the whole flow without any accounts or keys. Logos identify
// each product (CC0 Iconify "logos" set).
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { LOGOS } from "@/lib/workspace/logos";
import type { Provider, WsTask } from "@/lib/workspace";

type Row = Provider & { connected: boolean; at: string | null; mode: string; preview: WsTask[] };

function Logo({ id, size = 36 }: { id: string; size?: number }) {
  const l = LOGOS[id];
  return l ? <svg width={size} height={size} viewBox={`0 0 ${l.w} ${l.h}`} aria-hidden="true" dangerouslySetInnerHTML={{ __html: l.body }} /> : null;
}

export default function Connect() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [rows, setRows] = useState<Row[]>([]), [ask, setAsk] = useState<Row | null>(null);
  const [busy, setBusy] = useState(""), [err, setErr] = useState("");

  const load = useCallback(async () => {
    const r = await fetch(`/api/workspace/${id}`, { cache: "no-store" });
    if (r.ok) setRows((await r.json()).providers); else setErr("Founder not found");
  }, [id]);
  useEffect(() => { load(); }, [load]);

  async function set(provider: string, on: boolean) {
    setBusy(provider);
    const r = await fetch(`/api/workspace/${id}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ provider, on }) });
    if (r.ok) setRows((await r.json()).providers);
    setBusy(""); setAsk(null);
  }

  async function pull() {
    setBusy("pull"); setErr("");
    const r = await fetch(`/api/founders/${id}/tasks`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action: "sync", sample: false }) });
    if (r.ok) router.push(`/f/${id}/swipe`); else { setErr((await r.json().catch(() => ({}))).error ?? "Could not pull tasks"); setBusy(""); }
  }

  const n = rows.filter((r) => r.connected).length;
  return (<main><div className="w" style={{ maxWidth: 860 }}>
    <section className="card">
      <div className="row"><h2>Plug in your tools</h2><span className="tag">{n} of {rows.length} connected</span></div>
      <p className="mute">Connect the tools your team works in. The brief reads only what turns into this week's tasks, never message bodies beyond the ask. This demo signs in to a fictional workspace for {"TheAgentCompany"}: no accounts, no keys, nothing leaves the app.</p>
      <div className="row">
        <button className="ghost" type="button" disabled={!!busy || n === rows.length} onClick={() => set("all", true)}>Connect all</button>
        <button className="go" type="button" disabled={!!busy || !n} onClick={pull}>{busy === "pull" ? "Pulling your tasks and finding resources…" : "Pull my tasks"}</button>
      </div>
      {err && <div className="status err">{err}</div>}
    </section>

    {ask && <section className="card" role="dialog" aria-label={`Sign in to ${ask.label}`}>
      <div className="row"><Logo id={ask.id} size={40} /><h2>Founder Brief wants to access {ask.label}</h2></div>
      <p>Account: <b>{ask.account}</b></p>
      <p className="mute">It will be able to:</p>
      <ul>{ask.scopes.map((s) => <li key={s}><code>{s}</code></li>)}</ul>
      <p className="mute">Reads: {ask.reads}. Simulated sign-in for the demo.</p>
      <div className="row"><button className="ghost" type="button" onClick={() => setAsk(null)}>Cancel</button><button className="go" type="button" disabled={!!busy} onClick={() => set(ask.id, true)}>Allow</button></div>
    </section>}

    <div className="grid">{rows.map((p) => <section key={p.id} className="card">
      <div className="row"><Logo id={p.id} /><div><h3 style={{ margin: 0 }}>{p.label}</h3><span className="mute">{p.connected ? p.account : p.reads}</span></div>
        {p.connected ? <button className="ghost" type="button" disabled={busy === p.id} onClick={() => set(p.id, false)}>Disconnect</button>
          : <button className="go" type="button" disabled={!!busy} onClick={() => setAsk(p)}>Connect</button>}</div>
      {p.connected && <div className="log">{p.preview.length ? p.preview.map((t) => <p key={t.id}>{t.title}<br /><span className="mute">{t.why}{t.due ? ` · due ${t.due.slice(0, 10)}` : ""}</span></p>) : <p className="mute">Nothing for you this week.</p>}</div>}
    </section>)}</div>
    <p className="mute"><Link href={`/f/${id}`}>Back to your brief</Link></p>
  </div></main>);
}
