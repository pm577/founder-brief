import type { Founder, Issue, ProfileEvent } from "../profile";

// A channel delivers an issue somewhere (Slack, Notion, email).
// A source reads opt-in context and proposes profile changes as ProfileEvents.
// Neither edits core state directly: sources return events, routes decide.
export type Mode = "live" | "dry-run";
export type Delivery = { channel: string; mode: Mode; ok: boolean; detail: string; preview?: unknown };

export interface Channel {
  id: string;
  label: string;
  configured(): boolean;
  needs: string[]; // env vars that switch it from dry-run to live
  deliver(f: Founder, is: Issue, opts: { dry: boolean }): Promise<Delivery>;
}

export type Proposal = { source: string; mode: "live" | "sample"; events: ProfileEvent[]; notes: string[] };

export interface Source {
  id: string;
  label: string;
  configured(): boolean;
  needs: string[];
  propose(f: Founder, opts: { sample: boolean; now?: Date }): Promise<Proposal>;
}
