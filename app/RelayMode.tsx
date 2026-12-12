"use client";
// How Relay works for this founder: approve each card, or fully automate, and where cards
// are delivered. Front end only for now: kept in this browser; /go's Autopilot follows it.
import { useEffect, useState } from "react";
import { AppLogo } from "./Apps";

export type Mode = { auto: boolean; slack: boolean; discord: boolean; web: boolean };
const KEY = "relay:mode";
const START: Mode = { auto: false, slack: true, discord: false, web: true };

export function readMode(): Mode { try { return { ...START, ...JSON.parse(localStorage.getItem(KEY) ?? "{}") }; } catch { return START; } }
export function useMode() {
  const [m, setM] = useState<Mode>(START);
  useEffect(() => { setM(readMode()); }, []);
  const set = (p: Partial<Mode>) => setM((x) => { const n = { ...x, ...p }; try { localStorage.setItem(KEY, JSON.stringify(n)); } catch {} return n; });
  return [m, set] as const;
}

export function ModePicker({ mode, set }: { mode: Mode; set: (p: Partial<Mode>) => void }) {
  const where: [keyof Mode, string, string | null][] = [["slack", "Slack", "slack"], ["discord", "Discord", "discord"], ["web", "Here on the web", null]];
  return (
    <div className="rm">
      <p className="rm-h">How should Relay work?</p>
      <div className="rm-opts" role="radiogroup" aria-label="How Relay works">
        <button type="button" role="radio" aria-checked={!mode.auto} className="rm-opt" onClick={() => set({ auto: false })}>
          <b>I approve each one</b><small>You tap Send or No on every card.</small>
        </button>
        <button type="button" role="radio" aria-checked={mode.auto} className="rm-opt" onClick={() => set({ auto: true })}>
          <b>Fully automate</b><small>Relay sends each card to the right person. You can undo.</small>
        </button>
      </div>
      <p className="rm-h">Deliver in</p>
      <div className="rm-where">
        {where.map(([k, label, logo]) => (
          <button key={k} type="button" className="rm-chip" aria-pressed={!!mode[k]} onClick={() => set({ [k]: !mode[k] } as Partial<Mode>)}>
            {logo && <AppLogo id={logo} size={16} />}{label}
          </button>
        ))}
      </div>
    </div>
  );
}
