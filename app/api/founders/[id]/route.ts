import { NextResponse } from "next/server";
import { getFounder } from "@/lib/store";

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const f = await getFounder((await params).id);
  return f ? NextResponse.json(f) : NextResponse.json({ error: "not found" }, { status: 404 });
}
