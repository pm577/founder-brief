"use client";
// The demo's "it just lands" screen: Relay's morning drop as the founder sees it
// in a Slack DM. Send/Keep/Not for me work for real (same delegate call as /go).
import { use, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import type { Founder, Item } from "@/lib/profile";
import type { Suggestion, Teammate } from "@/lib/team";
import "./slack.css";

type TeamView = { team: Teammate[]; suggestions: Suggestion[] };
const TOP = 3;

const first = (s: string) => s.split(/[ ,]/)[0];
const srcWord = (b: NonNullable<Item["basis"]>) => (b.source === "Gmail" ? "email" : "Slack message");

function dropText(name: string, items: { it: Item; to: string | null }[]) {
  const lines = [`Morning ${name}. ${items.length} things worth your time today, picked from what your team is working on.`, ""];
  items.forEach(({ it, to }, n) => {
    const b = it.basis;
    lines.push(`*${n + 1}. ${it.title}*`);
    if (b) lines.push(`_Based on a ${srcWord(b)} from ${first(b.from)} on ${b.date} about ${b.about}._`);
    (it.why ?? []).slice(0, 3).forEach((w) => lines.push(`• ${w}`));
    lines.push(it.url);
    lines.push(to ? `Reply "send ${n + 1}" and I'll pass it to ${to}.` : `This one is for you.`);
    lines.push("");
  });
  return lines.join("\n").trim();
}

export default function SlackDrop({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [f, setF] = useState<Founder | null>(null);
  const [tv, setTv] = useState<TeamView | null>(null);
  const [done, setDone] = useState<Record<number, string>>({});
  const [copied, setCopied] = useState(false);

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
  const who = (k: number) => { const s = tv?.suggestions[k]; const m = s ? tv?.team.find((x) => x.id === s.to) : null; return s && m ? { id: m.id, name: first(m.name), role: m.role } : null; };

  if (!f || !is) return <main className="sk-wrap"><p className="sk-load">Opening Slack…</p></main>;
  const name = first(f.name || "there");
  const company = first(f.profile.sector || "Your company");
  const text = dropText(name, order.map((k) => ({ it: is.items[k], to: who(k)?.name ?? null })));

  const act = (k: number, kind: "send" | "keep" | "no") => {
    const w = who(k);
    if (kind === "send" && w) fetch(`/api/founders/${id}/delegate`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ issue: is.no, picks: [{ idx: k, to: w.id }] }) }).catch(() => {});
    setDone((d) => ({ ...d, [k]: kind === "send" && w ? `Sent to ${w.name}, ${w.role}` : kind === "keep" ? "Kept for you" : "Noted. Fewer like this." }));
  };

  return (
    <main className="sk-wrap">
      <div className="sk-app">
        <aside className="sk-side">
          <div className="sk-ws">{company}</div>
          <div className="sk-sec">Channels</div>
          <div className="sk-ch"># general</div>
          <div className="sk-ch"># sales</div>
          <div className="sk-ch"># product</div>
          <div className="sk-sec">Apps</div>
          <div className="sk-ch sk-on"><span className="sk-r">R</span> Relay <span className="sk-badge">{order.length}</span></div>
        </aside>
        <section className="sk-main">
          <header className="sk-head"><span className="sk-r">R</span> <b>Relay</b> <span className="sk-app-tag">App</span></header>
          <div className="sk-msgs">
            <div className="sk-day"><span>Today</span></div>
            <div className="sk-msg">
              <span className="sk-r sk-avatar">R</span>
              <div className="sk-body">
                <div className="sk-meta"><b>Relay</b> <span className="sk-app-tag">App</span> <span className="sk-time">8:00 AM</span></div>
                <p>Morning {name}. {order.length} things worth your time today, picked from what your team is working on.</p>
                {order.map((k, n) => {
                  const it = is.items[k], b = it.basis, w = who(k);
                  return (
                    <div className="sk-att" key={k}>
                      {b && <p className="sk-basis">Based on a {srcWord(b)} from {first(b.from)} on {b.date} about {b.about}</p>}
                      <a className="sk-title" href={it.url} target="_blank" rel="noreferrer">{n + 1}. {it.title}</a>
                      <ul>{(it.why ?? []).slice(0, 3).map((x, j) => <li key={j}>{x}</li>)}</ul>
                      <p className="sk-src">{it.domain}</p>
                      {done[k] ? <p className="sk-done">{done[k]}</p> : (
                        <div className="sk-btns">
                          {w ? <button className="sk-primary" onClick={() => act(k, "send")}>Send to {w.name}</button> : <button className="sk-primary" onClick={() => act(k, "keep")}>Keep it</button>}
                          <button onClick={() => act(k, "no")}>Not for me</button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
          <div className="sk-compose">Message Relay</div>
        </section>
      </div>
      <footer className="sk-foot">
        <Link href={`/f/${id}/go`}>Open in Relay</Link>
        <Link href={`/f/${id}/org`}>Your team</Link>
        <button onClick={() => { navigator.clipboard.writeText(text); setCopied(true); }}>{copied ? "Copied" : "Copy as message"}</button>
      </footer>
    </main>
  );
}
