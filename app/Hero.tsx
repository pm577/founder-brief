"use client";
// Start-screen hero: one card, one Yes, and the card landing with the person
// who will use it. Loops gently; static with reduced motion.
import { Avatar } from "./Visuals";
import { QUALIA_ORG } from "@/lib/demo-qualia";
import { FOUNDER_ID } from "@/lib/org";

export function Hero() {
  // Fabian's direct reports at Qualia; the card goes to Quantao (robot learning).
  const leads = QUALIA_ORG.filter((p) => p.manager === FOUNDER_ID);
  return (
    <div className="hero" aria-hidden="true">
      <div className="hero-card">
        <span className="hero-tag">Open source, robot learning</span>
        <b>LeRobot v0.7.1 now trains on per-episode scores</b>
        <small>A pilot customer asked for scores LeRobot can read. Since 10 Dec, it reads them.</small>
        <span className="hero-yes"><Avatar id="quantao" dept="eng" size={18} />Send to Quantao</span>
      </div>
      <div className="hero-tree">
        <div className="hero-you"><Avatar id="fabian" dept="ceo" size={34} /><small>Fabian</small></div>
        <div className="hero-leads">
          {leads.map((p) => <div key={p.id} className={`hero-lead${p.id === "quantao" ? " on" : ""}`}><Avatar id={p.id} dept={p.dept} name={p.name} size={34} /><small>{p.name.split(" ")[0]}</small><span>{p.role}</span></div>)}
        </div>
        <span className="hero-dot" />
      </div>
    </div>
  );
}
