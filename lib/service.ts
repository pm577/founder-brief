import { randomUUID } from "crypto";
import { interpretFree, writeTakeaways } from "./claude";
import { runPlan } from "./exa";
import { SAMPLE_TEAM, type TeamFounder } from "./team";
import { DEMO_ITEMS, DEMO_PEOPLE } from "./demo";
import { teamOf, type OrgPerson } from "./org";
import { QUALIA_ITEMS } from "./demo-qualia";
import { getFounder, saveFounder } from "./store";
import { applyFree, applyVotes, newProfile, plan, type Founder, type Item, type ProfileEvent, type Reason, type Survey, type Vote } from "./profile";

const clone = <T,>(x: T): T => JSON.parse(JSON.stringify(x));

async function buildIssue(f: Founder, events: ProfileEvent[], free?: string) {
  const pl = plan(f.profile);
  const { items, notes } = await runPlan(f.profile, pl, f.seen);
  const team = ((f as TeamFounder).team ?? []).map((m) => `- ${m.name.split(" ")[0]}, ${m.role}: ${m.focus.join(", ")}`).join("\n");
  await writeTakeaways(items, f.profile, team);
  f.issues.push({ no: f.issues.length + 1, at: new Date().toISOString(), plan: pl, items, notes, events, free });
  f.snapshots.push(clone(f.profile));
  f.seen.push(...items.map((a) => a.url));
}

export async function createFounder(s: Survey & { name?: string; email?: string; team?: "sample"; demo?: boolean; script?: "qualia"; org?: OrgPerson[] }) {
  const f: Founder = { id: randomUUID(), name: (s.name ?? "").slice(0, 80), email: s.email?.trim() || null, profile: newProfile(s), issues: [], seen: [], snapshots: [] };
  if (s.team === "sample" || s.demo) (f as TeamFounder).team = clone([...SAMPLE_TEAM, ...(s.demo ? DEMO_PEOPLE : [])]);
  if (s.org?.length) { const org = s.org as OrgPerson[]; (f as TeamFounder & { org?: OrgPerson[] }).org = org; (f as TeamFounder).team = teamOf(org); }
  if (s.demo) {
    // Scripted first month for the stage demo; later months come from live search.
    const items = clone(s.script === "qualia" ? QUALIA_ITEMS : DEMO_ITEMS);
    f.issues.push({ no: 1, at: new Date().toISOString(), plan: plan(f.profile), items, notes: ["Scripted demo month"], events: [] });
    f.snapshots.push(clone(f.profile)); f.seen.push(...items.map((a) => a.url));
  } else await buildIssue(f, []);
  await saveFounder(f);
  return f;
}

export type Ratings = Record<number, { vote: Vote | null; reason?: Reason | null }>;

// Record votes on the latest issue without advancing (used by email links).
export async function recordVote(id: string, issueNo: number, idx: number, vote: Vote) {
  const f = await getFounder(id);
  const is = f?.issues.at(-1);
  if (!f || !is || is.no !== issueNo || !is.items[idx]) return null;
  is.items[idx].vote = vote;
  await saveFounder(f);
  return f;
}

export async function submitPulse(id: string, issueNo: number, ratings: Ratings, free: string) {
  const f = await getFounder(id);
  if (!f) throw new Error("not found");
  const is = f.issues.at(-1)!;
  if (is.no !== issueNo) throw new Error("stale issue: reload the page");
  is.items.forEach((a: Item, i) => {
    const r = ratings[i];
    if (r) { a.vote = r.vote; a.reason = r.vote === "down" ? r.reason ?? null : null; }
  });
  const events = [...(f.pendingContext ?? []), ...applyVotes(f.profile, is.items)];
  f.pendingContext = [];
  const text = free.trim().slice(0, 500);
  if (text) {
    const d = await interpretFree(text, f.profile);
    if (d) events.push(...applyFree(f.profile, text, d));
    else events.push({ field: "Free text", before: "", after: "not applied", why: "Claude couldn't read it; nothing changed from it", source: "free_text" });
  }
  await buildIssue(f, events, text || undefined);
  await saveFounder(f);
  return f;
}
