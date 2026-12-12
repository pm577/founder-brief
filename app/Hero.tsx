"use client";
// Start-screen hero: one card, one Yes, and the card landing with the person
// who will use it. Loops gently; static with reduced motion.
import { Avatar } from "./Visuals";
import { QUALIA_ORG } from "@/lib/demo-qualia";
import { FOUNDER_ID } from "@/lib/org";

export function Hero() {
  // No names or titles: the founder's name is typed live on stage. Everyone else spreads across the
  // width as avatars; the card lands on the first one (the robot-learning owner).
  const team = QUALIA_ORG.filter((p) => p.id !== FOUNDER_ID);
  const target = team.find((p) => p.id === "quantao") ?? team[0];
  const people = [target, ...team.filter((p) => p !== target)].slice(0, 12);
  return (
    <div className="hero" aria-hidden="true">
      <div className="hero-card">
        <span className="hero-tag">Open source, robot learning</span>
        <b>LeRobot v0.7.1 now trains on per-episode scores</b>
        <small>A pilot customer asked for scores LeRobot can read. Since 10 Dec, it reads them.</small>
        <span className="hero-yes">Send to the right person</span>
      </div>
      <div className="hero-tree">
        <div className="hero-you"><Avatar id="fabian" dept="ceo" name="" size={38} /></div>
        <div className="hero-leads">
          {people.map((p) => <div key={p.id} className={`hero-lead${p === target ? " on" : ""}`}><Avatar id={p.id} dept={p.dept} name="" size={34} /></div>)}
        </div>
        <span className="hero-dot" />
      </div>
    </div>
  );
}
