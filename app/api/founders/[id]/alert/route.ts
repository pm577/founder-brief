import { NextResponse } from "next/server";
import { z } from "zod";
import { getFounder } from "@/lib/store";
import { isUrgent, postUrgent } from "@/lib/slackRoute";
import { suggest, type TeamFounder } from "@/lib/team";

const Body = z.object({ issue: z.number().int(), idx: z.number().int().min(0) });

// Urgent lane: posts a strategic card (regulation, M&A, funding, competitor) to Slack now,
// with an @mention of SLACK_ALERT_USER. Other cards are refused.
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const b = Body.safeParse(await req.json().catch(() => null));
  if (!b.success) return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  const f = await getFounder((await params).id);
  if (!f) return NextResponse.json({ error: "not found" }, { status: 404 });
  const it = f.issues.find((x) => x.no === b.data.issue)?.items[b.data.idx];
  if (!it) return NextResponse.json({ error: "card not found" }, { status: 404 });
  if (!isUrgent(it)) return NextResponse.json({ error: "Only strategic cards (regulation, M&A, funding, competitors) send urgent alerts." }, { status: 400 });
  const owner = suggest(f as TeamFounder, it);
  const detail = await postUrgent(f, it, { issue: b.data.issue, idx: b.data.idx, owner: owner ? { id: owner.to, name: owner.name } : null });
  return NextResponse.json({ ok: detail.startsWith("Posted to Slack"), detail });
}
