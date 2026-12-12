"use client";
// Onboarding, one question per screen (docs/ONBOARDING.md):
//  1. Who are you?        your name (company only if we can't find you)
//  2. Looking you up      search lines tick in as sources are read; then "Is this you?"
//                         with a source on every line
//  3. Your team           the org chart builds itself, person by person; fix titles,
//                         reporting lines and each person's tools
//  4. Your top 3          → /f/:id/go
// Nothing is saved before step 3's confirm. For the stage demo, Fabian Kerj (Qualia)
// replays research verified on 12 Dec 2026 (lib/demo-qualia.ts), so it is instant and
// the same every time; any other name runs the live search.
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import OrgTree from "@/app/OrgTree";
import AboutBox from "./AboutBox";
import { DEPT_START, deptOf, FOUNDER_ID, type Dept, type OrgPerson } from "@/lib/org";
import { placeByKeywords, teamsOf, tidyName, tidyRole } from "@/lib/place";
import { QUALIA, QUALIA_ITEMS, QUALIA_ORG } from "@/lib/demo-qualia";
import { Preview } from "@/app/Visuals";
import type { OrgResearch } from "@/lib/orgResearch";
import "../f/[id]/go/go.css";
import "./onboard.css";
import { ConnectStep } from "@/app/Apps";
import { ModePicker, useMode } from "@/app/RelayMode";

const TOOLS_FOR: Record<Dept | "ceo", string[]> = {
  ceo: ["Slack", "Gmail", "Calendar", "Notion"], founders: ["Slack", "Gmail", "Calendar", "Notion"], eng: ["Slack", "GitHub", "Linear"],
  product: ["Slack", "Notion", "Linear"], science: ["Slack", "Notion", "Drive"], gtm: ["Slack", "Gmail", "Notion"], ops: ["Slack", "Gmail", "Drive"],
};
const STEP_MS = 140, LINE_MS = 420;
const sid = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "p";
const host = (u: string) => { try { return new URL(u).hostname.replace(/^www\./, ""); } catch { return u; } };
const isQualia = (name: string, company: string) => /^\s*fabian\s+kerj\s*$/i.test(name) || /^\s*qualia\s*$/i.test(company);

type Fact = { label: string; value: string; url: string };
type Line = { text: string; url?: string };
type Phase = "who" | "company" | "search" | "profile" | "tools" | "build" | "edit" | "save";
const reduced = () => typeof window !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;

