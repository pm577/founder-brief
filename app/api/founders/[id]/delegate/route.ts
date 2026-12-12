import { NextResponse } from "next/server";
import { z } from "zod";
import { getFounder, saveFounder } from "@/lib/store";
import { delegate, type TeamFounder } from "@/lib/team";

export const maxDuration = 60;
const Body = z.object({ issue: z.number().int(), picks: z.array(z.object({ idx: z.number().int(), to: z.string().optional() })).max(20) });

// Routes items to teammates. Run before /feedback: the routing events land in
// pendingContext, which the next issue's change list consumes.
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const b = Body.safeParse(await req.json());
  if (!b.success) return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  const id = (await params).id;
  if (!/^[0-9a-f-]{36}$/.test(id)) return NextResponse.json({ error: "not found" }, { status: 404 });
  const f = (await getFounder(id)) as TeamFounder | null;
  if (!f) return NextResponse.json({ error: "not found" }, { status: 404 });
  try {
    const out = await delegate(f, b.data.issue, b.data.picks);
    await saveFounder(f);
    return NextResponse.json(out);
  } catch (e) {
    const m = (e as Error).message;
    return NextResponse.json({ error: m }, { status: m.startsWith("stale") ? 409 : 500 });
  }
}
