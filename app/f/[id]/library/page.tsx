"use client";
// The librarian: for each task this week, who already built it (GitHub), how
// Anthropic and OpenAI approach it, and one suggestion. Each suggestion reads
// like a pull request against the task: merge = "I'll use it", close = "Won't
// use", and Rewind undoes either, including the profile change it made.
import { use, useCallback, useEffect, useState } from "react";
import type { Estimate, Ref, ShelfItem } from "@/lib/librarian";
import { Header } from "../../../Header";
import "./library.css";

type View = {
  items: (ShelfItem & { estimate: { use: Estimate; reply: Estimate | null } })[];
  team: { id: string; name: string; role: string }[];
  learned: { used: number; skipped: number };
};
const safe = (u?: string) => (u?.startsWith("https://") ? u : undefined);
const pct = (e: Estimate) => `${Math.round(e.p * 100)}%`;
const STATE: Record<ShelfItem["status"], [string, string]> = { open: ["Open", "open"], used: ["Merged · I'll use it", "merged"], skipped: ["Closed · won't use", "closed"] };

// Roadmap from the team discussion: what we deliberately did not build today.
const NEXT: [string, string][] = [
  ["Learn each employee's ways of working", "Read how each person works (tools, recurring processes) so suggestions fit how the task is actually done, not just its title."],
  ["Automation deployment", "Turn a merged suggestion into a reviewable change in the team's own systems (a PR against their repo or workflow), with one-click rewind."],
  ["Outcome estimates across companies", "Today the estimate uses only your own history. With more teams, a hierarchical model can borrow strength across similar companies and roles."],
  ["Model-comparison lens on demand", "Run the same task through Claude and GPT and show where their answers and decisions differ, next to what each lab publishes."],
];

function Source({ label, r, empty }: { label: string; r: Ref | null; empty: string }) {
  return (<div className="src"><span className="k">{label}</span>
    {r ? <><a href={safe(r.url)} target="_blank" rel="noopener noreferrer">{r.title}</a><span className="mute"> · {r.domain}</span></> : <span className="mute">{empty}</span>}
  </div>);
}

