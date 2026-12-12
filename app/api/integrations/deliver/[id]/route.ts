import { NextResponse } from "next/server";
import { z } from "zod";
import { CHANNELS } from "@/lib/integrations";
import { getFounder } from "@/lib/store";

// Deliver the latest issue to the chosen channels. Unconfigured channels, or
// dry: true, write the exact payload to data/outbox/ and return it instead of sending.
const Body = z.object({ channels: z.array(z.string()).min(1).max(5), dry: z.boolean().optional() });

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const b = Body.safeParse(await req.json().catch(() => null));
  if (!b.success) return NextResponse.json({ error: "Send {channels: [...], dry?: boolean}" }, { status: 400 });
  const unknown = b.data.channels.filter((c) => !CHANNELS[c]);
  if (unknown.length) return NextResponse.json({ error: `Unknown channel: ${unknown.join(", ")}`, known: Object.keys(CHANNELS) }, { status: 400 });
  const id = (await params).id;
  if (!/^[0-9a-f-]{36}$/.test(id)) return NextResponse.json({ error: "not found" }, { status: 404 });
  const f = await getFounder(id);
  const is = f?.issues.at(-1);
  if (!f || !is) return NextResponse.json({ error: "not found" }, { status: 404 });
  const results = await Promise.all(b.data.channels.map((c) =>
    CHANNELS[c].deliver(f, is, { dry: !!b.data.dry }).catch((e) => ({ channel: c, mode: "live" as const, ok: false, detail: (e as Error).message }))));
  return NextResponse.json({ issue: is.no, results });
}