export default function Onboard() {
  const router = useRouter();
  const [name, setName] = useState(""), [company, setCompany] = useState("");
  const [phase, setPhase] = useState<Phase>("who");
  // Demo: home links here as Fabian at Qualia, so the jury starts as him.
  useEffect(() => { const q = new URLSearchParams(location.search); if (q.get("name")) setName(q.get("name")!); if (q.get("company")) setCompany(q.get("company")!); }, []);
  const [lines, setLines] = useState<Line[]>([]);
  const [facts, setFacts] = useState<Fact[]>([]);
  const [res, setRes] = useState<(Pick<OrgResearch, "source" | "notes" | "about"> & { script?: "qualia" }) | null>(null);
  const [people, setPeople] = useState<OrgPerson[]>([]);
  const [mode, setMode] = useMode();
  const [miss, setMiss] = useState({ name: "", role: "" });
  const [placing, setPlacing] = useState("");
  async function addMissing(e: React.FormEvent) {
    e.preventDefault(); const name = tidyName(miss.name), role = tidyRole(miss.role) || "Team member"; if (!name || placing) return;
    setPlacing(name.split(" ")[0]);
    // Find the team whose people do the closest work: Claude if it answers fast, else keyword rules.
    const teams = teamsOf(people);
    let head = placeByKeywords(role, teams);
    try {
      const r = await fetch("/api/org/place", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ role, teams }), signal: AbortSignal.timeout(3000) });
      if (r.ok) { const j = await r.json() as { head: string | null }; if (j.head === null || teams.some((t) => t.head === j.head)) head = j.head; }
    } catch { /* offline: keep the keyword answer */ }
    setPlacing(""); setMiss({ name: "", role: "" });
    const lead = head ? people.find((x) => x.id === head) : undefined;
    const dept = lead ? (lead.dept === "ceo" ? deptOf(role) : lead.dept) : deptOf(role);
    let id = sid(name); while (people.some((x) => x.id === id)) id += "-2";
    setPeople((ps) => [...ps, { id, name, role, dept, manager: lead?.id ?? FOUNDER_ID, ...DEPT_START[dept], tools: TOOLS_FOR[dept], works: lead ? `Added by you, placed with ${lead.name.split(" ")[0]}` : "Added by you" }]);
    // Fly the new card into view.
    setTimeout(() => { const el = document.querySelector<HTMLElement>(`[data-org="${id}"]`); if (!el) return; el.classList.add("ob-arrive"); el.scrollIntoView({ behavior: "smooth", block: "center" }); }, 60);
  }
  const [shown, setShown] = useState(0);
  const [err, setErr] = useState("");
  const timers = useRef<number[]>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  // Lines tick in one at a time, like a search reading sources.
  const play = (ls: Line[], then: () => void) => {
    setLines([]);
    const gap = reduced() ? 0 : Math.min(LINE_MS, 2000 / Math.max(1, ls.length)); // whole lookup under ~2.5s
    ls.forEach((l, k) => timers.current.push(window.setTimeout(() => setLines((x) => [...x, l]), gap * k)));
    timers.current.push(window.setTimeout(then, gap * ls.length + (reduced() ? 0 : 300)));
  };

  function who(e: React.FormEvent) {
    e.preventDefault(); setErr("");
    if (isQualia(name, company)) return replayQualia();
    if (!company.trim()) { setPhase("company"); return; }
    live();
  }

  function replayQualia() {
    setPhase("search");
    // Warm the real preview images (site og:image, GitHub social cards, article and podcast art)
    // while the search plays, so the cards on /go show them instantly on stage.
    for (const [u, t] of [[QUALIA.site, "Qualia · The understanding engine for robot data"], ...QUALIA_ITEMS.map((a) => [a.url, a.title])]) new Image().src = `/api/preview?u=${encodeURIComponent(u)}&t=${encodeURIComponent(t)}`;
    setCompany("Qualia");
    // Stage demo: a ready-to-add teammate, so pressing Add shows the team placement.
    setMiss({ name: "Sally Jensen", role: "Intern ML engineer" });
    const team = QUALIA_ORG.filter((x) => x.id !== FOUNDER_ID);
    play([
      { text: `Searching public profiles for “${QUALIA.name}”` },
      { text: `${QUALIA.name}, Co-Founder & CEO at Qualia, Copenhagen`, url: QUALIA.facts[0].url },
      { text: "Danish business register: Qualia ApS, CVR 45685985, CEO and chairman Fabian Kerj", url: "https://profiler.dk/45685985" },
      { text: "Reading qualia.dev: “the understanding engine for robot data”", url: QUALIA.site },
      { text: "Reading team posts and profiles: what each person works on, and which co-founder leads their area", url: "https://www.veryfrontier.com/news/qualia-9m-robot-data-physical-ai-funding" },
      { text: "Reading Qualia's job posts: how the team works and which tools it uses", url: QUALIA.facts.find((f) => f.label === "Tools")?.url },
      { text: "$9M raised, led by Partech (30 Nov 2026)", url: "https://dealroom.co/news/177008-robotics-startup-qualia-raises-9m-to-scale-up-in-stockholm/" },
      { text: `Finding people with a current role at Qualia ApS: ${team.length} found`, url: "https://oresundstartups.com/robot-startup-qualia-raises-over-e8m-from-partech-perplexity-and-heartcore/" },
      ...team.slice(0, 4).map((x) => ({ text: `${x.name}, ${x.role}`, url: x.url })),
      { text: `…and ${team.length - 4} more` },
    ], () => {
      setFacts(QUALIA.facts);
      setRes({ source: "web", notes: [], about: QUALIA.about, script: "qualia" });
      setPeople(QUALIA_ORG.map((x) => ({ ...x, tools: TOOLS_FOR[x.dept] })));
      setPhase("profile");
    });
  }

  async function live() {
    setPhase("search");
    setLines([{ text: `Searching public profiles for “${name}” at ${company}` }]);
    const r = await fetch("/api/org", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ name, company }) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) { setErr(j.error ?? "Search failed"); setPhase("who"); return; }
    const o = j as OrgResearch;
    const team = o.people.filter((x) => x.id !== FOUNDER_ID);
    play([
      { text: `Searching public profiles for “${name}” at ${company}` },
      ...(o.page ? [{ text: `${name}, ${o.founderRole} at ${company}` }] : []),
      ...(o.about ? [{ text: `About ${company}: ${o.about.slice(0, 90)}` }] : []),
      { text: o.source === "web" ? `Finding people with a current role at ${company}: ${team.length} found` : o.notes.at(-1) ?? "Few public profiles found" },
      ...(o.source === "web" ? team.slice(0, 4).map((x) => ({ text: `${x.name}, ${x.role}`, url: x.url })) : []),
    ], () => {
      setFacts([
        { label: "You", value: `${name}, ${o.founderRole}`, url: "" },
        { label: "Company", value: company + (o.size ? ` (${o.size} employees listed)` : ""), url: o.page ? `https://www.linkedin.com/company/${o.page}` : "" },
        ...(o.about ? [{ label: "What it does", value: o.about, url: "" }] : []),
        { label: "Team found", value: o.source === "web" ? `${team.length} people with public profiles` : "Not enough public profiles: you'll start from the demo team", url: "" },
      ]);
      setRes({ source: o.source, notes: o.notes, about: o.about });
      setPeople(o.people.map((x) => ({ ...x, tools: x.tools ?? TOOLS_FOR[x.dept] })));
      setPhase("profile");
    });
  }

  // The build-up: founder, then their direct reports, then everyone else.
  const order = useMemo(() => {
    const depth = (x: OrgPerson) => { let d = 0; for (let m: OrgPerson | undefined = x; m?.manager && d < 9; d++) { const up: string = m.manager; m = people.find((p) => p.id === up); } return d; };
    return [...people].sort((a, b) => depth(a) - depth(b)).map((x) => x.id);
  }, [people]);
  useEffect(() => {
    if (phase !== "build") return;
    if (shown >= order.length) { const t = setTimeout(() => setPhase("edit"), reduced() ? 0 : 350); return () => clearTimeout(t); }
    const t = setTimeout(() => setShown((n) => (reduced() ? order.length : n + 1)), STEP_MS);
    return () => clearTimeout(t);
  }, [phase, shown, order.length]);
  const reveal = useMemo(() => (phase === "build" ? new Set(order.slice(0, Math.max(1, shown))) : undefined), [phase, order, shown]);


  async function confirm() {
    if (!res) return;
    setPhase("save"); setErr("");
    const script = res.script, demo = !!script || res.source === "demo";
    const sector = (script ? QUALIA.company : res.source === "demo" ? "TheAgentCompany, a B2B SaaS HR-tech startup (AI hiring and people analytics)" : `${company}${res.about ? `: ${res.about}` : ""}`).slice(0, 120);
    const org = people.map(({ id, name, role, dept, manager, topics, focus, url, tools, works, deptLabel }) => ({ id, name, role, dept, manager, topics, focus, url, tools, works, deptLabel }));
    const post = (b: object, ms: number) => fetch("/api/founders", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(b), signal: AbortSignal.timeout(ms) });
    const base = { name, stage: "seed", sector, focus: "", topics: ["industry", "ainews", "fundraising", "ai_repo"], style: "tactical", email: "", org };
    // Never hang on stage: if the server is slow or searching, fall back to the scripted month.
    let r: Response;
    try { r = await post({ ...base, demo, ...(script ? { script } : {}) }, demo ? 6000 : 12000); }
    catch { r = await post({ ...base, demo: true, ...(script ? { script } : {}) }, 8000).catch(() => new Response(JSON.stringify({ error: "The server didn't answer. Try again." }), { status: 503 })); }
    const j = await r.json().catch(() => ({}));
    if (r.ok) router.push(`/f/${j.id}/go`); else { setErr(j.error ?? "Could not save"); setPhase("edit"); }
  }

  const n = people.length - 1;
  const step = phase === "who" || phase === "company" ? 1 : phase === "search" || phase === "profile" ? 2 : phase === "tools" ? 3 : 4;
  const wide = phase === "build" || phase === "edit" || phase === "save";
  return (
    <main className="go-main ob" style={{ maxWidth: wide ? 1240 : 640 }}>
      <div className="go-top">
        <Link className="go-back" href="/">Back</Link>
        <strong>{company || "Relay"}</strong>
        <span className="mute">Step {step} of 4</span>
      </div>
      <div className="ob-steps" aria-hidden="true">{[1, 2, 3, 4].map((k) => <span key={k} className={k < step ? "d" : k === step ? "on" : ""} />)}</div>

      {(phase === "who" || phase === "company") && (
        <form key={phase} className="go-card ob-ask" onSubmit={who}>
          {phase === "who" ? <>
            <h1><span>Who are you?</span></h1>
            <p className="mute">Your name is enough. We look you up on the public web, find your company and your team, and you check everything before it's saved.</p>
            <input id="ob-name" type="text" value={name} onChange={(e) => setName(e.target.value)} placeholder="Your full name" aria-label="Your full name" required minLength={2} autoFocus />
          </> : <>
            <h1><span>Which company, {name.split(" ")[0]}?</span></h1>
            <p className="mute">So we look up the right team.</p>
            <input id="ob-co" type="text" value={company} onChange={(e) => setCompany(e.target.value)} placeholder="Company name" aria-label="Company name" required autoFocus />
          </>}
          <button className="go-yes go-wide" type="submit" disabled={phase === "who" ? name.trim().length < 2 : !company.trim()}>Continue</button>
          {err && <p className="err">{err}</p>}
        </form>
      )}

      {phase === "search" && (
        <section className="go-card ob-search" aria-live="polite">
          <h1><span>Looking you up</span></h1>
          <ul className="ob-feed">{lines.map((l, k) => <li key={k} data-state={k < lines.length - 1 ? "done" : "active"}>{l.url ? <a href={l.url} target="_blank" rel="noreferrer">{l.text}<small>{host(l.url)}</small></a> : <span>{l.text}</span>}</li>)}</ul>
        </section>
      )}

      {phase === "tools" && <><ModePicker mode={mode} set={setMode} /><ConnectStep onDone={() => { setShown(1); setPhase("build"); }} /></>}
      {phase === "profile" && (
        <section className="go-card ob-profile">
          <h1><span>Is this you?</span></h1>
          <p className="mute">Every line links to where we found it.</p>
          {res?.script && <div className="ob-brand">
            <a className="ob-site" href={QUALIA.site} target="_blank" rel="noreferrer">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`https://www.google.com/s2/favicons?domain=qualia.dev&sz=64`} alt="" width={28} height={28} onError={(e) => { e.currentTarget.style.display = "none"; }} />
              <span><b>Qualia</b><small>{host(QUALIA.site)} · the understanding engine for robot data</small></span>
            </a>
            <Preview url={QUALIA.site} title="Qualia · The understanding engine for robot data" />
            <figure className="ob-sample"><figcaption>{QUALIA.sample.label}</figcaption><code><b>{QUALIA.sample.verdict}</b> · confidence {QUALIA.sample.confidence} · {QUALIA.sample.summary}</code></figure>
          </div>}
          <ul className="ob-facts">{facts.map((f, k) => <li key={f.label} style={{ "--i": k } as React.CSSProperties}><b>{f.label}</b><span>{f.url ? <a href={f.url} target="_blank" rel="noreferrer">{f.value}</a> : f.value}</span></li>)}</ul>
          <div className="go-btns">
            <button type="button" className="go-no" onClick={() => { setPhase("company"); setLines([]); }}>Not me</button>
            <button type="button" className="go-yes" onClick={() => setPhase("tools")}>That's me</button>
          </div>
        </section>
      )}

      {wide && (<>
        <div className="ob-teambar">
          <p className="go-how" aria-live="polite">
            {phase === "build" ? `Drawing your team: ${Math.max(0, Math.min(shown, order.length) - 1)} of ${n}…`
              : `Your team at ${company}: ${n} people, from their public profiles.`}
          </p>
        </div>
        {err && <p className="err">{err}</p>}
        <div className="go-card org-scroll"><OrgTree people={people} reveal={reveal} /></div>
        {phase !== "build" && <div className="ob-finish">
          <div className="ob-extra">
            <form className="ob-missing" onSubmit={addMissing}>
              <span aria-live="polite">{placing ? `Finding the right team for ${placing}…` : "Who are we missing?"}</span>
              <div>
                <input type="text" placeholder="Name" value={miss.name} onChange={(e) => setMiss((m) => ({ ...m, name: e.target.value }))} aria-label="Missing person's name" disabled={!!placing} />
                <input type="text" placeholder="Role (optional)" value={miss.role} onChange={(e) => setMiss((m) => ({ ...m, role: e.target.value }))} aria-label="Missing person's role" disabled={!!placing} />
                <button type="submit" className="go-no" disabled={!miss.name.trim() || !!placing} aria-busy={!!placing}>{placing ? "Placing…" : "Add"}</button>
              </div>
            </form>
            <AboutBox />
          </div>
          <button type="button" className="go-yes" disabled={phase === "save"} onClick={confirm}>{phase === "save" ? "Finding this month's news…" : "Looks right"}</button>
        </div>}
      </>)}
    </main>
  );
}
