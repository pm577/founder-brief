"use client";
// "Add other people": a glass org tree that springs open from a /go card so the founder can send the
// card to more people than the suggested owner. Pattern from Slack/Linear/Figma share pickers: the
// suggested person is preselected, tap avatars to toggle, search narrows, picked people show as chips,
// one "Send to N" confirm, Esc or click outside closes. Front end only.
// Motion per Emil Kowalski: grows from its trigger's corner (never from 0), ease-out in with a small
// overshoot, quicker plain exit, press scale .97, nodes settle 18ms apart, reduced motion = fade.
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Avatar } from "./Visuals";
import { QUALIA_ORG } from "@/lib/demo-qualia";
import { FOUNDER_ID, type OrgPerson } from "@/lib/org";

type TreeProps = { open: boolean; onClose: () => void; people?: OrgPerson[]; suggested?: string; onSend?: (ps: OrgPerson[]) => void; origin?: "chip" | "center" };

export function PeoplePicker({ open, onClose, people = QUALIA_ORG, suggested, onSend, origin = onSend ? "center" : "chip" }: TreeProps) {
  const pickMode = !!onSend;
  const [sel, setSel] = useState<string[]>([]), [q, setQ] = useState("");
  const find = useRef<HTMLInputElement>(null);
  useEffect(() => { if (open) { setSel(pickMode && suggested ? [suggested] : []); setQ(""); setTimeout(() => find.current?.focus(), 60); } }, [open, pickMode, suggested]);
  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    addEventListener("keydown", k); return () => removeEventListener("keydown", k);
  }, [open, onClose]);
  const founder = people.find((p) => p.id === FOUNDER_ID);
  const leads = people.filter((p) => p.manager === FOUNDER_ID);
  const under = (id: string) => people.filter((p) => p.manager === id);
  const toggle = (id: string) => setSel((s) => (pickMode ? (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]) : s[0] === id ? [] : [id]));
  const [host, setHost] = useState<HTMLElement | null>(null);
  useEffect(() => setHost(document.body), []);
  let i = 0;
  const Node = ({ p }: { p: OrgPerson }) => (
    <button type="button" className="at-node" data-dim={!!q.trim() && !`${p.name} ${p.role}`.toLowerCase().includes(q.trim().toLowerCase())} aria-pressed={sel.includes(p.id)} style={{ ["--i" as string]: i++ }} onClick={() => toggle(p.id)}>
      <Avatar id={p.id} dept={p.dept} name={p.name} size={28} />
      <span><b>{p.name.split(" ")[0]}{p.id === suggested ? <em> suggested</em> : null}</b><small>{p.role}</small></span>
    </button>
  );
  const chosen = sel.map((id) => people.find((p) => p.id === id)!).filter(Boolean);
  if (!host) return null;
  // Portalled to <body>, so no stacking context on the page can sit above it.
  return createPortal(<>
    <div className="at-scrim" data-open={open} onClick={onClose} aria-hidden="true" />
    <div className="at-panel" data-open={open} data-origin={origin} role="dialog" aria-modal="true" aria-label="Add other people" inert={!open}>
      <div className="at-head">
        <b>Add other people</b>
        <input ref={find} className="at-find" type="search" placeholder="Search name or role" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search people" />
        <button type="button" className="at-x" onClick={onClose}>Close</button>
      </div>
      <div className="at-tree">
        {founder && <div className="at-root"><Node p={founder} /></div>}
        <div className="at-cols">
          {leads.map((l) => (
            <div key={l.id} className="at-col">
              <Node p={l} />
              {under(l.id).map((r) => <div key={r.id} className="at-sub"><Node p={r} /></div>)}
            </div>
          ))}
        </div>
      </div>
      {pickMode
        ? <div className="at-send"><span className="at-chips" aria-live="polite">{chosen.length ? chosen.map((p) => <button key={p.id} type="button" className="at-tok" onClick={() => toggle(p.id)} aria-label={`Remove ${p.name}`}><Avatar id={p.id} dept={p.dept} size={18} />{p.name.split(" ")[0]}<span aria-hidden="true">×</span></button>) : <span className="mute">Nobody picked yet</span>}</span>
            <button type="button" className="go-yes" disabled={!chosen.length} onClick={() => onSend!(chosen)}>{chosen.length > 1 ? `Send to ${chosen.length} people` : chosen.length ? `Send to ${chosen[0].name.split(" ")[0]}` : "Send"}</button></div>
        : <p className="at-foot" aria-live="polite">{chosen[0] ? <>{chosen[0].name}: profile insights open here next.</> : "Tap a person."}</p>}
    </div>
  </>, host);
}
