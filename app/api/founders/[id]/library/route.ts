import { NextResponse } from "next/server";
import { z } from "zod";
import { buildShelf, decide, rewind, send, shelfView, type LibFounder } from "@/lib/librarian";
import { getFounder, saveFounder } from "@/lib/store";

export const maxDuration = 60;
type Ctx = { params: Promise<{ id: string }> };
const ok = (id: string) => /^[0-9a-f-]{36}$/.test(id);

export async function GET(_: Request, { params }: Ctx) {
  const id = (await params).id;
  const f = ok(id) ? ((await getFounder(id)) as LibFounder | null) : null;
  return f ? NextResponse.json(shelfView(f)) : NextResponse.json({ error: "not found" }, { status: 404 });
}

const Body = z.discriminatedUnion("action", [
  z.object({ action: z.literal("build"), sample: z.boolean().default(false) }),
  z.object({ action: z.literal("decide"), id: z.string().max(40), pick: z.enum(["use", "skip"]) }),
  z.object({ action: z.literal("rewind"), id: z.string().max(40) }),
  z.object({ action: z.literal("send"), id: z.string().max(40), to: z.string().max(40).optional() }),
]);

export async function POST(req: Request, { params }: Ctx) {
  const id = (await params).id;
  const b = Body.safeParse(await req.json().catch(() => null));
  if (!b.success) return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  const f = ok(id) ? ((await getFounder(id)) as LibFounder | null) : null;
  if (!f) return NextResponse.json({ error: "not found" }, { status: 404 });
  const x = b.data;
  try {
    let notes: string[] = [];
    if (x.action === "build") notes = await buildShelf(f, { sample: x.sample });
    if (x.action === "decide") decide(f, x.id, x.pick);
    if (x.action === "rewind") rewind(f, x.id);
    if (x.action === "send") await send(f, x.id, x.to);
    await saveFounder(f);
    return NextResponse.json({ ...shelfView(f), notes });
  } catch (e) {
    const m = (e as Error).message;
    return NextResponse.json({ error: m }, { status: /^(unknown|already|no teammate|add your)/.test(m) ? 400 : 500 });
  }
}
