"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { STYLES, TOPICS, type StyleKey, type TopicKey } from "@/lib/profile";
import { Header } from "./Header";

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

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setErr("");
    const r = await fetch("/api/founders", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ stage, sector, focus, topics, style, email }) });
    const j = await r.json().catch(() => ({}));
    if (r.ok) router.push(`/f/${j.id}`); else { setErr(j.error ?? "Something went wrong"); setBusy(false); }
  }

  return (<>
    <Header step={0} />
    <main><div className="w" style={{ maxWidth: 760 }}>
      <section className="card">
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
          <button className="go" type="submit" disabled={busy}>{busy ? "Searching Exa and writing your issue…" : "Build my first issue"}</button>
          {err && <div className="status err">{err}</div>}
        </form>
      </section>
    </div></main>
  </>);
}
