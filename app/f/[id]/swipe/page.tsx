"use client";
// Swipe through the latest issue: right = Useful, left = Not for me (pick a
// reason), up = More like this, down = Delegate (the app picks the teammate).
// Arrow keys do the same. Submitting routes delegations first, then sends the
// ratings through the normal feedback rules and opens the next issue.
import { use, useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { REASONS, type Founder, type Item, type Reason, type Vote } from "@/lib/profile";
import type { Route, Suggestion, Teammate } from "@/lib/team";
import type { Task, TaskCard } from "@/lib/tasks";
import { Header } from "../../../Header";
import "./swipe.css";

type Act = { kind: "vote"; vote: Vote; reason?: Reason | null } | { kind: "delegate"; to: string; name: string; why: string } | { kind: "keep" };
type DeckView = { tasks: Task[]; cards: TaskCard[]; round: number; sources: { calendar: boolean; notion: boolean }; suggestions: Suggestion[] };
type Card = Item & { task?: string; due?: string | null };
type TeamView = { team: Teammate[]; routes: Route[]; owners: Record<string, { to: string; count: number }>; suggestions: Suggestion[]; sending: boolean };
type Dir = "right" | "left" | "up" | "down";
const LABEL: Record<Dir, string> = { right: "Useful", left: "Not for me", up: "More like this", down: "Delegate" };
const T = 90;

export default function SwipePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const [f, setF] = useState<Founder | null>(null);
  const [tv, setTv] = useState<TeamView | null>(null);
  const [dv, setDv] = useState<DeckView | null>(null);
  const [mode, setMode] = useState<"tasks" | "issue">("tasks");
  const [taskIn, setTaskIn] = useState("");
  const [acts, setActs] = useState<Act[]>([]);
  const [askReason, setAskReason] = useState(false);
  const [drag, setDrag] = useState({ x: 0, y: 0, on: false });
  const [toast, setToast] = useState("");
  const [free, setFree] = useState("");
  const [busy, setBusy] = useState("");
  const [err, setErr] = useState("");
  const [form, setForm] = useState({ name: "", role: "", email: "", url: "" });
  const start = useRef<{ x: number; y: number } | null>(null);

  const load = useCallback(async () => {
    const [a, b, c] = await Promise.all([fetch(`/api/founders/${id}`, { cache: "no-store" }), fetch(`/api/founders/${id}/team`, { cache: "no-store" }), fetch(`/api/founders/${id}/tasks`, { cache: "no-store" })]);
    if (!a.ok) { setErr("This brief doesn't exist."); return; }
    setF(await a.json()); setTv(await b.json()); setDv(await c.json());
  }, [id]);
  useEffect(() => { load(); }, [load]);

  async function team(body: object) {
    setBusy("team"); setErr("");
    const r = await fetch(`/api/founders/${id}/team`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
    const j = await r.json().catch(() => ({}));
    if (r.ok) setTv(j); else setErr(j.error ?? "Failed");
    setBusy("");
  }

  async function tasks(body: object, label: string) {
    setBusy(label); setErr("");
    const r = await fetch(`/api/founders/${id}/tasks`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
    const j = await r.json().catch(() => ({}));
    if (r.ok) { setDv(j); setActs([]); if (j.notes?.length) setToast(j.notes.join(" · ")); } else setErr(j.error ?? "Failed");
    setBusy("");
    return r.ok ? j : null;
  }

  const is = f?.issues.at(-1);
  const cards: Card[] = mode === "tasks" ? dv?.cards ?? [] : is?.items ?? [];
  const sugg: Suggestion[] = (mode === "tasks" ? dv?.suggestions : tv?.suggestions) ?? [];
  const i = acts.length;
  const item = cards[i];
  const done = cards.length > 0 && i >= cards.length;

  const commit = useCallback((d: Dir) => {
    if (!item || askReason) return;
    setDrag({ x: 0, y: 0, on: false });
    if (d === "left") { setAskReason(true); return; }
    if (d === "down") {
      const s = sugg[i];
      if (!s) { setActs((a) => [...a, { kind: "keep" }]); setToast(tv?.team.length ? "No teammate fits this one, so it stays with you." : "Add your team first to delegate."); return; }
      setActs((a) => [...a, { kind: "delegate", to: s.to, name: s.name, why: s.why }]);
      setToast(`→ ${s.name}: ${s.why}`);
      return;
    }
    setActs((a) => [...a, { kind: "vote", vote: d === "right" ? "up" : "more" }]);
    setToast(LABEL[d]);
  }, [item, askReason, tv, sugg, i]);

  const reason = (r: Reason | null) => { setActs((a) => [...a, { kind: "vote", vote: "down", reason: r }]); setAskReason(false); setToast(`Not for me${r ? " · " + REASONS[r] : ""}`); };
  const undo = () => { setAskReason(false); setActs((a) => a.slice(0, -1)); setToast(""); };

  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.tagName === "INPUT") return;
      const m: Record<string, Dir> = { ArrowRight: "right", ArrowLeft: "left", ArrowUp: "up", ArrowDown: "down" };
      if (m[e.key]) { e.preventDefault(); commit(m[e.key]); }
      if (e.key === "Backspace") undo();
    };
    window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k);
  }, [commit]);
  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(""), 2600); return () => clearTimeout(t); }, [toast]);

  const dirOf = (x: number, y: number): Dir | null => Math.abs(x) > Math.abs(y) ? (x > T ? "right" : x < -T ? "left" : null) : (y < -T ? "up" : y > T ? "down" : null);
  const live = dirOf(drag.x, drag.y);

  async function submitTasks() {
    if (!dv) return;
    const payload = acts.map((a, idx) => ({ key: dv.cards[idx].key, ...(a.kind === "vote" ? { kind: "vote", vote: a.vote, reason: a.reason ?? null } : a.kind === "delegate" ? { kind: "delegate", to: a.to } : { kind: "keep" }) }));
    const n = acts.filter((a) => a.kind === "delegate").length;
    const j = await tasks({ action: "submit", round: dv.round, acts: payload }, n ? `Delegating ${n} task${n > 1 ? "s" : ""} with podcast picks…` : "Saving…");
    if (j) { const r = await fetch(`/api/founders/${id}/team`, { cache: "no-store" }); setTv(await r.json()); setToast(`${j.result?.events?.length ?? 0} profile change(s) queued for your next issue${n ? `, ${n} delegated` : ""}.`); }
  }

  async function submit() {
    if (mode === "tasks") return submitTasks();
    if (!f || !is) return;
    setErr("");
    const picks = acts.flatMap((a, idx) => a.kind === "delegate" ? [{ idx, to: a.to }] : []);
    if (picks.length) {
      setBusy(`Emailing ${picks.length} delegation${picks.length > 1 ? "s" : ""} with podcast picks…`);
      const r = await fetch(`/api/founders/${id}/delegate`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ issue: is.no, picks }) });
      if (!r.ok) { setErr((await r.json().catch(() => ({}))).error ?? "Delegation failed"); setBusy(""); return; }
    }
    setBusy("Updating your profile and searching the web for the next issue…");
    const ratings = Object.fromEntries(is.items.map((_, idx) => {
      const a = acts[idx];
      return [idx, a?.kind === "vote" ? { vote: a.vote, reason: a.reason ?? null } : { vote: null, reason: null }];
    }));
    const r = await fetch(`/api/founders/${id}/feedback`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ issue: is.no, ratings, free }) });
    if (!r.ok) { setErr((await r.json().catch(() => ({}))).error ?? "Something went wrong"); setBusy(""); return; }
    router.push(`/f/${id}`);
  }

  if (err && !f) return <main><div className="w"><p className="err">{err}</p></div></main>;
  if (!f || !is || !tv) return <main><div className="w"><p className="mute">Loading…</p></div></main>;
  const rot = drag.x / 18;

  return (<>
    <Header step={3} />
    <main><div className="w grid">
      <div>
        <section className="card sw">
          <div className="chips sw-mode">
            <button type="button" className="chip s" aria-pressed={mode === "tasks"} onClick={() => { setMode("tasks"); setActs([]); setAskReason(false); }}>Your tasks this week</button>
            <button type="button" className="chip s" aria-pressed={mode === "issue"} onClick={() => { setMode("issue"); setActs([]); setAskReason(false); }}>Issue {is.no}</button>
          </div>
          <div className="row"><h2>{mode === "tasks" ? "Help for your tasks" : `Issue ${is.no}`}</h2><span className="mute">{cards.length ? `${Math.min(i + 1, cards.length)} / ${cards.length} · ` : ""}<a href={`/f/${id}`}>list view</a></span></div>
          {mode === "tasks" && !cards.length && dv && (<div className="sw-empty">
            <p className="mute">Plug in your systems and the deck fills with resources for what you're actually doing this week: how other companies handled it, playbooks, podcasts. Swipe down on one and it goes to the teammate who should own that task.</p>
            <p className="mute">Connected: Calendar {dv.sources.calendar ? "on" : "off (GCAL_ICS_URL)"} · Notion tasks {dv.sources.notion ? "on" : "off (NOTION_TASKS_DB_ID)"}</p>
            <div className="sw-row">
              <button type="button" className="go" disabled={!!busy} onClick={() => tasks({ action: "sync", sample: !dv.sources.calendar && !dv.sources.notion }, "Reading your systems and searching the web per task…")}>{busy || (dv.sources.calendar || dv.sources.notion ? "Pull my tasks" : "Use a sample week")}</button>
            </div>
            <div className="sw-row"><input type="text" placeholder="Or type a task, e.g. Prepare board meeting deck" value={taskIn} onChange={(e) => setTaskIn(e.target.value)} maxLength={120} />
              <button type="button" className="ghost" disabled={!!busy || taskIn.trim().length < 2} onClick={async () => { if (await tasks({ action: "add", title: taskIn.trim() }, "Searching the web for this task…")) setTaskIn(""); }}>Add</button></div>
            {dv.tasks.length > 0 && <p className="mute">Tasks: {dv.tasks.map((t) => t.title).join(" · ")}</p>}
          </div>)}
          {!done && item && (<>
            <div className="sw-stage">
              {cards[i + 1] && <div className="sw-card back" aria-hidden><span className="tag">{cards[i + 1].topicLabel}</span><h3>{cards[i + 1].title}</h3></div>}
              <div className={`sw-card ${drag.on ? "drag" : ""}`} data-dir={live ?? undefined}
                style={{ transform: `translate(${drag.x}px, ${drag.y}px) rotate(${rot}deg)` }}
                onPointerDown={(e) => { if ((e.target as HTMLElement).closest("a,button")) return; start.current = { x: e.clientX, y: e.clientY }; (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); setDrag({ x: 0, y: 0, on: true }); }}
                onPointerMove={(e) => { if (start.current) setDrag({ x: e.clientX - start.current.x, y: e.clientY - start.current.y, on: true }); }}
                onPointerUp={() => { const d = dirOf(drag.x, drag.y); start.current = null; if (d) commit(d); else setDrag({ x: 0, y: 0, on: false }); }}
                onPointerCancel={() => { start.current = null; setDrag({ x: 0, y: 0, on: false }); }}>
                {live && <span className={`sw-stamp ${live}`}>{live === "down" && sugg[i] ? `→ ${sugg[i]!.name.split(" ")[0]}` : LABEL[live]}</span>}
                {item.task ? <div className="sw-task">For your task: <b>{item.task}</b>{item.due ? ` · ${new Date(item.due).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" })}` : ""}</div> : <span className="tag">{item.topicLabel}</span>}
                <h3><a href={item.url.startsWith("https://") ? item.url : undefined} target="_blank" rel="noopener noreferrer">{item.title}</a></h3>
                <div className="mute">{item.domain}{item.date ? " · " + item.date.slice(0, 10) : ""}</div>
                <p>{item.take}</p>
                {sugg[i] && <div className="sw-hint">Swipe down to {item.task ? "hand this task" : "send this"} to <b>{sugg[i]!.name}</b>: {sugg[i]!.why}</div>}
              </div>
            </div>
            {askReason ? (
              <div className="chips sw-reasons"><span className="mute">Why not?</span>
                {(Object.keys(REASONS) as Reason[]).map((r) => <button key={r} type="button" className="chip s" onClick={() => reason(r)}>{REASONS[r]}</button>)}
                <button type="button" className="chip s" onClick={() => reason(null)}>Skip</button>
              </div>
            ) : (
              <div className="sw-btns">
                <button type="button" className="ghost" onClick={() => commit("left")}>← Not for me</button>
                <button type="button" className="ghost" onClick={() => commit("up")}>↑ More like this</button>
                <button type="button" className="ghost" onClick={() => commit("down")}>↓ Delegate</button>
                <button type="button" className="ghost" onClick={() => commit("right")}>Useful →</button>
              </div>
            )}
            <p className="mute sw-keys">Drag the card, or use the arrow keys. Backspace undoes. {i > 0 && <button type="button" className="linkish" onClick={undo}>Undo</button>}</p>
          </>)}
          {done && (<>
            <h3>Your swipes</h3>
            <ul className="log">{acts.map((a, idx) => (
              <li key={idx}><b>{cards[idx].task ? `${cards[idx].task}: ` : ""}{cards[idx].title.slice(0, 80)}</b>
                <div className="why">{a.kind === "delegate" ? `Delegated to ${a.name} (${a.why})` : a.kind === "keep" ? "Kept, no rating" : `${a.vote === "up" ? "Useful" : a.vote === "more" ? "More like this" : "Not for me"}${a.kind === "vote" && a.reason ? " · " + REASONS[a.reason] : ""}`}</div></li>
            ))}</ul>
            {mode === "issue" && <><label className="q" htmlFor="free">What do you want more of next issue?</label>
            <input id="free" type="text" value={free} onChange={(e) => setFree(e.target.value)} maxLength={500} placeholder="optional" /></>}
            <button className="go" type="button" disabled={!!busy} onClick={submit}>{busy || (mode === "tasks" ? "Delegate and learn from my swipes" : `Delegate and build issue ${is.no + 1}`)}</button>
            <button className="ghost" type="button" onClick={undo} disabled={!!busy}>Undo last</button>
            {acts.some((a) => a.kind === "delegate") && <p className="mute">{tv.sending ? "Delegations are emailed for real." : "Dry run: delegation emails are saved to data/outbox/, nothing is sent. Set DELEGATE_SEND=1 with Resend to send."}</p>}
          </>)}
          {err && <div className="status err">{err}</div>}
          {toast && <div className="sw-toast" role="status">{toast}</div>}
        </section>
      </div>

      <aside>
        <section className="card"><h2>Your team</h2>
          <p className="mute">Swipe down and the app picks who gets it: routing history first, then who covers the topic, then keyword overlap with their role and public footprint. Two items on one topic to the same person makes them its owner.</p>
          {tv.team.map((m) => {
            const owns = Object.entries(tv.owners).filter(([, o]) => o.to === m.id).map(([t]) => t);
            return (<div className="sw-mate" key={m.id}>
              <div><b>{m.name}</b> <span className="mute">· {m.role}{m.sample ? " · sample" : ""}</span></div>
              <div className="mute">{m.focus.slice(0, 5).join(", ")}{owns.length ? ` · owns ${owns.join(", ")}` : ""}</div>
              {m.footprint.length > 0 && <div className="mute">Found: {m.footprint.map((x) => <a key={x.url} href={x.url} target="_blank" rel="noopener noreferrer">{x.title.slice(0, 40)}</a>)}</div>}
              <div className="sw-row">
                {!m.sample && <button type="button" className="linkish" disabled={!!busy} onClick={() => team({ action: "enrich", id: m.id })}>Look up</button>}
                <button type="button" className="linkish" disabled={!!busy} onClick={() => team({ action: "remove", id: m.id })}>Remove</button>
              </div>
            </div>);
          })}
          {!tv.team.length && <button type="button" className="ghost" disabled={!!busy} onClick={() => team({ action: "sample" })}>Use a sample team</button>}
          <details style={{ marginTop: 12 }}><summary className="mute">Add a teammate</summary>
            <input type="text" placeholder="Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            <input type="text" placeholder="Role, e.g. Head of Sales" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })} />
            <input type="email" placeholder="Email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            <input type="text" placeholder="Public page (https://…), optional" value={form.url} onChange={(e) => setForm({ ...form, url: e.target.value })} />
            <button type="button" className="ghost" disabled={!!busy || !form.name || !form.role} onClick={async () => { await team({ action: "add", ...form }); setForm({ name: "", role: "", email: "", url: "" }); }}>Add</button>
          </details>
        </section>
        {tv.routes.length > 0 && <section className="card"><h2>Delegated so far</h2>
          <p className="mute"><a href={`/f/${id}/mvp`}>Turn a delegation into an MVP →</a></p>
          <ul className="log">{tv.routes.slice(-6).reverse().map((r) => (
            <li key={r.id}><b>{r.task ? `${r.task.slice(0, 50)}: ` : ""}{r.title.slice(0, 60)}</b> → {tv.team.find((m) => m.id === r.to)?.name ?? r.to}{r.answer ? ` · ${r.answer === "yes" ? "confirmed" : "not theirs"}` : ""}
              <div className="why">{r.podcasts.length ? `+ ${r.podcasts.length} podcast episode(s) · ` : ""}{r.delivery}</div></li>
          ))}</ul>
        </section>}
      </aside>
    </div></main>
  </>);
}
