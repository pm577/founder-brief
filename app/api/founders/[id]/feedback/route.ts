import { NextResponse } from "next/server";
import { z } from "zod";
import { submitPulse } from "@/lib/service";

export const maxDuration = 60;
const Body = z.object({
  issue: z.number().int(),
  ratings: z.record(z.string(), z.object({ vote: z.enum(["up", "more", "down"]).nullable(), reason: z.enum(["generic", "stage", "knew", "source", "topic"]).nullable().optional() })),
  free: z.string().max(500).default(""),
});

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const b = Body.safeParse(await req.json());
  if (!b.success) return NextResponse.json({ error: "Invalid feedback" }, { status: 400 });
  try {
    const ratings = Object.fromEntries(Object.entries(b.data.ratings).map(([k, v]) => [Number(k), v]));
    await submitPulse((await params).id, b.data.issue, ratings, b.data.free);
    return NextResponse.json({ ok: true });
  } catch (e) {
    const m = (e as Error).message;
    return NextResponse.json({ error: m }, { status: m === "not found" ? 404 : m.startsWith("stale") ? 409 : 500 });
  }
}