export default function LibraryPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [v, setV] = useState<View | null>(null);
  const [busy, setBusy] = useState("");
  const [err, setErr] = useState("");
  const [note, setNote] = useState("");

  const load = useCallback(async () => {
    const r = await fetch(`/api/founders/${id}/library`, { cache: "no-store" });
    if (!r.ok) { setErr("This brief doesn't exist."); return; }
    setV(await r.json());
  }, [id]);
  useEffect(() => { load(); }, [load]);

  async function act(body: object, label: string) {
    setBusy(label); setErr("");
    const r = await fetch(`/api/founders/${id}/library`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
    const j = await r.json().catch(() => ({}));
    if (r.ok) { setV(j); setNote(j.notes?.join(" · ") ?? ""); } else setErr(j.error ?? "Failed");
    setBusy("");
  }
  async function demoTeam() {
    setBusy("team");
    await fetch(`/api/founders/${id}/team`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action: "sample" }) });
    setBusy(""); load();
  }

  if (!v) return <main><div className="w"><p className={err ? "err" : "mute"}>{err || "Loading…"}</p></div></main>;
  const open = v.items.filter((x) => x.status === "open").length;
  return (<>
    <Header step={3} />
    <main><div className="w grid">
      <div>
        <section className="card">
          <div className="row"><h2>The librarian</h2><a className="mute" href={`/f/${id}`}>← back to your brief</a></div>
          <p className="mute">We don&apos;t build it for you. For each task on your week we find who already built something like it, how Anthropic and OpenAI approach the problem, and one suggestion. Every suggestion is a pull request against the task: you merge it, close it, or rewind your answer.</p>
          <div className="chips" style={{ marginTop: 12 }}>
            <button className="go" style={{ marginTop: 0 }} disabled={!!busy} onClick={() => act({ action: "build", sample: false }, "build")}>{busy === "build" ? "Searching GitHub, Anthropic and OpenAI with Exa…" : v.items.length ? "Find for this week again" : "Find for this week's tasks"}</button>
            {!v.team.length && <button className="ghost" disabled={!!busy} onClick={demoTeam}>Load demo team (CFO, GTM, CTO)</button>}
          </div>
          {note && <p className="mute">{note}</p>}
          {err && <div className="status err">{err}</div>}
        </section>

        {v.items.length > 0 && <div className="prbar"><b>{open} open</b><span>{v.learned.used} merged</span><span>{v.learned.skipped} closed</span></div>}
        {v.items.map((it) => {
          const [label, cls] = STATE[it.status];
          const mate = it.assignee && v.team.find((m) => m.id === it.assignee!.to);
          return (<article className={`pr ${cls}`} key={it.id}>
            <div className="prhead">
              <span className={`state ${cls}`}>{label}</span>
              <h3>{it.repo ? it.repo.title : "No source found"} <span className="mute">#{it.no}</span></h3>
              <div className="mute">librarian wants to merge 1 suggestion into <b>{it.task}</b>{it.due ? ` · due ${it.due.slice(0, 10)}` : ""} · <span className="tag">{it.topicLabel}</span></div>
            </div>
            <div className="prbody">
              <Source label={it.repoIsGithub ? "Already built" : "Closest source"} r={it.repo} empty="Nothing close enough on GitHub." />
              <p><b>How it&apos;s relevant.</b> {it.relevance}</p>
              <p><b>Suggestion.</b> {it.suggestion}</p>
              <div className="lens">
                <span className="k">How Anthropic vs OpenAI approach it</span>
                <p>{it.lens}</p>
                <Source label="Anthropic" r={it.anthropic} empty="nothing published found" />
                <Source label="OpenAI" r={it.openai} empty="nothing published found" />
              </div>
              <div className="est">
                <div><b>{pct(it.estimate.use)}</b><span>likely you use it</span><em>{it.estimate.use.basis}</em></div>
                {it.estimate.reply && mate && <div><b>{pct(it.estimate.reply)}</b><span>likely {mate.name.split(" ")[0]} ({mate.role}) says yes</span><em>{it.estimate.reply.basis}</em></div>}
              </div>
            </div>
            <div className="prfoot">
              {it.status === "open" ? (<>
                <button className="go" disabled={!!busy} onClick={() => act({ action: "decide", id: it.id, pick: "use" }, it.id)}>I&apos;ll use it</button>
                <button className="ghost" disabled={!!busy} onClick={() => act({ action: "decide", id: it.id, pick: "skip" }, it.id)}>Won&apos;t use</button>
              </>) : (<>
                <span className="mute">{it.changed ? `${it.topicLabel} weight ${it.changed.before} → ${it.changed.after}` : "Logged for your next issue"}</span>
                <button className="ghost" disabled={!!busy} onClick={() => act({ action: "rewind", id: it.id }, it.id)}>↺ Rewind</button>
              </>)}
              <span style={{ flex: 1 }} />
              {it.routeId ? <span className="mute">Sent to {mate?.name ?? "teammate"}</span>
                : mate ? <button className="ghost" disabled={!!busy} onClick={() => act({ action: "send", id: it.id }, it.id)} title={it.assignee!.why}>Send to {mate.name.split(" ")[0]} ({mate.role})</button>
                : <span className="mute">{v.team.length ? "Stays with you (CEO)" : "Load a team to hand this off"}</span>}
            </div>
          </article>);
        })}
      </div>
      <aside>
        <section className="card"><h2>Demo team</h2>
          <p className="mute">You are the CEO and the one judging. The others get suggestions handed to them.</p>
          <ul className="log">
            <li><b>You</b>: CEO</li>
            {v.team.map((m) => <li key={m.id}><b>{m.name}</b>: {m.role}</li>)}
          </ul>
          <p className="mute">Built for companies past 5 to 10 people, where ways of working are established and the founder no longer does everything.</p>
        </section>
        <section className="card"><h2>What&apos;s next</h2>
          <ul className="log">{NEXT.map(([a, b]) => <li key={a}><b>{a}</b>: {b}</li>)}</ul>
        </section>
      </aside>
    </div></main>
  </>);
}
