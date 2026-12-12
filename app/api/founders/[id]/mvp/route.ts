import { NextResponse } from "next/server";
import { z } from "zod";
import { getFounder, saveFounder } from "@/lib/store";
import { buildMvp, mvpList, type MvpFounder } from "@/lib/mvp";

export const maxDuration = 300;
type Ctx = { params: Promise<{ id: string }> };
const load = async (id: string) => (/^[0-9a-f-]{36}$/.test(id) ? ((await getFounder(id)) as MvpFounder | null) : null);
const view = (f: MvpFounder) => ({ routes: f.routes ?? [], team: f.team ?? [], mvps: mvpList(f), sending: process.env.DELEGATE_SEND === "1" && !!process.env.RESEND_API_KEY });

export async function GET(_: Request, { params }: Ctx) {
  const f = await load((await params).id);
  return f ? NextResponse.json(view(f)) : NextResponse.json({ error: "not found" }, { status: 404 });
}

const Body = z.object({ route: z.string().max(40) });

// Founder asks for an MVP of one delegated item; it is built and sent to the teammate.
export async function POST(req: Request, { params }: Ctx) {
  const b = Body.safeParse(await req.json());
  if (!b.success) return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  const f = await load((await params).id);
  if (!f) return NextResponse.json({ error: "not found" }, { status: 404 });
  try {
    await buildMvp(f, b.data.route, "founder");
    await saveFounder(f);
    return NextResponse.json(view(f));
  } catch (e) { return NextResponse.json({ error: (e as Error).message }, { status: 400 }); }
}
