import { NextResponse } from "next/server";
import { z } from "zod";
import { DEMO_INPUT, SOURCES } from "@/lib/integrations";
import { getFounder, saveFounder } from "@/lib/store";

// Opt-in context: read a source, propose profile changes as ProfileEvents.
// apply: false (default) is a preview and changes nothing. apply: true writes the
// changes to the profile and queues the events in pendingContext, so they head the
// next issue's "what changed and why" list. Applied at most once per issue per source.
const Body = z.object({
  sources: z.array(z.string()).min(1), apply: z.boolean().optional(), sample: z.boolean().optional(), demo: z.boolean().optional(),
  input: z.object({ github: z.string().max(39).optional(), site: z.string().max(300).optional(), reads: z.array(z.string().max(300)).max(8).optional(), company: z.string().max(120).optional() }).optional(),
});

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const b = Body.safeParse(await req.json().catch(() => null));
  if (!b.success) return NextResponse.json({ error: "Send {sources: [...], apply?: boolean, sample?: boolean, input?: {github?, site?, reads?, company?}}" }, { status: 400 });
  const unknown = b.data.sources.filter((s) => !SOURCES[s]);
  if (unknown.length) return NextResponse.json({ error: `Unknown source: ${unknown.join(", ")}`, known: Object.keys(SOURCES) }, { status: 400 });
  const id = (await params).id;
  if (!/^[0-9a-f-]{36}$/.test(id)) return NextResponse.json({ error: "not found" }, { status: 404 });
  const f = await getFounder(id);
  if (!f) return NextResponse.json({ error: "not found" }, { status: 404 });

  const pending = f.pendingContext ?? [];
  const already = (s: string) => pending.some((e) => e.why.startsWith(prefix(s)));
  const proposals = [];
  for (const s of b.data.sources) {
    if (b.data.apply && already(s)) { proposals.push({ source: s, mode: "skipped", events: [], notes: ["Already applied for this issue"] }); continue; }
    try {
      const p = await SOURCES[s].propose(f, { sample: !!b.data.sample, input: b.data.demo ? { ...DEMO_INPUT, ...b.data.input } : b.data.input });
      p.events.forEach((e) => { e.why = `${prefix(s)}${e.why}`; });
      proposals.push(p);
    } catch (e) { proposals.push({ source: s, mode: "error", events: [], notes: [(e as Error).message] }); }
  }
  // propose() mutates f.profile in memory; only persist when asked to.
  if (b.data.apply) {
    f.pendingContext = [...pending, ...proposals.flatMap((p) => p.events)];
    await saveFounder(f);
  }
  return NextResponse.json({ applied: !!b.data.apply, proposals });
}

const prefix = (s: string) => `[${SOURCES[s]?.label ?? s}] `;
