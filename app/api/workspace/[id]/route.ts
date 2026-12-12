import { NextResponse } from "next/server";
import { z } from "zod";
import { getFounder, saveFounder } from "@/lib/store";
import { connected, isProvider, PARSE, fetchFake, PROVIDERS, setConnected, type WsFounder } from "@/lib/workspace";
import type { Founder } from "@/lib/profile";

type Ctx = { params: Promise<{ id: string }> };
const ok = (id: string) => /^[0-9a-f-]{36}$/.test(id);

const view = (f: WsFounder) => {
  const now = new Date(), on = new Set(connected(f));
  return { providers: PROVIDERS.map((p) => ({ ...p, connected: on.has(p.id), at: f.workspace?.connected[p.id] ?? null, mode: "fake", preview: on.has(p.id) ? PARSE[p.id](fetchFake(p.id, now), now).slice(0, 3) : [] })) };
};

export async function GET(_: Request, { params }: Ctx) {
  const id = (await params).id;
  const f = ok(id) ? await getFounder(id) : null;
  return f ? NextResponse.json(view(f as WsFounder)) : NextResponse.json({ error: "not found" }, { status: 404 });
}

// Fake OAuth: Allow on the consent card connects the provider at once.
const Body = z.object({ provider: z.string(), on: z.boolean() });
export async function POST(req: Request, { params }: Ctx) {
  const id = (await params).id;
  const b = Body.safeParse(await req.json().catch(() => null));
  if (!b.success || !(b.data.provider === "all" || isProvider(b.data.provider))) return NextResponse.json({ error: "Send {provider, on}" }, { status: 400 });
  const f = ok(id) ? ((await getFounder(id)) as (Founder & WsFounder) | null) : null;
  if (!f) return NextResponse.json({ error: "not found" }, { status: 404 });
  for (const p of b.data.provider === "all" ? PROVIDERS.map((x) => x.id) : [b.data.provider as (typeof PROVIDERS)[number]["id"]]) setConnected(f, p, b.data.on);
  await saveFounder(f);
  return NextResponse.json(view(f));
}
