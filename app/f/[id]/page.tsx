"use client";
import { use, useCallback, useEffect, useState } from "react";
import { REASONS, RULES, removalReason, type Founder, type Issue, type PlanEntry, type Profile, type Reason, type Vote } from "@/lib/profile";
import { Header } from "../../Header";

type Rating = { vote: Vote | null; reason?: Reason | null };
const VOTES: [Vote, string][] = [["up", "Useful"], ["more", "More like this"], ["down", "Not for me"]];
const safeUrl = (u: string) => (u.startsWith("https://") ? u : undefined);

function PlanDiff({ a, b, profile }: { a: PlanEntry[]; b: PlanEntry[]; profile: Profile }) {
  const ids = [...new Set([...a.map((x) => x.id), ...b.map((x) => x.id)])];
  return (<div className="diff">{ids.map((id) => {
    const o = a.find((x) => x.id === id), n = b.find((x) => x.id === id);
    if (!o && n) return <div key={id} className="qb add"><span className="k">Added · {n.n} slot(s) · {n.label}</span>{n.query}</div>;
    if (o && !n) return <div key={id} className="qb rem"><span className="k">Removed · {o.label} · {removalReason(profile, id)}</span>{o.query}</div>;
    const ch = o!.query !== n!.query || o!.n !== n!.n || o!.startPublishedDate !== n!.startPublishedDate || o!.excludeDomains.join() !== n!.excludeDomains.join() || o!.objective !== n!.objective;
    return (<div key={id} className={`qb ${ch ? "chg" : ""}`}>
      <span className="k">{ch ? "Changed" : "Same"} · {o!.n}→{n!.n} slot(s) · {n!.label}</span>{n!.query}
      {o!.query !== n!.query && <div className="mute" style={{ marginTop: 6 }}>was: {o!.query}</div>}
      {o!.startPublishedDate !== n!.startPublishedDate && <div className="mute" style={{ marginTop: 6 }}>published after: {o!.startPublishedDate} → {n!.startPublishedDate}</div>}
      {o!.excludeDomains.join() !== n!.excludeDomains.join() && <div className="mute" style={{ marginTop: 6 }}>excludeDomains: {n!.excludeDomains.join(", ") || "none"}</div>}
      {o!.objective !== n!.objective && <div className="mute" style={{ marginTop: 6 }}>objective now: {n!.objective}</div>}
    </div>);
  })}</div>);
}

function IssueCard({ f, k, live, ratings, setRating, free, setFree, onSubmit, busy, err }: {
  f: Founder; k: number; live: boolean; ratings: Record<number, Rating>; setRating: (i: number, r: Rating) => void;
  free: string; setFree: (s: string) => void; onSubmit: () => void; busy: boolean; err: string;
}) {
  const is: Issue = f.issues[k], prev = f.issues[k - 1];
  const changed = new Set(is.events.map((e) => e.topic).filter(Boolean));
  return (<section className="card" id={`iss${k}`}>
    <div className="row"><h2>Issue {is.no}</h2><span className="mute">{is.items.length} items · {new Date(is.at).toLocaleString()}</span></div>
    {prev ? (<>
      <h3>What changed and why</h3>
      <ul className="log">{is.events.length ? is.events.map((e, i) => (
        <li key={i}><b>{e.field}</b>: {e.before !== "" && <>{e.before} → </>}{e.after}<div className="why">{e.why}{e.source === "free_text" ? " (read by Claude)" : ""}</div></li>
      )) : <li>No feedback given, so nothing changed except that sent links are not repeated.</li>}</ul>
      <h3>What we searched for this time</h3>
      <PlanDiff a={prev.plan} b={is.plan} profile={f.snapshots[k] ?? f.profile} />
    </>) : (
      <details><summary className="mute">What we searched for</summary>
        <div className="diff" style={{ marginTop: 10 }}>{is.plan.map((x) => <div key={x.id} className="qb"><span className="k">{x.label} · {x.n} slot(s) · published after {x.startPublishedDate}</span>{x.query}</div>)}</div>
      </details>
    )}
    {is.notes.length > 0 && <p className="mute">{is.notes.join(" · ")}</p>}
    {live && <a className="btn go swipe-cta" href={`/f/${f.id}/swipe`}>Swipe this issue <span aria-hidden="true">→</span></a>}
    <h3>{prev ? "The issue" : "Your issue"}</h3>
    {is.items.map((a, i) => {
      const r = live ? ratings[i] ?? { vote: a.vote ?? null, reason: a.reason ?? null } : { vote: a.vote ?? null, reason: a.reason ?? null };
      const hit = prev && changed.has(a.topic);
      return (<div className="item" key={a.url} id={live ? `item-${i}` : undefined}>
        <span className={`tag ${hit ? "new" : ""}`}>{a.topicLabel}{hit ? " · changed by your feedback" : ""}</span>
        <h3><a href={safeUrl(a.url)} target="_blank" rel="noopener noreferrer">{a.title}</a></h3>
        <div className="mute">{a.domain}{a.date ? " · " + a.date.slice(0, 10) : ""}{a.preferred ? " · preferred source" : ""}</div>
        <p style={{ margin: "6px 0 0" }}>{a.take}</p>
        {live ? (<>
          <div className="pulse">{VOTES.map(([v, l]) => (
            <button key={v} type="button" className="chip s" aria-pressed={r.vote === v} onClick={() => setRating(i, { vote: r.vote === v ? null : v, reason: v === "down" ? r.reason : null })}>{l}</button>
          ))}</div>
          {r.vote === "down" && <div className="reasons chips">{(Object.keys(REASONS) as Reason[]).map((x) => (
            <button key={x} type="button" className="chip s" aria-pressed={r.reason === x} onClick={() => setRating(i, { vote: "down", reason: x })}>{REASONS[x]}</button>
          ))}</div>}
        </>) : r.vote && <div className="why">You said: {VOTES.find((v) => v[0] === r.vote)![1]}{r.reason ? " · " + REASONS[r.reason] : ""}</div>}
      </div>);
    })}
    {!is.items.length && <p className="err">No results came back. Check the notes above.</p>}
    {live && (<>
      <h3>Pulse check</h3>
      <label className="q" htmlFor="free">What do you want more of next issue?</label>
      <input type="text" id="free" value={free} onChange={(e) => setFree(e.target.value)} placeholder="e.g. how other HR-tech founders priced their first enterprise deal" maxLength={500} />
      <button className="go" type="button" onClick={onSubmit} disabled={busy}>{busy ? "Updating profile and searching the web…" : `Update my profile and build issue ${is.no + 1}`}</button>
      {err && <div className="status err">{err}</div>}
    </>)}
  </section>);
}

