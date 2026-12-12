"use client";
// The org chart, and the delegation flight: when the founder taps Yes, a small
// card leaves the founder's node and travels down the chain of command to the
// person it was sent to, lighting the path as it goes.
// Motion: ease-in-out for movement already on screen, ease-out for the arrival
// (Emil Kowalski's rules), ~300 ms per hop, transform/opacity only. With
// prefers-reduced-motion the path and the person light up with no travel.
import { createPortal } from "react-dom";
import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { audience, LAYERS, layerOf, type Layer } from "@/lib/layers";
import { FOUNDER_ID, ORG, orgOf, type OrgPerson } from "@/lib/org";
import { Avatar } from "./Visuals";
import "./org.css";

const MOVE = "cubic-bezier(0.645, 0.045, 0.355, 1)"; // ease-in-out (quad), for on-screen travel
const OUT = "cubic-bezier(0.23, 1, 0.32, 1)";        // strong ease-out, for arrival
const HOP = 320;

type Edge = { from: string; to: string; d: string };

// Optional: how many items each person has received, and a click handler to open their inbox.
type Extra = { counts?: Record<string, number>; picked?: string; onPick?: (id: string) => void; layer?: Layer | "" };
const Ctx = createContext<Extra & { org: ReturnType<typeof orgOf> }>({ org: orgOf(ORG) });
// Which managers' teams are expanded (deep levels start collapsed so the chart reads at a glance).
const Open = createContext<{ open: Set<string>; toggle: (id: string) => void }>({ open: new Set(), toggle: () => {} });
const R = 6; // connector corner radius

function Node({ x, lit, hit, lead }: { x: OrgPerson; lit: boolean; hit: boolean; lead?: boolean }) {
  const { counts, picked, onPick, layer, org } = useContext(Ctx);
  const n = counts?.[x.id] ?? 0;
  const cls = `org-node${lead ? " lead" : ""}${lit ? " lit" : ""}${hit ? " hit" : ""}${picked === x.id ? " picked" : ""}${onPick ? " pick" : ""}${layer && layerOf(x.id, org.byId) !== layer ? " dim" : ""}`;
  const body = <>
    <Avatar id={x.id} size={lead ? 34 : 28} name={x.name} dept={x.dept} />
    <span className="org-txt"><b>{x.name}</b><small title={x.role}>{x.role}</small>{x.works && <small className="org-works" title={x.works}>{x.works}</small>}</span>
    {n > 0 && <span className="org-n" aria-label={`${n} received`}>{n}</span>}
  </>;
  return onPick
    ? <button type="button" className={cls} data-org={x.id} onClick={() => onPick(x.id)}>{body}</button>
    : <div className={cls} data-org={x.id}>{body}</div>;
}

function Reports({ of, lit, hit, depth }: { of: string; lit: Set<string>; hit: string; depth: number }) {
  const { open, toggle } = useContext(Open);
  const { counts, org } = useContext(Ctx);
  const rs = org.reportsOf(of);
  if (!rs.length) return null;
  // Below the team leads' direct reports, a team shows as a stack until opened.
  if (depth >= 2 && !open.has(of)) {
    const n = rs.reduce((s, r) => s + (counts?.[r.id] ?? 0), 0);
    return (
      <button type="button" className="org-more" onClick={() => toggle(of)} aria-label={`Show ${rs.length} people`}>
        <span className="org-stack">{rs.slice(0, 4).map((r) => <Avatar key={r.id} id={r.id} size={20} name={r.name} dept={r.dept} />)}</span>
        <span>{rs.length} {rs.length > 1 ? "people" : "person"}</span>
        {n > 0 && <span className="org-n">{n}</span>}
      </button>
    );
  }
  return (
    <ul className="org-list">
      {rs.map((r) => <li key={r.id}><Node x={r} lit={lit.has(r.id)} hit={hit === r.id} /><Reports of={r.id} lit={lit} hit={hit} depth={depth + 1} /></li>)}
      {depth >= 2 && <li><button type="button" className="org-less" onClick={() => toggle(of)}>Show less</button></li>}
    </ul>
  );
}

