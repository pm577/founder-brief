"use client";
// Relay delivered in Discord: the founder's DM with the month's top 3 as embeds,
// and each teammate's DM once the founder sends a card. Send works for real
// (same delegate call as /go and /slack); nothing is posted to Discord.
import { use, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import type { Founder, Item } from "@/lib/profile";
import type { Suggestion, Teammate } from "@/lib/team";
import { basisLine } from "@/lib/basis";
import "./discord.css";

type TeamView = { team: Teammate[]; suggestions: Suggestion[] };
type Who = { id: string; name: string; full: string; role: string };
const TOP = 3;
const first = (s: string) => s.split(/[ ,]/)[0];

function Embed({ it, n, children }: { it: Item; n?: number; children?: React.ReactNode }) {
  const b = it.basis;
  return (
    <div className="dc-embed">
      <div className="dc-e-top">{it.topicLabel}</div>
      <a className="dc-e-title" href={it.url} target="_blank" rel="noreferrer">{n ? `${n}. ` : ""}{it.title}</a>
      {b && <p className="dc-e-basis">Based on {basisLine(b)}</p>}
      <ul>{(it.why ?? []).slice(0, 3).map((x, j) => <li key={j}>{x}</li>)}</ul>
      <div className="dc-e-foot">{it.domain}</div>
      {children}
    </div>
  );
}

export default function DiscordDrop({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [f, setF] = useState<Founder | null>(null);
  const [tv, setTv] = useState<TeamView | null>(null);
  const [done, setDone] = useState<Record<number, "send" | "keep" | "no">>({});
  const [view, setView] = useState<string>("me");

  useEffect(() => {
    (async () => {
      const a = await fetch(`/api/founders/${id}`, { cache: "no-store" });
      if (!a.ok) return;
      let t: TeamView = await (await fetch(`/api/founders/${id}/team`, { cache: "no-store" })).json();
      if (!t.team?.length) t = await (await fetch(`/api/founders/${id}/team`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action: "sample" }) })).json();
      setF(await a.json()); setTv(t);
    })();
  }, [id]);

  const is = f?.issues.at(-1);
  const order = useMemo(() => {
    const items = is?.items ?? [];
    return items.map((_, k) => k).sort((x, y) => (items[y].score ?? 0) - (items[x].score ?? 0) || x - y).slice(0, TOP);
  }, [is]);
  const who = (k: number): Who | null => { const s = tv?.suggestions[k]; const m = s ? tv?.team.find((x) => x.id === s.to) : null; return s && m ? { id: m.id, name: first(m.name), full: m.name, role: m.role } : null; };

  if (!f || !is) return <main className="dc-wrap"><p className="dc-load">Opening Discord…</p></main>;
  const name = first(f.name || "there");
  const company = first(f.profile.sector || "Your company");
  const people = order.map((k) => who(k)).filter((w): w is Who => !!w).filter((w, i, a) => a.findIndex((x) => x.id === w.id) === i);
  const sentTo = (pid: string) => order.filter((k) => done[k] === "send" && who(k)?.id === pid);

  const act = (k: number, kind: "send" | "keep" | "no") => {
    const w = who(k);
    if (kind === "send" && w) fetch(`/api/founders/${id}/delegate`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ issue: is.no, picks: [{ idx: k, to: w.id }] }) }).catch(() => {});
    setDone((d) => ({ ...d, [k]: kind }));
  };
  const cur = people.find((p) => p.id === view);

  return (
    <main className="dc-wrap">
      <div className="dc-app">
        <nav className="dc-rail"><span className="dc-home"><img src="/connectors/discord.svg" alt="Discord" width="26" height="26" /></span><span className="dc-srv" title={company}>{company[0]}</span></nav>
        <aside className="dc-side">
          <div className="dc-ws">{company}</div>
          <div className="dc-sec">Text channels</div>
          <div className="dc-ch"># research</div>
          <div className="dc-ch"># platform</div>
          <div className="dc-ch"># robots</div>
          <div className="dc-sec">Direct messages</div>
          <button className={`dc-dm ${view === "me" ? "on" : ""}`} onClick={() => setView("me")}><span className="dc-bot">R</span> Relay <small>to {name}</small></button>
          {people.map((p) => (
            <button key={p.id} className={`dc-dm ${view === p.id ? "on" : ""}`} onClick={() => setView(p.id)}>
              <span className="dc-bot">R</span> Relay <small>to {p.name}</small>{sentTo(p.id).length > 0 && <span className="dc-badge">{sentTo(p.id).length}</span>}
            </button>
          ))}
        </aside>
        <section className="dc-main">
          <header className="dc-head"><span className="dc-at">@</span> Relay <span className="dc-tag">APP</span> <span className="dc-who">{cur ? `${cur.full}'s view` : `${name}'s view`}</span></header>
          <div className="dc-msgs">
            {!cur ? (
              <div className="dc-msg">
                <span className="dc-bot dc-av">R</span>
                <div className="dc-body">
                  <div className="dc-meta"><b>Relay</b> <span className="dc-tag">APP</span> <span className="dc-time">Today at 08:00</span></div>
                  <p>Morning {name}. {order.length} things worth your time this month, picked from what your team is working on.</p>
                  {order.map((k, n) => {
                    const w = who(k), d = done[k];
                    return (
                      <Embed key={k} it={is.items[k]} n={n + 1}>
                        {d ? <p className="dc-done">{d === "send" && w ? `Sent to ${w.name}, ${w.role}` : d === "keep" ? "Kept for you" : "Noted. Fewer like this."}{d === "send" && w && <> · <button className="dc-link" onClick={() => setView(w.id)}>See {w.name}&apos;s DM</button></>}</p> : (
                          <div className="dc-btns">
                            {w ? <button className="dc-primary" onClick={() => act(k, "send")}>Send to {w.name}</button> : <button className="dc-primary" onClick={() => act(k, "keep")}>Keep it</button>}
                            <button onClick={() => act(k, "no")}>Not for me</button>
                          </div>
                        )}
                      </Embed>
                    );
                  })}
                </div>
              </div>
            ) : sentTo(cur.id).length === 0 ? (
              <p className="dc-empty">Nothing for {cur.name} yet. When {name} presses Send, it lands here.</p>
            ) : (
              <div className="dc-msg">
                <span className="dc-bot dc-av">R</span>
                <div className="dc-body">
                  <div className="dc-meta"><b>Relay</b> <span className="dc-tag">APP</span> <span className="dc-time">Today at 08:02</span></div>
                  <p>Hi {cur.name}, {name} sent you {sentTo(cur.id).length === 1 ? "this" : "these"}. It fits what you&apos;re working on.</p>
                  {sentTo(cur.id).map((k) => <Embed key={k} it={is.items[k]} />)}
                </div>
              </div>
            )}
          </div>
          <div className="dc-compose">Message @Relay</div>
        </section>
      </div>
      <footer className="dc-foot">
        <Link href={`/f/${id}/go`}>Open in Relay</Link>
        <Link href={`/f/${id}/slack`}>See it in Slack</Link>
        <Link href={`/f/${id}/org`}>Your team</Link>
      </footer>
    </main>
  );
}
