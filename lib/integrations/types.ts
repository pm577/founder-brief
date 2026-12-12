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

export type Candidate = { login: string; url: string; evidence: string; name: string | null; blog: string | null; verified: string | null };
// "confirm": the source found candidates (e.g. Exa found GitHub profiles) and needs the founder to pick one.
export type Proposal = { source: string; mode: "live" | "sample" | "confirm"; events: ProfileEvent[]; notes: string[]; candidates?: Candidate[] };

export interface Source {
  id: string;
  label: string;
  configured(): boolean;
  needs: string[];
  propose(f: Founder, opts: { sample: boolean; now?: Date; input?: Inputs }): Promise<Proposal>;
}

// Per-request, opt-in inputs. Nothing is read unless the founder supplies it here (or the env sets it).
export type Inputs = { github?: string; site?: string; reads?: string[]; company?: string };
