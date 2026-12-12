import { NextResponse } from "next/server";
import { z } from "zod";
import { researchOrg } from "@/lib/orgResearch";

export const maxDuration = 60;
// Public, business-level research only (names, current titles, profile links).
// Nothing is stored until the founder confirms the chart.
const Body = z.object({ name: z.string().trim().min(2).max(80), company: z.string().trim().min(1).max(80) });

export async function POST(req: Request) {
  const b = Body.safeParse(await req.json().catch(() => null));
  if (!b.success) return NextResponse.json({ error: "Send {name, company}" }, { status: 400 });
  try { return NextResponse.json(await researchOrg(b.data.name, b.data.company)); }
  catch (e) { console.error(e); return NextResponse.json({ error: (e as Error).message }, { status: 500 }); }
}
