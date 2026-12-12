import { NextResponse } from "next/server";
import { z } from "zod";
import { type CardFounder } from "@/lib/cards";
import { postBrief } from "@/lib/slackbot";
import { getFounder } from "@/lib/store";

const Body = z.object({ founder_id: z.string().regex(/^[0-9a-f-]{36}$/), dry: z.boolean().optional() });

// Posts the launch cards to SLACK_CHANNEL as the bot. Dry run (payload to
// data/outbox/) unless SLACK_BOT_TOKEN and SLACK_CHANNEL are set and dry is false.
export async function POST(req: Request) {
  const b = Body.safeParse(await req.json().catch(() => null));
  if (!b.success) return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  const f = (await getFounder(b.data.founder_id)) as CardFounder | null;
  if (!f) return NextResponse.json({ error: "not found" }, { status: 404 });
  return NextResponse.json(await postBrief(f, { dry: b.data.dry ?? true }));
}
