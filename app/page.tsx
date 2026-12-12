"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { STYLES, TOPICS, type StyleKey, type TopicKey } from "@/lib/profile";
import { Header } from "./Header";
import { Wordmark } from "./Logo";
import { Hero } from "./Hero";

export default function Survey() {
  const router = useRouter();
  const [stage, setStage] = useState("seed");
  const [sector, setSector] = useState("");
  const [focus, setFocus] = useState("");
  const [email, setEmail] = useState("");
  const [topics, setTopics] = useState<TopicKey[]>(["ainews"]);
  const [style, setStyle] = useState<StyleKey>("tactical");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  const toggle = (k: TopicKey) => setTopics((t) => (t.includes(k) ? t.filter((x) => x !== k) : t.length < 3 ? [...t, k] : t));
  const demo = () => { setStage("seed"); setSector("B2B SaaS for HR and people analytics"); setFocus("whether to move from founder-led sales to a first sales hire"); setTopics(["ainews", "gtm", "pricing"]); setStyle("tactical"); };

  async function quick() {
    setBusy(true); setErr("");
    const r = await fetch("/api/founders", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ stage: "seed", sector: "TheAgentCompany, a B2B SaaS HR-tech startup (AI hiring and people analytics)", focus: "", topics: ["ainews", "ai_repo", "ai_mcp", "industry"], style: "tactical", email: "", team: "sample", demo: true }) });
    const j = await r.json().catch(() => ({}));
    if (r.ok) router.push(`/f/${j.id}/go`); else { setErr(j.error ?? "Something went wrong"); setBusy(false); }
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setErr("");
    const r = await fetch("/api/founders", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ stage, sector, focus, topics, style, email }) });
    const j = await r.json().catch(() => ({}));
    if (r.ok) router.push(`/f/${j.id}/go`); else { setErr(j.error ?? "Something went wrong"); setBusy(false); }
  }

  return (<>
    <Header step={-1} />
    <main><div className="w" style={{ maxWidth: 760 }}>
      <section className="card" style={{ textAlign: "center", padding: "32px 24px" }}>
        <Wordmark height={40} className="hero-logo" />
        <Hero />
        <h2 style={{ fontSize: 24 }}>What your team needs to know this month</h2>
        <p className="mute" style={{ fontSize: 15, margin: "10px 0 18px" }}>For the founder of TheAgentCompany: this month's HR-tech news and AI tools, each tied to a message from your team and three reasons it matters. Press Yes and it goes to the teammate who will use it. Press No and next month gets sharper.</p>
        <button className="go" type="button" style={{ fontSize: 18, padding: "14px 28px" }} disabled={busy} onClick={() => router.push("/onboard")}>Start with your company</button>
        <p style={{ marginTop: 12 }}><button className="ghost" type="button" disabled={busy} onClick={quick}>{busy ? "Loading the demo company…" : "Or open the demo company"}</button></p>
        {err && <div className="status err">{err}</div>}
      </section>
      <details className="card"><summary className="mute" style={{ cursor: "pointer" }}>Or set up your own profile (5 questions)</summary>
      <section>
        <div className="row"><h2>Onboarding</h2><button className="ghost" type="button" onClick={demo}>Fill a demo founder</button></div>
        <p className="mute">Five questions. This becomes your starting profile.</p>
        <form onSubmit={submit}>
          <label className="q" htmlFor="stage">Stage</label>
          <select id="stage" value={stage} onChange={(e) => setStage(e.target.value)}>
            {["pre-seed", "seed", "Series A", "Series B+"].map((s) => <option key={s}>{s}</option>)}
          </select>
          <label className="q" htmlFor="sector">What you build, in a few words</label>
          <input type="text" id="sector" value={sector} onChange={(e) => setSector(e.target.value)} placeholder="e.g. B2B SaaS for HR teams" required />
          <label className="q">Top challenges right now (pick up to 3)</label>
          <div className="chips">{(Object.keys(TOPICS) as TopicKey[]).map((k) => <button key={k} type="button" className="chip" aria-pressed={topics.includes(k)} onClick={() => toggle(k)}>{TOPICS[k][0]}</button>)}</div>
          <label className="q">How you like to learn</label>
          <div className="chips">{(Object.keys(STYLES) as StyleKey[]).map((k) => <button key={k} type="button" className="chip" aria-pressed={style === k} onClick={() => setStyle(k)}>{STYLES[k][0]}</button>)}</div>
          <label className="q" htmlFor="focus">What are you trying to figure out this month?</label>
          <input type="text" id="focus" value={focus} onChange={(e) => setFocus(e.target.value)} placeholder="e.g. whether to hire a first AE or keep founder-led sales" />
          <label className="q" htmlFor="email">Email (optional, to get issues with one-click ratings)</label>
          <input type="email" id="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@company.com" />
          <button className="go" type="submit" disabled={busy}>{busy ? "Searching the web and writing your issue…" : "Build my first issue"}</button>
          {err && <div className="status err">{err}</div>}
        </form>
      </section>
      </details>
    </div></main>
  </>);
}
