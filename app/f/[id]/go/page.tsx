"use client";
// The manager's screen: the top 3 AI launches the team needs to know right now,
// each with why it adds value to the company. Yes sends it to the teammate who
// will use it; No teaches the feed. Then the next month's issue, with what changed.
import { use, useCallback, useEffect, useMemo, useState } from "react";
import { ModePicker, useMode } from "@/app/RelayMode";
import Link from "next/link";
import type { Founder, Item } from "@/lib/profile";
import type { Suggestion, Teammate } from "@/lib/team";
import { DelegateSheet } from "@/app/OrgTree";
import type { OrgPerson } from "@/lib/org";
import { Avatar, Preview } from "@/app/Visuals";
import { layerFor } from "@/lib/layers";
import "./go.css";
import { ReadingFrom } from "@/app/Apps";
import { Wrapped } from "./Wrapped";
import { PeoplePicker } from "@/app/PeoplePicker";

type TeamView = { team: Teammate[]; suggestions: Suggestion[]; org?: OrgPerson[] | null };
type Ans = { idx: number; yes: boolean; sent?: { id: string; name: string; role: string } };
const TOP = 7; // the founder's own news first, then what goes to the team
const AUTO_MS = 1400;
// "2026-12-10" → "10 Dec", the way the card bullets already write dates.
const day = (d: string) => { const t = new Date(d + "T12:00:00Z"); return isNaN(+t) ? d : t.toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" }); };

// "Founding Engineer & Frontend Lead" -> "Engineer": the first title, without seniority words.
const shortRole = (r: string) => r.split(/[,&]/)[0].replace(/\b(Founding|Senior|Lead|Principal|Staff)\s+/g, "").trim() || r;

export default function Go({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [f, setF] = useState<Founder | null>(null);
  const [tv, setTv] = useState<TeamView | null>(null);
  const [more, setMore] = useState(false); // scripted months open with the top 3; "Show more" opens the rest
  const [ans, setAns] = useState<Ans[]>([]);
  const [busy, setBusy] = useState("");
  const [err, setErr] = useState("");
  const [alertMsg, setAlertMsg] = useState(""); // live Slack alert: "", "Sending…", "Sent to Slack ✓" or the error
  const [fly, setFly] = useState<{ to: string; title: string; item?: Item } | null>(null);
  // Every send (a Yes tap or an autopilot send, anything that appends a sent answer) plays the org-chart flight.
  const sentCount = ans.filter((a) => a.sent).length;
  useEffect(() => {
    const a = ans.at(-1);
    if (a?.sent) { const it = f?.issues.at(-1)?.items[a.idx]; setFly({ to: a.sent.id, title: it?.title ?? "", item: it }); }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sentCount]);
  const [auto, setAuto] = useState(false);
  const [mode, setMode] = useMode(), [gear, setGear] = useState(false);
  useEffect(() => { setAuto(mode.auto); }, [mode.auto]); // onboarding's "Fully automate" turns Autopilot on

  const load = useCallback(async () => {
    const a = await fetch(`/api/founders/${id}`, { cache: "no-store" });
    if (!a.ok) { setErr("This brief doesn't exist."); return; }
    let t: TeamView = await (await fetch(`/api/founders/${id}/team`, { cache: "no-store" })).json();
    if (!t.team?.length) t = await (await fetch(`/api/founders/${id}/team`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action: "sample" }) })).json();
    setF(await a.json()); setTv(t); setAns([]); setMore(false);
  }, [id]);
  useEffect(() => { load(); }, [load]);

  const is = f?.issues.at(-1);
  const items: Item[] = useMemo(() => is?.items ?? [], [is]);
  // One per kind (launch, repo, MCP) first, then the rest; highest relevance first, search order breaks ties.
  const order = useMemo(() => {
    const ranked = items.map((_, k) => k).sort((x, y) => (items[y].score ?? 0) - (items[x].score ?? 0) || x - y);
    if (items.every((x) => x.basis)) return ranked.slice(0, more ? ranked.length : 3); // scripted month: top 3, the rest behind "Show more"
    const firsts = ranked.filter((k, n) => ranked.findIndex((j) => items[j].topic === items[k].topic) === n);
    return [...firsts, ...ranked.filter((k) => !firsts.includes(k))].slice(0, TOP);
  }, [items, more]);
  const extra = items.every((x) => x.basis) && !more ? items.length - order.length : 0;
  const i = ans.length;
  const idx = order[i];
  const item = idx === undefined ? undefined : items[idx];
  const done = order.length > 0 && i >= order.length;
  // When the month's run finishes, the last hand-off sheet gets out of the way of the summary.
  useEffect(() => { if (!done) return; const t = setTimeout(() => setFly(null), 2600); return () => clearTimeout(t); }, [done]);
  const who = (k: number) => { const s = tv?.suggestions[k]; const m = s ? tv?.team.find((x) => x.id === s.to) : null; return s && m ? { id: m.id, name: s.name.split(" ")[0], role: m.role } : null; };

  // `picked`: people chosen in "Send to other people"; the flight goes to the first one.
  // `picked === null`: "Interesting", the founder keeps it and nobody gets it.
  const [picking, setPicking] = useState(false);
  const answer = useCallback((yes: boolean, picked?: OrgPerson[] | null) => {
    if (item === undefined || busy) return;
    const w = picked?.length ? { id: picked[0].id, name: picked[0].name.split(" ")[0], role: picked.length > 1 ? `and ${picked.length - 1} more` : picked[0].role } : yes && picked !== null ? who(idx) : null;
    setAns((a) => [...a, { idx, yes, sent: w ?? undefined }]);
    // Record the send on the server right away, so the org chart and inboxes show it.
    const tos = picked?.length ? picked.map((p) => p.id) : w ? [tv?.suggestions[idx]?.to].filter((x): x is string => !!x) : [];
    if (tos.length && is) fetch(`/api/founders/${id}/delegate`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ issue: is.no, picks: tos.map((to) => ({ idx, to })) }) }).catch(() => {});
    // A Yes with no recipient stays with the founder: remember it so the org chart shows it under "You".
    if (yes && !w && is && item) try {
      const k = `kept:${id}`, prev = JSON.parse(localStorage.getItem(k) ?? "[]") as { issue: number; idx: number }[];
      if (!prev.some((x) => x.issue === is.no && x.idx === idx)) localStorage.setItem(k, JSON.stringify([...prev, { issue: is.no, idx, title: item.title, url: item.url, topicLabel: item.topicLabel, at: new Date().toISOString() }]));
    } catch { /* storage off */ }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [item, busy, tv, idx]);

  // Autopilot: every card goes to its owner without a Yes; the founder watches and can undo.
  useEffect(() => {
    if (!auto || done || item === undefined || busy) return;
    const t = setTimeout(() => answer(true), AUTO_MS);
    return () => clearTimeout(t);
  }, [auto, done, item, busy, answer]);
  const undoSend = (j: number) => setAns((a) => a.map((x, k) => (k === j ? { ...x, yes: false, sent: undefined } : x)));

  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight" || e.key.toLowerCase() === "y") answer(true);
      if (e.key === "ArrowLeft" || e.key.toLowerCase() === "n") answer(false);
      if (e.key === "Backspace") setAns((a) => a.slice(0, -1));
    };
    window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k);
  }, [answer]);

  async function next() {
    if (!is) return;
    setErr("");
    const picks = ans.flatMap((a) => a.sent ? [{ idx: a.idx, to: tv!.suggestions[a.idx]!.to }] : []);
    if (picks.length) {
      setBusy(`Sending ${picks.length} to your team…`);
      const r = await fetch(`/api/founders/${id}/delegate`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ issue: is.no, picks }) });
      if (!r.ok) { setErr((await r.json().catch(() => ({}))).error ?? "Sending failed"); setBusy(""); return; }
    }
    setBusy("Learning from your answers and finding next month's launches…");
    const ratings = Object.fromEntries(items.map((_, k) => { const a = ans.find((x) => x.idx === k); return [k, { vote: a ? (a.yes ? "up" : "down") : null, reason: a && !a.yes ? "topic" : null }]; }));
    const r = await fetch(`/api/founders/${id}/feedback`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ issue: is.no, ratings, free: "" }) });
    if (!r.ok) { setErr((await r.json().catch(() => ({}))).error ?? "Something went wrong"); setBusy(""); return; }
    await load(); setBusy(""); window.scrollTo(0, 0);
  }

  if (err && !f) return <main className="go-main"><p className="err">{err}</p></main>;
  if (!f || !is || !tv) return <main className="go-main"><p className="mute">Loading…</p></main>;
  const sentList = ans.filter((a) => a.sent);
  const last = ans.at(-1);
  const w = idx === undefined ? null : who(idx);
  // Live demo: the Slack alert sends this card if it is urgent, otherwise the month's first urgent card.
  const alertIdx = idx !== undefined && items[idx] && layerFor(items[idx]).layer === "founder" ? idx : items.findIndex((x) => layerFor(x).layer === "founder");
  const sendAlert = async () => {
    setAlertMsg("Sending…");
    const r = await fetch(`/api/founders/${id}/alert`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ issue: is.no, idx: alertIdx }) }).catch(() => null);
    const j = r ? await r.json().catch(() => ({})) : {};
    setAlertMsg(r?.ok && j.ok ? "Sent to Slack ✓" : (j.detail || j.error || "Couldn't reach Slack"));
    setTimeout(() => setAlertMsg(""), 5000);
  };
  const company = f.profile.sector.split(",")[0];
  // Founders plan in engineer-weeks; an hour total like ~376 reads as false precision.
  const span = (h: number) => (h >= 40 ? `${Math.round(h / 40)} engineer-weeks` : `${h} hours`);
  const potential = order.reduce((h, k) => h + (items[k]?.target?.hours ?? 0), 0);
  const hours = ans.filter((a) => a.yes).reduce((h, a) => h + (items[a.idx]?.target?.hours ?? 0), 0);

  return (
    <main className="go-main">
      <div className="go-top">
        {i > 0 && !done ? <button type="button" className="go-back" onClick={() => setAns((a) => a.slice(0, -1))}><svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true"><path d="M10 3 5 8l5 5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"/></svg>Back</button>
          : <Link className="go-back" href="/"><svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true"><path d="M10 3 5 8l5 5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"/></svg>Back</Link>}
        <strong>{company}</strong>
        <label className="go-auto"><input type="checkbox" checked={auto} onChange={(e) => { setAuto(e.target.checked); setMode({ auto: e.target.checked }); }} /> Autopilot</label>
        <button type="button" className="go-link go-gear" aria-expanded={gear} onClick={() => setGear((g) => !g)}>Settings</button>
      </div>
      <ReadingFrom href={`/f/${id}/connect`} />
      {!done && potential > 0 && <p className="go-how">{order.length} cards this month. If your team acts on all {order.length}, Relay estimates <b>~{span(potential)}</b> saved.</p>}
      {gear && <div className="go-card go-settings"><ModePicker mode={mode} set={setMode} /></div>}
      {auto && <p className="go-how">Autopilot sends each item to the person who owns it. Undo any send.</p>}
      {auto && ans.length > 0 && (
        <ul className="go-feed">{ans.map((a, j) => { const s = tv.suggestions[a.idx]; const b = items[a.idx].basis; return (
          <li key={j}>{a.sent ? <>Sent <b>{items[a.idx].title.split(":")[0]}</b> to <b>{a.sent.name}</b> ({a.sent.role}){b ? `: ${b.about}, ${b.source} ${day(b.date)}` : s?.why ? `: ${s.why}` : ""}.</> : <>Kept <b>{items[a.idx].title.split(":")[0]}</b> for you.</>}
            {a.sent && <button type="button" className="go-link" onClick={() => undoSend(j)}>Undo</button>}</li>); })}</ul>
      )}

      {is.no > 1 && i === 0 && is.events.length > 0 && (
        <section className="go-changed">
          <h2>What changed since last month</h2>
          <ul>{is.events.slice(0, 6).map((e, k) => <li key={k}><b>{e.field}</b> {e.before && <s>{e.before}</s>} → {e.after}<div className="mute">{e.why}</div></li>)}</ul>
        </section>
      )}

      {!done && item && (<>
        <div className="go-progress" aria-label={`${i + 1} of ${order.length}`}>{order.map((_, k) => <span key={k} className={k < i ? "d" : k === i ? "on" : ""} />)}</div>
        <article className="go-card">
          <div className="go-tag">{item.topicLabel.split(" · ")[0]}</div>
          <h1><a href={item.url} target="_blank" rel="noreferrer">{item.title}</a></h1>
          <Preview url={item.url} title={item.title} />
          {item.basis && <figure className="go-basis">
            <blockquote>{item.basis.quote}</blockquote>
            <figcaption>{item.basis.from}, {item.basis.source}{item.basis.channel ? ` ${item.basis.channel}` : ""}, {day(item.basis.date)}</figcaption>
          </figure>}
          {item.target && <p className="go-target"><span>We believe this will provide</span> {item.target.text}<small>Relay estimate</small></p>}
          {item.why?.length ? <><ul className="go-why">{item.why.map((x, k) => <li key={k}>{x}</li>)}</ul><p className="go-linkline"><a href={item.url} target="_blank" rel="noreferrer">{item.domain === "github.com" ? item.url.replace("https://", "") : item.domain}</a></p></>
            : item.value ? <p className="go-value"><b>Why it adds value:</b> {item.value}</p> : item.take && <p className="go-take">{item.take}</p>}
          {auto && <p className="go-autonote">Sending to {w ? w.name : "you"}…</p>}
        </article>
        {alertIdx >= 0 && <div className="go-urgent">
          {alertIdx === idx && <span className="go-upill">Urgent</span>}
          <button type="button" className="go-ubtn" disabled={alertMsg === "Sending…"} title={`Sends to Slack now: ${items[alertIdx].title}`} onClick={sendAlert}>{alertMsg || "🚨 Alert me in Slack now"}</button>
        </div>}
        {alertIdx >= 0 && alertIdx !== idx && <p className="go-ucap">Sends this month&apos;s urgent item: {items[alertIdx].title.split(":")[0]}</p>}
        {!auto && <div className="go-btns go-btns2">
          <button type="button" className={w ? "go-no" : "go-yes"} onClick={() => answer(true, null)}>Interesting</button>
          <button type="button" className="go-no" onClick={() => answer(false)}>Not interesting</button>
          {w && <button type="button" className="go-yes go-yes-av" title={`${w.name}, ${w.role}`} onClick={() => answer(true)}><Avatar id={w.id} size={24} /><span>Send to {w.name.split(" ")[0]} ({shortRole(w.role)})</span></button>}
          <button type="button" className={`go-pick${w ? "" : " go-span"}`} onClick={() => setPicking(true)}>{w ? "Send to other people" : "Send to people"}</button>
        </div>}
        <p className="go-note">Please note: more is in development, including switching-cost estimates for each tool, MCP servers and GitHub repo recommendations.</p>
        {last && !auto && <p className="go-toast">{last.sent ? <>Sent to <b>{last.sent.name}</b> ({last.sent.role}).</> : last.yes ? "Kept for you. You'll see more like that." : "Got it. Fewer like that next month."} <button type="button" className="go-link" onClick={() => setAns((a) => a.slice(0, -1))}>Undo</button></p>}
      </>)}

      {done && (
        <section className="go-card go-done">
          <h1>{auto ? "Autopilot sent this month" : "Done for this month"}</h1>
          <p>{ans.filter((a) => a.yes).length} yes, {ans.filter((a) => !a.yes).length} no{sentList.length ? `, ${sentList.length} sent to your team` : ""}.</p>
          {hours > 0 && <p className="go-total">Relay estimates this month saves your team <b>~{span(hours)}</b>.</p>}
          {sentList.length > 0 && <p className="mute">In 30 days Relay asks {sentList.map((a) => a.sent!.name).join(", ").replace(/, ([^,]*)$/, " and $1")} one question: still using it? That answer, not this estimate, is what counts.</p>}
          {sentList.length > 0 && <ul>{sentList.map((a, k) => <li key={k}><b>{a.sent!.name}</b> ({a.sent!.role}): {items[a.idx].title}</li>)}</ul>}
          <Wrapped company={company} hours={hours > 0 ? span(hours) : ""} picks={sentList.map((a) => ({ name: a.sent!.name, title: items[a.idx].title }))} />
          {extra > 0 && <button type="button" className="go-yes go-wide" onClick={() => setMore(true)}>Show {extra} more for you and your team</button>}
          <button type="button" className={extra > 0 ? "go-no go-wide" : "go-yes go-wide"} disabled={!!busy} onClick={next}>{busy || "Show next month"}</button>
          {err && <p className="err">{err}</p>}
        </section>
      )}

      {fly && <DelegateSheet key={sentCount} to={fly.to} title={fly.title} info={fly.item} people={tv?.org ?? undefined} onClose={() => setFly(null)} />}

      <nav className="go-more">
        <Link href={`/f/${id}/org`}>Your team</Link>
        <Link href={`/f/${id}/slack`}>See it in Slack</Link>
        <Link href={`/f/${id}/discord`}>See it in Discord</Link>
        <Link href={`/f/${id}/connect`}>Plug in your tools</Link>
        <Link href={`/f/${id}`}>All items</Link>
      </nav>
      <PeoplePicker open={picking} onClose={() => setPicking(false)} people={tv?.org ?? undefined} suggested={item && who(idx)?.id} onSend={(ps) => { setPicking(false); answer(true, ps); }} />
    </main>
  );
}
