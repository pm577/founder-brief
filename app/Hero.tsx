"use client";
// Start-screen hero: one card, one Yes, and the card landing with the person
// who will use it. Loops gently; static with reduced motion.
import { Avatar } from "./Visuals";
import { byId, DEPTS } from "@/lib/org";

export function Hero() {
  const leads = DEPTS.filter((d) => byId.has(d.lead)).map((d) => byId.get(d.lead)!);
  return (
    <div className="hero" aria-hidden="true">
      <div className="hero-card">
        <span className="hero-tag">AI security · GitHub</span>
        <b>garak: open-source LLM vulnerability scanner</b>
        <small>A prospect paused their pilot over prompt injection.</small>
        <span className="hero-yes"><Avatar id="ali" size={18} />Yes, send to Ali</span>
      </div>
      <div className="hero-tree">
        <div className="hero-you"><Avatar id="you" size={34} /><small>You</small></div>
        <div className="hero-leads">
          {leads.map((p) => <div key={p.id} className={`hero-lead${p.id === "ali" ? " on" : ""}`}><Avatar id={p.id} size={34} /><small>{p.name.split(" ")[0]}</small><span>{p.role}</span></div>)}
        </div>
        <span className="hero-dot" />
      </div>
    </div>
  );
}
