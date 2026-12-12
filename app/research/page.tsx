"use client";
// Name-only onboarding: type your name, We research you, you correct the
// proposed profile, then the first issue is built from it. Uses the existing
// classes (.card, .chip, .go, .ghost, .mute, .tag, .log) so it follows the theme.
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { STYLES, TOPICS, type StyleKey, type TopicKey } from "@/lib/profile";
import { match } from "@/lib/integrations/rules";
import type { Deep, Lane, Proposal } from "@/lib/research";
import { Header } from "../Header";

type DeepState = { status: string; structured: Deep | null; citations: { field: string; urls: string[]; confidence: string | null }[]; error: string | null };

export default function Research() {
  const router = useRouter();
  const [name, setName] = useState(""), [company, setCompany] = useState(""), [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false), [err, setErr] = useState("");
  const [lanes, setLanes] = useState<Lane[] | null>(null), [p, setP] = useState<Proposal | null>(null);
  const [runId, setRunId] = useState<string | null>(null), [deep, setDeep] = useState<DeepState | null>(null);
  const [form, setForm] = useState({ stage: "seed", sector: "", focus: "", github: "", site: "", email: "" });
  const [topics, setTopics] = useState<TopicKey[]>([]), [style, setStyle] = useState<StyleKey>("tactical");
  const touched = useRef(new Set<string>());

  const set = (k: keyof typeof form, v: string, byUser = true) => { if (byUser) touched.current.add(k); setForm((f) => ({ ...f, [k]: v })); };
  const fill = (k: keyof typeof form, v?: string) => { if (v && !touched.current.has(k)) set(k, v, false); };

  async function run(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setErr(""); setLanes(null); setP(null); setDeep(null); setRunId(null); touched.current.clear();
    const r = await fetch("/api/research", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ name, company: company || undefined, consent, deep: true }) });
    const j = await r.json().catch(() => ({}));
    setBusy(false);
    if (!r.ok) { setErr(j.error ?? "Research failed"); return; }
    setLanes(j.lanes); setP(j.proposal); setRunId(j.runId);
    const q: Proposal = j.proposal;
    // A company match that doesn't mention the founder may be a namesake: show it, don't prefill it.
    const sure = (w: string) => !w.includes("check this is yours");
    fill("stage", q.stage.value); fill("github", q.github.value);
    if (sure(q.sector.why)) fill("sector", q.sector.value);
    if (sure(q.site.why)) fill("site", q.site.value);
    if (!touched.current.has("topics")) setTopics(q.topics.value);
  }

  // Poll the deep run; fill only fields the founder hasn't edited.
  useEffect(() => {
    if (!runId) return;
    let stop = false;
    const tick = async () => {
      const r = await fetch(`/api/research/${runId}`, { cache: "no-store" });
      const j: DeepState = await r.json().catch(() => ({ status: "failed", structured: null, citations: [], error: "bad response" }));
      if (stop) return;
      setDeep(j);
      if (j.status === "completed" && j.structured) {
        const s = j.structured;
        fill("sector", s.sector); fill("focus", s.currentFocus); fill("github", s.github); fill("site", s.companyUrl);
        if (s.stage && !/unknown/i.test(s.stage)) fill("stage", /pre/i.test(s.stage) ? "pre-seed" : /series\s*a/i.test(s.stage) ? "Series A" : /series/i.test(s.stage) ? "Series B+" : "seed");
        if (!touched.current.has("topics") && s.recentTopics?.length) {
          const fromDeep = (Object.keys(TOPICS) as TopicKey[]).filter((k) => s.recentTopics!.some((t) => match(k, t)));
          setTopics((cur) => [...new Set([...fromDeep, ...cur])].slice(0, 3));
        }
      } else if (j.status === "queued" || j.status === "running") setTimeout(tick, 4000);
    };
    tick();
    return () => { stop = true; };
  }, [runId]); // eslint-disable-line react-hooks/exhaustive-deps

  async function create() {
    setBusy(true); setErr("");
    const r = await fetch("/api/founders", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ name, email: form.email, stage: form.stage, sector: form.sector, focus: form.focus, topics, style }) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) { setErr(j.error ?? "Could not create the brief"); setBusy(false); return; }
    // Plug the confirmed GitHub account and site in as context for issue 2.
    const input = { github: form.github || undefined, site: form.site || undefined, company: company || undefined };
    if (input.github || input.site) await fetch(`/api/integrations/context/${j.id}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ sources: ["github", "website"].filter((s) => (s === "github" ? input.github : input.site)), input, apply: true }) }).catch(() => null);
    router.push(`/f/${j.id}/connect`); // next step: plug in tools, then the top 3
  }

  const toggle = (k: TopicKey) => { touched.current.add("topics"); setTopics((t) => (t.includes(k) ? t.filter((x) => x !== k) : t.length < 3 ? [...t, k] : t)); };
  const why = (f?: { why: string; sources: string[] }) => f && <span className="mute"> · {f.why}{f.sources[0] && <> · <a href={f.sources[0]} target="_blank" rel="noreferrer">source</a></>}</span>;

  return (<>
    <Header step={p ? 1 : 0} />
    <main><div className="w" style={{ maxWidth: 860 }}>
      <section className="card">
        <h2>Start from your name</h2>
        <p className="mute">We research you across the public web: who you are, your company, funding news, GitHub, talks and podcasts, and your own writing. You check every finding and correct the profile before anything is saved.</p>
        <form onSubmit={run}>
          <label className="q" htmlFor="name">Your full name</label>
          <input id="name" type="text" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Ada Lovelace" required minLength={2} />
          <label className="q" htmlFor="company">Company name</label>
          <input id="company" type="text" value={company} onChange={(e) => setCompany(e.target.value)} placeholder="e.g. Analytical Engines" required />
          <label className="q"><input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} /> This is me, or I have their permission to research them</label>
          <button className="go" type="submit" disabled={busy || !consent}>{busy && !lanes ? "Researching…" : "Research me"}</button>
          {err && <div className="status err">{err}</div>}
        </form>
      </section>

      {lanes && <section className="card">
        <div className="row"><h2>What we found</h2><span className="tag">{runId ? (deep?.status === "completed" ? "deep research done" : deep?.status === "failed" ? "deep research failed" : "deep research running…") : "quick pass"}</span></div>
        {lanes.map((l) => <div key={l.id} className="log">
          <h3>{l.label} <span className="mute">({l.hits.length})</span></h3>
          {l.error && <p className="status err">{l.error}</p>}
          {l.hits.slice(0, 4).map((h) => <p key={h.url}><a href={h.url} target="_blank" rel="noreferrer">{h.title}</a>{h.date && <span className="mute"> · {h.date.slice(0, 10)}</span>}<br /><span className="mute">{h.snippet.slice(0, 220)}</span></p>)}
        </div>)}
        {deep?.citations?.length ? <div className="log"><h3>Deep research sources</h3>{deep.citations.map((c) => <p key={c.field}><b>{c.field}</b>{c.confidence && <span className="mute"> ({c.confidence})</span>}: {c.urls.map((u) => <a key={u} href={u} target="_blank" rel="noreferrer"> {new URL(u).hostname}</a>)}</p>)}</div> : null}
      </section>}

      {p && <section className="card">
        <h2>Your profile, as the web sees it</h2>
        <p className="mute">Correct anything that's wrong. Fields you edit are never overwritten by the deep research.</p>
        <label className="q">Stage{why(p.stage)}</label>
        <select value={form.stage} onChange={(e) => set("stage", e.target.value)}>{["pre-seed", "seed", "Series A", "Series B+"].map((s) => <option key={s}>{s}</option>)}</select>
        <label className="q">What you build{why(p.sector)}</label>
        <input type="text" value={form.sector} onChange={(e) => set("sector", e.target.value)} required />
        <label className="q">Topics (up to 3){why(p.topics)}</label>
        <div className="chips">{(Object.keys(TOPICS) as TopicKey[]).map((k) => <button key={k} type="button" className="chip" aria-pressed={topics.includes(k)} onClick={() => toggle(k)}>{TOPICS[k][0]}</button>)}</div>
        <label className="q">How you like to learn</label>
        <div className="chips">{(Object.keys(STYLES) as StyleKey[]).map((k) => <button key={k} type="button" className="chip" aria-pressed={style === k} onClick={() => setStyle(k)}>{STYLES[k][0]}</button>)}</div>
        <label className="q">What you're working on this month{why(p.focus)}</label>
        <input type="text" value={form.focus} onChange={(e) => set("focus", e.target.value)} />
        <label className="q">GitHub{why(p.github)}</label>
        <input type="text" value={form.github} onChange={(e) => set("github", e.target.value)} placeholder="username or org" />
        <label className="q">Company site{why(p.site)}</label>
        <input type="text" value={form.site} onChange={(e) => set("site", e.target.value)} />
        <label className="q">Email (optional)</label>
        <input type="email" value={form.email} onChange={(e) => set("email", e.target.value)} placeholder="you@company.com" />
        <button className="go" type="button" onClick={create} disabled={busy || !form.sector || (!topics.length && !form.focus)}>{busy ? "Building your first issue…" : "Looks right: next, plug in your tools"}</button>
      </section>}
    </div></main>
  </>);
}