function ProfilePanel({ p, prev }: { p: Profile; prev?: Profile }) {
  return (<section className="card"><h2>Profile</h2>
    <p className="mute">Topic weights decide how many of the six slots each topic gets. The dark mark is the weight before the last pulse check.</p>
    <p className="mute">{p.stage} · {p.sector} · last {p.recency} days</p>
    {[...p.topics].sort((a, b) => b.weight - a.weight).map((t) => {
      const b = prev?.topics.find((x) => x.id === t.id)?.weight;
      return (<div className="bar" key={t.id}><span>{t.label}</span><b>{t.weight.toFixed(2)}</b>
        <div className="track"><div className="fill" style={{ width: `${t.weight * 100}%` }} />{b != null && b !== t.weight && <div className="ghostm" style={{ left: `calc(${b * 100}% - 1px)` }} />}</div></div>);
    })}
    {p.prefer.length > 0 && <p className="mute">Preferred: {p.prefer.join(", ")}</p>}
    {p.avoid.length > 0 && <p className="mute">Excluded: {p.avoid.join(", ")}</p>}
  </section>);
}

export default function FounderPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [f, setF] = useState<Founder | null>(null);
  const [loadErr, setLoadErr] = useState("");
  const [ratings, setRatings] = useState<Record<number, Rating>>({});
  const [free, setFree] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [sendMsg, setSendMsg] = useState("");

  const load = useCallback(async () => {
    const r = await fetch(`/api/founders/${id}`, { cache: "no-store" });
    if (!r.ok) { setLoadErr("This brief doesn't exist."); return; }
    setF(await r.json()); setRatings({});
  }, [id]);
  useEffect(() => { load(); }, [load]);

  async function submit() {
    if (!f) return;
    setBusy(true); setErr("");
    const is = f.issues.at(-1)!;
    const all = Object.fromEntries(is.items.map((a, i) => [i, ratings[i] ?? { vote: a.vote ?? null, reason: a.reason ?? null }]));
    const r = await fetch(`/api/founders/${id}/feedback`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ issue: is.no, ratings: all, free }) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) { setErr(j.error ?? "Something went wrong"); setBusy(false); return; }
    await load(); setFree(""); setBusy(false);
    setTimeout(() => document.getElementById(`iss${is.no}`)?.scrollIntoView({ behavior: "smooth" }), 50);
  }
  async function send() {
    setSendMsg("Sending…");
    const r = await fetch(`/api/founders/${id}/send`, { method: "POST" });
    const j = await r.json().catch(() => ({}));
    setSendMsg(r.ok ? "Sent." : j.error ?? "Failed");
  }

  if (loadErr) return <main><div className="w"><p className="err">{loadErr}</p></div></main>;
  if (!f) return <main><div className="w"><p className="mute">Loading…</p></div></main>;
  const n = f.issues.length;
  return (<>
    <Header step={n > 1 ? 3 : 2} />
    <main><div className="w grid">
      <div>
        {[...f.issues.keys()].reverse().map((k) => (
          <IssueCard key={k} f={f} k={k} live={k === n - 1} ratings={ratings} setRating={(i, r) => setRatings((x) => ({ ...x, [i]: r }))}
            free={free} setFree={setFree} onSubmit={submit} busy={busy} err={err} />
        ))}
      </div>
      <aside>
        <section className="card"><h2>The librarian</h2><p className="mute">Who already built what you&apos;re working on this week, how Anthropic and OpenAI approach it, and one suggestion per task.</p><a className="btn go" href={`/f/${f.id}/library`}>Open the librarian →</a></section>
        <ProfilePanel p={f.profile} prev={n > 1 ? f.snapshots[n - 2] : undefined} />
        {f.email && <section className="card"><h2>Email</h2><p className="mute">Send this issue to {f.email} with one-click ratings.</p><button className="ghost" onClick={send}>Send issue {n}</button><div className="status">{sendMsg}</div></section>}
        <section className="card"><h2>Update rules</h2>
          <p className="mute">Deterministic, so every change can be explained. Claude only reads free-text answers into the same rule format.</p>
          <ul className="log">{RULES.map(([a, b]) => <li key={a}><b>{a}</b>: {b}</li>)}</ul>
        </section>
      </aside>
    </div></main>
  </>);
}
