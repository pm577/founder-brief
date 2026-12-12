"use client";
// The simple path: one card at a time, Yes or No.
// Yes = useful; if a teammate owns that kind of thing, it is sent to them.
// No = not for me; the feed learns. After the last card the next issue is
// built and its "what changed" list is shown at the top.
import { use, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import type { Founder } from "@/lib/profile";
import type { Suggestion, Teammate } from "@/lib/team";
import "./go.css";

type TeamView = { team: Teammate[]; suggestions: Suggestion[] };
type Ans = { yes: boolean; sent?: { name: string; role: string; why: string } };

export default function Go({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [f, setF] = useState<Founder | null>(null);
  const [tv, setTv] = useState<TeamView | null>(null);
  const [ans, setAns] = useState<Ans[]>([]);
  const [busy, setBusy] = useState("");
  const [err, setErr] = useState("");

  const load = useCallback(async () => {
    const a = await fetch(`/api/founders/${id}`, { cache: "no-store" });
    if (!a.ok) { setErr("This brief doesn't exist."); return; }
    let t: TeamView = await (await fetch(`/api/founders/${id}/team`, { cache: "no-store" })).json();
    if (!t.team?.length) t = await (await fetch(`/api/founders/${id}/team`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action: "sample" }) })).json();
    setF(await a.json()); setTv(t); setAns([]);
  }, [id]);
  useEffect(() => { load(); }, [load]);

  const is = f?.issues.at(-1);
  const items = is?.items ?? [];
  const i = ans.length;
  const item = items[i];
  const done = items.length > 0 && i >= items.length;

  const answer = useCallback((yes: boolean) => {
    if (!item || busy) return;
    const s = yes ? tv?.suggestions[i] : null;
    const m = s ? tv?.team.find((x) => x.id === s.to) : null;
    setAns((a) => [...a, { yes, sent: s && m ? { name: s.name, role: m.role, why: s.why } : undefined }]);
  }, [item, busy, tv, i]);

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
    const picks = ans.flatMap((a, idx) => a.sent ? [{ idx, to: tv!.suggestions[idx]!.to }] : []);
    if (picks.length) {
      setBusy(`Sending ${picks.length} to your team…`);
      const r = await fetch(`/api/founders/${id}/delegate`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ issue: is.no, picks }) });
      if (!r.ok) { setErr((await r.json().catch(() => ({}))).error ?? "Sending failed"); setBusy(""); return; }
    }
    setBusy("Learning from your answers and searching the web for the next issue…");
    const ratings = Object.fromEntries(items.map((_, idx) => [idx, { vote: ans[idx] ? (ans[idx].yes ? "up" : "down") : null, reason: ans[idx] && !ans[idx].yes ? "topic" : null }]));
    const r = await fetch(`/api/founders/${id}/feedback`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ issue: is.no, ratings, free: "" }) });
    if (!r.ok) { setErr((await r.json().catch(() => ({}))).error ?? "Something went wrong"); setBusy(""); return; }
    await load(); setBusy(""); window.scrollTo(0, 0);
  }

  if (err && !f) return <main className="go-main"><p className="err">{err}</p></main>;
  if (!f || !is || !tv) return <main className="go-main"><p className="mute">Loading…</p></main>;
  const sentList = ans.filter((a) => a.sent);
  const last = ans.at(-1);

  return (
    <main className="go-main">
      <div className="go-top">
        <strong>Founder brief</strong>
        <span className="mute">Issue {is.no}</span>
      </div>
      <ol className="go-how">
        <li><b>1</b> See one new AI launch</li>
        <li><b>2</b> Press Yes or No</li>
        <li><b>3</b> Yes sends it to the right teammate. No teaches your feed</li>
      </ol>

      {is.no > 1 && i === 0 && is.events.length > 0 && (
        <section className="go-changed">
          <h2>What changed since issue {is.no - 1}</h2>
          <ul>{is.events.slice(0, 6).map((e, k) => <li key={k}><b>{e.field}</b> {e.before && <s>{e.before}</s>} → {e.after}<div className="mute">{e.why}</div></li>)}</ul>
        </section>
      )}

      {!done && item && (<>
        <div className="go-progress" aria-label={`Card ${i + 1} of ${items.length}`}>{items.map((_, k) => <span key={k} className={k < i ? "d" : k === i ? "on" : ""} />)}</div>
        <article className="go-card">
          <div className="go-tag">{item.topicLabel}</div>
          <h1><a href={item.url} target="_blank" rel="noreferrer">{item.title}</a></h1>
          <div className="mute">{item.domain}{item.date ? " · " + item.date.slice(0, 10) : ""}</div>
          {item.take && <p className="go-take">{item.take}</p>}
          {tv.suggestions[i] && <p className="go-hint">Yes sends this to <b>{tv.suggestions[i]!.name}</b></p>}
        </article>
        <div className="go-btns">
          <button type="button" className="go-no" onClick={() => answer(false)}>No</button>
          <button type="button" className="go-yes" onClick={() => answer(true)}>Yes</button>
        </div>
        {last && <p className="go-toast">{last.sent ? <>Sent to <b>{last.sent.name}</b> ({last.sent.role}) because {last.sent.why}.</> : last.yes ? "Saved. You'll see more like that." : "Got it. You'll see less like that."} <button type="button" className="go-link" onClick={() => setAns((a) => a.slice(0, -1))}>Undo</button></p>}
      </>)}

      {done && (
        <section className="go-card go-done">
          <h1>Done</h1>
          <p>{ans.filter((a) => a.yes).length} yes, {ans.filter((a) => !a.yes).length} no{sentList.length ? `, ${sentList.length} sent to your team` : ""}.</p>
          {sentList.length > 0 && <ul>{sentList.map((a, k) => <li key={k}><b>{a.sent!.name}</b> ({a.sent!.role}): {a.sent!.why}</li>)}</ul>}
          <button type="button" className="go-yes go-wide" disabled={!!busy} onClick={next}>{busy || "Build my next issue"}</button>
          {err && <p className="err">{err}</p>}
        </section>
      )}

      <nav className="go-more">
        <span className="mute">More:</span>
        <Link href={`/f/${id}`}>Full issue and profile</Link>
        <Link href={`/f/${id}/connect`}>Plug in your tools</Link>
        <Link href={`/f/${id}/swipe`}>Tasks</Link>
        <Link href={`/f/${id}/library`}>Library</Link>
        <Link href={`/f/${id}/mvp`}>MVPs</Link>
        <Link href="/research">Research a name</Link>
      </nav>
    </main>
  );
}
