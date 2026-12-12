"use client";
// Relay Wrapped: the month in one card a founder can post. Founder-to-founder is the loop:
// another founder sees "3 tools handed to my team" and asks what Relay is.
// Honest by design: at month end we know what was sent, not what stuck, so the card says
// "handed to", marks the hours as an estimate, and promises the 30-day check.
import { useState } from "react";

type Pick = { name: string; title: string };

export function Wrapped({ company, picks, hours }: { company: string; picks: Pick[]; hours: string }) {
  const [copied, setCopied] = useState(false);
  if (!picks.length) return null;
  const month = new Date().toLocaleString("en-GB", { month: "long" });
  const top = picks[0];
  const short = (t: string) => t.split(":")[0].trim();
  const text = `${company}'s ${month} on Relay: ${picks.length} new tool${picks.length > 1 ? "s" : ""} matched to problems my team already had, each handed to the person who'll use it. Top pick: ${short(top.title)}, to ${top.name}.${hours ? ` Estimated ${hours} saved; we check what's still in use in 30 days.` : ""}`;
  const copy = async () => { try { await navigator.clipboard.writeText(text); setCopied(true); setTimeout(() => setCopied(false), 1600); } catch { /* clipboard blocked */ } };
  return (
    <figure className="wr" aria-label={`${company}'s ${month} on Relay`}>
      <div className="wr-card">
        <span className="wr-k">{company} · {month}</span>
        <b className="wr-n">{picks.length}</b>
        <span className="wr-l">tool{picks.length > 1 ? "s" : ""} handed to the team</span>
        {hours && <span className="wr-l">~{hours} saved <small>(Relay estimate)</small></span>}
        <span className="wr-top">Top pick: {short(top.title)} → {top.name}</span>
      </div>
      <figcaption className="wr-share">
        <a className="go-no" href={`https://x.com/intent/post?text=${encodeURIComponent(text)}`} target="_blank" rel="noreferrer">Post on X</a>
        <a className="go-no" href={`https://www.linkedin.com/feed/?shareActive=true&text=${encodeURIComponent(text)}`} target="_blank" rel="noreferrer" onClick={copy}>Post on LinkedIn</a>
        <button type="button" className="go-no" onClick={copy}>{copied ? "Copied" : "Copy text"}</button>
      </figcaption>
    </figure>
  );
}
