import { NextResponse } from "next/server";
import { sendIssue } from "@/lib/email";
import { getFounder } from "@/lib/store";

export async function POST(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const f = await getFounder((await params).id);
  if (!f) return NextResponse.json({ error: "not found" }, { status: 404 });
  try { await sendIssue(f); return NextResponse.json({ ok: true }); }
  catch (e) { return NextResponse.json({ error: (e as Error).message }, { status: 400 }); }
}