// `people` defaults to the demo company; a founder onboarded from research passes their own org.
// `reveal` (onboarding): only these ids are shown, so the tree can build up person by person.
export default function OrgTree({ to, title, run = 0, onDone, people = ORG, reveal, ...extra }: { to?: string; title?: string; run?: number; onDone?: () => void; people?: OrgPerson[]; reveal?: Set<string> } & Extra) {
  const org = useMemo(() => orgOf(reveal ? people.filter((x) => reveal.has(x.id)) : people), [people, reveal]);
  const { byId, orgPath } = org;
  const box = useRef<HTMLDivElement>(null);
  const fly = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState<Edge[]>([]);
  const [lit, setLit] = useState<Set<string>>(new Set());
  const [hit, setHit] = useState("");
  const [open, setOpen] = useState<Set<string>>(new Set());
  const toggle = useCallback((id: string) => setOpen((o) => { const n = new Set(o); if (n.has(id)) n.delete(id); else n.add(id); return n; }), []);
  // Open the branch of whoever is picked, so their inbox and node are both visible.
  useEffect(() => { if (extra.picked) setOpen((o) => new Set([...o, ...orgPath(extra.picked!)])); }, [extra.picked]);

  // Connector lines, measured from the laid-out nodes (elbows: down from the manager, across to the report).
  const measure = useCallback(() => {
    const b = box.current; if (!b) return;
    const o = b.getBoundingClientRect();
    const r = (id: string) => { const el = b.querySelector(`[data-org="${id}"]`); if (!el) return null; const q = el.getBoundingClientRect(); return { l: q.left - o.left, t: q.top - o.top, w: q.width, h: q.height }; };
    const out: Edge[] = [];
    for (const x of org.people) {
      if (!x.manager) continue;
      const m = r(x.manager); if (!m) continue;
      if (x.manager === FOUNDER_ID) {
        // Founder to each team panel: down, across, down, with rounded corners.
        const c = r(`team-${x.dept}`); if (!c) continue;
        const sx = m.l + m.w / 2, ex = c.l + c.w / 2, y = m.t + m.h + 14, dir = Math.sign(ex - sx);
        out.push({ from: x.manager, to: x.id, d: dir === 0 ? `M${sx},${m.t + m.h} V${c.t}`
          : `M${sx},${m.t + m.h} V${y - R} Q${sx},${y} ${sx + dir * R},${y} H${ex - dir * R} Q${ex},${y} ${ex},${y + R} V${c.t}` });
      } else {
        // Inside a team: a rail from the manager's avatar down to each report.
        const c = r(x.id); if (!c) continue;
        const sx = m.l + (byId.get(x.manager)!.manager === FOUNDER_ID ? 25 : 22), cy = c.t + c.h / 2;
        out.push({ from: x.manager, to: x.id, d: `M${sx},${m.t + m.h} V${cy - R} Q${sx},${cy} ${sx + R},${cy} H${c.l}` });
      }
    }
    setEdges(out);
  }, [org]);
  useLayoutEffect(() => { measure(); }, [open, measure]);
  useLayoutEffect(() => {
    measure();
    const ro = new ResizeObserver(measure); if (box.current) ro.observe(box.current);
    return () => ro.disconnect();
  }, [measure]);

  // The flight.
  useEffect(() => {
    if (!to) return;
    const path = orgPath(to);
    const b = box.current, f = fly.current;
    if (!b || !f || path.length < 2) { setLit(new Set(path)); setHit(to); onDone?.(); return; }
    const timers: number[] = [];
    let anim: Animation | null = null, cancelled = false;
    // Open any collapsed team on the way, then fly once it is laid out.
    if (path.slice(0, -1).some((id) => !open.has(id))) setOpen((o) => new Set([...o, ...path]));
    const start = () => {
    if (cancelled) return;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    setHit(""); setLit(new Set([path[0]]));
    if (reduce) {
      timers.push(window.setTimeout(() => { setLit(new Set(path)); setHit(to); }, 50));
      timers.push(window.setTimeout(() => onDone?.(), 1200));
      return;
    }
    const o = b.getBoundingClientRect();
    const pts = path.map((id) => {
      const q = b.querySelector(`[data-org="${id}"]`)!.getBoundingClientRect();
      return { x: q.left - o.left + q.width / 2 - f.offsetWidth / 2, y: q.top - o.top + q.height / 2 - f.offsetHeight / 2 };
    });
    // One keyframe per node, with equal time per hop; ease-in-out on each hop, a slight lift while travelling.
    const n = pts.length - 1, total = HOP * n + 220;
    const kf: Keyframe[] = pts.map((p, k) => ({ transform: `translate(${p.x}px,${p.y}px) scale(${k === 0 ? 0.9 : 1})`, opacity: 1, offset: (HOP * k) / total, easing: MOVE }));
    kf[0].opacity = 0;
    const last = pts[n];
    kf.push({ transform: `translate(${last.x}px,${last.y}px) scale(0.6)`, opacity: 0, offset: 1, easing: OUT });
    anim = f.animate(kf, { duration: total, fill: "forwards" });
    path.forEach((id, k) => { if (k) timers.push(window.setTimeout(() => setLit((s) => new Set([...s, id])), HOP * k - 60)); });
    timers.push(window.setTimeout(() => setHit(to), HOP * n));
    timers.push(window.setTimeout(() => onDone?.(), total + 700));
    };
    let raf = requestAnimationFrame(() => { raf = requestAnimationFrame(start); });
    return () => { cancelled = true; cancelAnimationFrame(raf); timers.forEach(clearTimeout); anim?.cancel(); };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [to, run]);

  const founder = byId.get(FOUNDER_ID);
  if (!founder) return null;
  return (
    <Ctx.Provider value={{ ...extra, org }}>
    <Open.Provider value={{ open, toggle }}>
    <div className={`org${reveal ? " building" : ""}`} ref={box}>
      <svg className="org-lines" aria-hidden="true">
        {edges.map((e) => <path key={e.to} d={e.d} />)}
        {edges.map((e) => <path key={"l" + e.to} d={e.d} pathLength={1} className={`org-trail${lit.has(e.from) && lit.has(e.to) ? " lit" : ""}`} />)}
      </svg>
      <div className="org-root"><Node x={founder} lit={lit.has(founder.id)} hit={hit === founder.id} lead /></div>
      <div className="org-cols">
        {org.depts.map((d) => (
          <section key={d.id} className={`org-col${d.heads.some((h) => lit.has(h.id)) ? " lit" : ""}`} data-org={`team-${d.id}`} aria-label={d.label}>
            <div className="org-dept"><span className={`org-dot ${d.id}`} />{d.label}<span className="org-count">{d.size}</span></div>
            {d.heads.map((lead) => <div key={lead.id} className="org-head-grp"><Node x={lead} lit={lit.has(lead.id)} hit={hit === lead.id} lead /><Reports of={lead.id} lit={lit} hit={hit} depth={1} /></div>)}
          </section>
        ))}
      </div>
      <div className="org-fly" ref={fly} aria-hidden="true">{title ?? "New"}</div>
    </div>
    </Open.Provider>
    </Ctx.Provider>
  );
}

// Sheet shown on the founder screen right after "Yes": the tree, the flight, one line of copy.
export function DelegateSheet({ to, title, onClose, info, people = ORG }: { to: string; title: string; onClose: () => void; info?: Parameters<typeof audience>[0]; people?: OrgPerson[] }) {
  const { byId, orgPath } = useMemo(() => orgOf(people), [people]);
  const x = byId.get(to);
  const via = orgPath(to).slice(1, -1).map((id) => byId.get(id)!.name.split(" ")[0]);
  const [done, setDone] = useState(false);
  const a = info ? audience(info, to, orgPath) : null;
  // Close shortly after the card lands; a ref keeps re-renders of the parent (autopilot) from restarting the timer.
  const close = useRef(onClose); close.current = onClose;
  useEffect(() => { if (!done) return; const t = setTimeout(() => close.current(), 1400); return () => clearTimeout(t); }, [done]);
  useEffect(() => { const k = (e: KeyboardEvent) => { if (e.key === "Escape") close.current(); }; addEventListener("keydown", k); return () => removeEventListener("keydown", k); }, []);
  if (!x || typeof document === "undefined") return null;
  // Portalled to <body> so no transformed ancestor clips the backdrop.
  return createPortal(
    <div className="org-sheet" role="dialog" aria-label={`Sent to ${x.name}`} onClick={onClose}>
      <div className="org-panel" onClick={(e) => e.stopPropagation()}>
        <div className="org-head">
          <p className="org-who"><Avatar id={x.id} size={32} name={x.name} dept={x.dept} /> <b>Sent to {x.name}</b> <span className="mute">{x.role}{via.length ? ` · via ${via.join(" → ")}` : ""}</span></p>
          <button type="button" className="go-back" onClick={onClose}>Close</button>
        </div>
        {a && <p className="org-rule"><span className="org-pill">{LAYERS.find((l) => l.id === a.layer)!.label} · {a.why}</span>{a.cc.map((c) => <span key={c.id} className="org-pill cc">Also to {byId.get(c.id)!.name.split(" ")[0]}: {c.why}</span>)}</p>}
        <div className="org-scroll"><OrgTree to={to} title={title} people={people} onDone={() => setDone(true)} /></div>
      </div>
    </div>,
    document.body,
  );
}
