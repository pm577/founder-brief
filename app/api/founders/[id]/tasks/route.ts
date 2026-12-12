import { NextResponse } from "next/server";
import { z } from "zod";
import { getFounder, saveFounder } from "@/lib/store";
import { addTask, buildDeck, deckView, submitDeck, syncTasks, type TaskFounder } from "@/lib/tasks";

export const maxDuration = 60;
type Ctx = { params: Promise<{ id: string }> };
const ok = (id: string) => /^[0-9a-f-]{36}$/.test(id);

export async function GET(_: Request, { params }: Ctx) {
  const id = (await params).id;
  const f = ok(id) ? ((await getFounder(id)) as TaskFounder | null) : null;
  return f ? NextResponse.json(deckView(f)) : NextResponse.json({ error: "not found" }, { status: 404 });
}

const Act = z.discriminatedUnion("kind", [
  z.object({ key: z.string(), kind: z.literal("vote"), vote: z.enum(["up", "more", "down"]), reason: z.enum(["generic", "stage", "knew", "source", "topic"]).nullable().optional() }),
  z.object({ key: z.string(), kind: z.literal("delegate"), to: z.string().optional() }),
  z.object({ key: z.string(), kind: z.literal("keep") }),
]);
const Body = z.discriminatedUnion("action", [
  z.object({ action: z.literal("sync"), sample: z.boolean().default(false) }),   // pull tasks from connected systems, then find resources
  z.object({ action: z.literal("add"), title: z.string().min(2).max(120), due: z.string().nullable().optional() }),
  z.object({ action: z.literal("deck") }),                                        // re-run Exa for the current tasks
  z.object({ action: z.literal("submit"), round: z.number().int(), acts: z.array(Act).max(40) }),
]);

export async function POST(req: Request, { params }: Ctx) {
  const id = (await params).id;
  const b = Body.safeParse(await req.json());
  if (!b.success) return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  const f = ok(id) ? ((await getFounder(id)) as TaskFounder | null) : null;
  if (!f) return NextResponse.json({ error: "not found" }, { status: 404 });
  const x = b.data;
  try {
    let notes: string[] = [], result: unknown = null;
    if (x.action === "sync") { notes = await syncTasks(f, { sample: x.sample }); notes.push(...(await buildDeck(f))); }
    if (x.action === "add") { addTask(f, x.title, x.due ?? null); notes = await buildDeck(f); }
    if (x.action === "deck") notes = await buildDeck(f);
    if (x.action === "submit") result = await submitDeck(f, x.round, x.acts);
    await saveFounder(f);
    return NextResponse.json({ ...deckView(f), notes, result });
  } catch (e) {
    const m = (e as Error).message;
    return NextResponse.json({ error: m }, { status: m.startsWith("stale") ? 409 : 500 });
  }
}
