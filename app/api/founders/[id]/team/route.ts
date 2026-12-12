import { NextResponse } from "next/server";
import { z } from "zod";
import { getFounder, saveFounder } from "@/lib/store";
import { orgTeam } from "@/lib/org";
import { enrich, newTeammate, owners, SAMPLE_TEAM, suggest, type TeamFounder } from "@/lib/team";

export const maxDuration = 60;
type Ctx = { params: Promise<{ id: string }> };

function view(f: TeamFounder) {
  const is = f.issues.at(-1);
  return {
    team: f.team ?? [], routes: f.routes ?? [], owners: owners(f.routes ?? []),
    org: (f as TeamFounder & { org?: unknown }).org ?? null, // set when onboarding built the chart from research
    suggestions: is ? is.items.map((a) => suggest(f, a)) : [],
    sending: process.env.DELEGATE_SEND === "1" && !!process.env.RESEND_API_KEY,
  };
}

export async function GET(_: Request, { params }: Ctx) {
  const id = (await params).id;
  if (!/^[0-9a-f-]{36}$/.test(id)) return NextResponse.json({ error: "not found" }, { status: 404 });
  const f = (await getFounder(id)) as TeamFounder | null;
  return f ? NextResponse.json(view(f)) : NextResponse.json({ error: "not found" }, { status: 404 });
}

const Body = z.discriminatedUnion("action", [
  z.object({ action: z.literal("sample") }),
  z.object({ action: z.literal("org") }), // the whole fictional org chart (lib/org.ts) as routable teammates
  z.object({ action: z.literal("add"), name: z.string().min(1).max(80), role: z.string().min(1).max(80), email: z.string().email().optional().or(z.literal("")), url: z.string().max(300).optional() }),
  z.object({ action: z.literal("remove"), id: z.string() }),
  z.object({ action: z.literal("enrich"), id: z.string() }),
]);

export async function POST(req: Request, { params }: Ctx) {
  const b = Body.safeParse(await req.json());
  if (!b.success) return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  const id = (await params).id;
  if (!/^[0-9a-f-]{36}$/.test(id)) return NextResponse.json({ error: "not found" }, { status: 404 });
  const f = (await getFounder(id)) as TeamFounder | null;
  if (!f) return NextResponse.json({ error: "not found" }, { status: 404 });
  f.team ??= [];
  const x = b.data;
  try {
    if (x.action === "sample") f.team = [...f.team.filter((m) => !m.sample), ...SAMPLE_TEAM.filter((s) => !f.team!.some((m) => m.id === s.id))];
    if (x.action === "org") f.team = [...f.team.filter((m) => !m.sample), ...orgTeam().filter((s) => !f.team!.some((m) => m.id === s.id))];
    if (x.action === "add") f.team.push(newTeammate(x, f.team.map((m) => m.id)));
    if (x.action === "remove") f.team = f.team.filter((m) => m.id !== x.id);
    if (x.action === "enrich") {
      const i = f.team.findIndex((m) => m.id === x.id);
      if (i < 0) return NextResponse.json({ error: "No such teammate" }, { status: 404 });
      if (f.team[i].sample) return NextResponse.json({ error: "Sample teammates are fictional; add a real teammate to look them up." }, { status: 400 });
      f.team[i] = await enrich(f.team[i], f.profile.sector);
    }
    await saveFounder(f);
    return NextResponse.json(view(f));
  } catch (e) { return NextResponse.json({ error: (e as Error).message }, { status: 500 }); }
}
