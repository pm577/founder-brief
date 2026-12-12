import { NextResponse } from "next/server";
import { z } from "zod";
import { createFounder } from "@/lib/service";
import { STYLES, TOPICS } from "@/lib/profile";

export const maxDuration = 60;
const Body = z.object({
  name: z.string().max(80).optional(), email: z.string().email().optional().or(z.literal("")),
  stage: z.string().min(1).max(40), sector: z.string().max(120),
  topics: z.array(z.enum(Object.keys(TOPICS) as [keyof typeof TOPICS])).max(4),
  style: z.enum(Object.keys(STYLES) as [keyof typeof STYLES]), focus: z.string().max(200),
  team: z.literal("sample").optional(), demo: z.boolean().optional(),
  script: z.literal("stage").optional(), // the verified Contoso Robotics stage demo (lib/demo-stage.ts)
  // A confirmed org chart from onboarding (app/onboard): becomes the routable team.
  org: z.array(z.object({ id: z.string().max(60), name: z.string().min(1).max(80), role: z.string().max(100), dept: z.enum(["ceo", "founders", "eng", "product", "science", "gtm", "ops"]), manager: z.string().max(60).nullable(),
    topics: z.array(z.enum(Object.keys(TOPICS) as [keyof typeof TOPICS])).max(8), focus: z.array(z.string().max(60)).max(8), url: z.string().max(300).optional(), tools: z.array(z.string().max(30)).max(10).optional(), works: z.string().max(160).optional(), deptLabel: z.string().max(40).optional() })).max(200).optional(),
});

export async function POST(req: Request) {
  const b = Body.safeParse(await req.json());
  if (!b.success) return NextResponse.json({ error: "Invalid survey" }, { status: 400 });
  if (!b.data.topics.length && !b.data.focus.trim()) return NextResponse.json({ error: "Pick a challenge or write a focus." }, { status: 400 });
  try {
    const f = await createFounder({ ...b.data, email: b.data.email || undefined });
    return NextResponse.json({ id: f.id });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: (e as Error).message }, { status: 500 });
  }
}
