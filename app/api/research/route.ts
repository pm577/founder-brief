import { NextResponse } from "next/server";
import { z } from "zod";
import { propose, quickResearch, startDeep } from "@/lib/research";

export const maxDuration = 60;
// Research is about the person filling the form: consent is required, and
// nothing is stored until they confirm the proposed profile.
const Body = z.object({
  name: z.string().trim().min(2).max(80), company: z.string().trim().max(80).optional(),
  consent: z.literal(true), deep: z.boolean().optional(),
});

export async function POST(req: Request) {
  const b = Body.safeParse(await req.json().catch(() => null));
  if (!b.success) return NextResponse.json({ error: "Send {name, company?, consent: true, deep?}" }, { status: 400 });
  const { name, deep } = b.data, company = b.data.company || undefined;
  const [lanes, runId] = await Promise.all([
    quickResearch(name, company),
    deep ? startDeep(name, company).catch((e) => { console.error("deep research failed to start", e); return null; }) : Promise.resolve(null),
  ]);
  return NextResponse.json({ lanes, proposal: propose(name, company, lanes), runId });
}
