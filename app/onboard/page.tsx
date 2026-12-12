"use client";
// Onboarding: the founder types their name and company, we read the public
// profiles of the people who work there, and the org chart builds itself on
// screen, one person at a time. The founder fixes titles and reporting lines,
// picks each person's tools, and confirms. Only then is anything saved.
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import OrgTree from "@/app/OrgTree";
import { DEPTS, deptOf, DEPT_START, FOUNDER_ID, type Dept, type OrgPerson } from "@/lib/org";
import type { OrgResearch } from "@/lib/orgResearch";
import "../f/[id]/go/go.css";
import "./onboard.css";

const TOOLS = ["Slack", "Gmail", "Notion", "GitHub", "Calendar", "Linear", "Drive"];
const TOOLS_FOR: Record<Dept | "ceo", string[]> = {
  ceo: ["Slack", "Gmail", "Calendar", "Notion"], eng: ["Slack", "GitHub", "Linear"], product: ["Slack", "Notion", "Linear"],
  science: ["Slack", "Notion", "Drive"], gtm: ["Slack", "Gmail", "Notion"], ops: ["Slack", "Gmail", "Drive"],
};
const STEP_MS = 160;
const sid = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "p";

export default function Onboard() {
  const router = useRouter();
  const [name, setName] = useState(""), [company, setCompany] = useState(""), [consent, setConsent] = useState(false);
  const [phase, setPhase] = useState<"ask" | "search" | "build" | "edit" | "save">("ask");
  const [res, setRes] = useState<OrgResearch | null>(null);
  const [people, setPeople] = useState<OrgPerson[]>([]);
  const [shown, setShown] = useState(0);
  const [err, setErr] = useState("");
  const [add, setAdd] = useState({ name: "", role: "" });

  async function research(e: React.FormEvent) {
    e.preventDefault(); setErr(""); setPhase("search"); setShown(0);
    setPeople([{ id: FOUNDER_ID, name, role: "Founder & CEO", dept: "ceo", manager: null, topics: [], focus: [] }]);
    const r = await fetch("/api/org", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ name, company }) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) { setErr(j.error ?? "Research failed"); setPhase("ask"); return; }
    const o = j as OrgResearch;
    setRes(o);
    setPeople(o.people.map((x) => ({ ...x, tools: x.tools ?? TOOLS_FOR[x.dept] })));
    setShown(1); setPhase("build");
  }

  // The build-up: founder first, then department heads, then everyone else, one every STEP_MS.
  const order = useMemo(() => {
    const depth = (x: OrgPerson) => { let d = 0; for (let m = x; m.manager && d < 9; d++) m = people.find((p) => p.id === m.manager) ?? { ...m, manager: null }; return d; };
    return [...people].sort((a, b) => depth(a) - depth(b)).map((x) => x.id);
  }, [people]);
  useEffect(() => {
    if (phase !== "build") return;
    if (shown >= order.length) { setPhase("edit"); return; }
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const t = setTimeout(() => setShown((n) => (reduce ? order.length : n + 1)), STEP_MS);
    return () => clearTimeout(t);
  }, [phase, shown, order.length]);
  const reveal = useMemo(() => (phase === "build" || phase === "search" ? new Set(order.slice(0, Math.max(1, shown))) : undefined), [phase, order, shown]);

  const set = (id: string, patch: Partial<OrgPerson>) => setPeople((ps) => ps.map((x) => (x.id === id ? { ...x, ...patch } : x)));
  const setRole = (id: string, role: string) => { const dept = id === FOUNDER_ID ? "ceo" : deptOf(role); set(id, { role, dept, ...(dept !== "ceo" ? DEPT_START[dept] : {}) }); };
  const remove = (id: string) => setPeople((ps) => ps.filter((x) => x.id !== id).map((x) => (x.manager === id ? { ...x, manager: ps.find((p) => p.id === id)?.manager ?? FOUNDER_ID } : x)));
  const toggleTool = (id: string, t: string) => setPeople((ps) => ps.map((x) => (x.id === id ? { ...x, tools: x.tools?.includes(t) ? x.tools.filter((y) => y !== t) : [...(x.tools ?? []), t] } : x)));
  function addPerson(e: React.FormEvent) {
    e.preventDefault(); if (!add.name.trim() || !add.role.trim()) return;
    let id = sid(add.name); while (people.some((x) => x.id === id)) id += "-2";
    const dept = deptOf(add.role);
    setPeople((ps) => [...ps, { id, name: add.name.trim(), role: add.role.trim(), dept, manager: FOUNDER_ID, ...DEPT_START[dept], tools: TOOLS_FOR[dept] }]);
    setAdd({ name: "", role: "" });
  }
  // Can't report to yourself or to someone below you.
  const below = (id: string): Set<string> => { const s = new Set([id]); let grew = true; while (grew) { grew = false; for (const x of people) if (x.manager && s.has(x.manager) && !s.has(x.id)) { s.add(x.id); grew = true; } } return s; };

  async function confirm() {
    if (!res) return;
    setPhase("save"); setErr("");
    const demo = res.source === "demo";
    const sector = (demo ? "TheAgentCompany, a B2B SaaS HR-tech startup (AI hiring and people analytics)" : `${company}${res.about ? `: ${res.about}` : ""}`).slice(0, 120);
    const r = await fetch("/api/founders", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({
      name, stage: "seed", sector, focus: "", topics: demo ? ["ainews", "ai_repo", "ai_mcp", "industry"] : ["industry", "ainews", "fundraising", "ai_repo"], style: "tactical", email: "", demo,
      org: people.map(({ id, name, role, dept, manager, topics, focus, url, tools }) => ({ id, name, role, dept, manager, topics, focus, url, tools })),
    }) });
    const j = await r.json().catch(() => ({}));
    if (r.ok) router.push(`/f/${j.id}/go`); else { setErr(j.error ?? "Could not save"); setPhase("edit"); }
  }

  const n = people.length - 1;
  return (
    <main className="go-main ob" style={{ maxWidth: 1240 }}>
      <div className="go-top">
        <Link className="go-back" href="/">← Back</Link>
        <strong>{company || "Your company"}</strong>
        <span className="mute">{phase === "ask" ? "Step 1 of 3" : phase === "edit" || phase === "save" ? "Step 2 of 3" : "Building…"}</span>
      </div>

      {phase === "ask" && (
        <form className="go-card ob-ask" onSubmit={research}>
          <h1>Who's on your team?</h1>
          <p className="mute">Type your name and your company. We read the public profiles of the people who work there and draw your org chart. You fix anything that's wrong before it's saved.</p>
          <label className="q" htmlFor="ob-name">Your name</label>
          <input id="ob-name" type="text" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Ada Lovelace" required minLength={2} autoFocus />
          <label className="q" htmlFor="ob-co">Company</label>
          <input id="ob-co" type="text" value={company} onChange={(e) => setCompany(e.target.value)} placeholder="e.g. Analytical Engines" required />
          <label className="ob-consent"><input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} /> This is my company, or I have permission to look it up</label>
          <button className="go-yes go-wide" type="submit" disabled={!consent || name.trim().length < 2 || !company.trim()}>Build my org chart</button>
          {err && <p className="err">{err}</p>}
        </form>
      )}

      {phase !== "ask" && (<>
        <p className="go-how" aria-live="polite">
          {phase === "search" ? `Reading public profiles of people at ${company}…`
            : phase === "build" ? `Found ${n} people. Drawing the chart…`
            : res?.source === "demo" ? res.notes.at(-1)
            : `${n} people at ${company}${res?.size ? ` (${res.size} employees listed)` : ""}, from public profiles. Check titles and who reports to whom, then confirm.`}
        </p>
        <div className="ob-grid">
          <div className="go-card org-scroll"><OrgTree people={people} reveal={reveal} /></div>
          {(phase === "edit" || phase === "save") && (
            <aside className="go-card ob-edit">
              <h2>Your team</h2>
              <p className="mute">Each person gets their own feed from the tools you tick. Nothing is connected or sent yet.</p>
              <ul className="ob-list">
                {people.map((x) => (
                  <li key={x.id}>
                    <div className="ob-row">
                      <b>{x.name}</b>
                      {x.url && <a className="mute" href={x.url} target="_blank" rel="noreferrer">profile</a>}
                      {x.id !== FOUNDER_ID && <button type="button" className="go-link" onClick={() => remove(x.id)} aria-label={`Remove ${x.name}`}>Remove</button>}
                    </div>
                    <div className="ob-row">
                      <input type="text" value={x.role} onChange={(e) => setRole(x.id, e.target.value)} aria-label={`${x.name}'s title`} />
                      {x.id !== FOUNDER_ID && <select value={x.manager ?? FOUNDER_ID} onChange={(e) => set(x.id, { manager: e.target.value })} aria-label={`${x.name} reports to`}>
                        {people.filter((m) => !below(x.id).has(m.id)).map((m) => <option key={m.id} value={m.id}>reports to {m.id === FOUNDER_ID ? "you" : m.name.split(" ")[0]}</option>)}
                      </select>}
                    </div>
                    <div className="ob-tools">{TOOLS.map((t) => <button key={t} type="button" className="chip" aria-pressed={!!x.tools?.includes(t)} onClick={() => toggleTool(x.id, t)}>{t}</button>)}</div>
                  </li>
                ))}
              </ul>
              <form className="ob-add" onSubmit={addPerson}>
                <input type="text" placeholder="Name" value={add.name} onChange={(e) => setAdd((a) => ({ ...a, name: e.target.value }))} aria-label="New person's name" />
                <input type="text" placeholder="Title" value={add.role} onChange={(e) => setAdd((a) => ({ ...a, role: e.target.value }))} aria-label="New person's title" />
                <button type="submit" className="go-no">Add</button>
              </form>
              <button type="button" className="go-yes go-wide" disabled={phase === "save"} onClick={confirm}>{phase === "save" ? "Finding this month's news for your team…" : "Looks right: show my top 3"}</button>
              {err && <p className="err">{err}</p>}
              <p className="mute ob-depts">{DEPTS.filter((d) => people.some((x) => x.dept === d.id)).map((d) => `${d.label} ${people.filter((x) => x.dept === d.id).length}`).join(" · ")}</p>
            </aside>
          )}
        </div>
      </>)}
    </main>
  );
}
