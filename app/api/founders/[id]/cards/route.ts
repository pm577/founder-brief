import { NextResponse } from "next/server";
import { cards, type CardFounder } from "@/lib/cards";
import { getFounder } from "@/lib/store";

// The launch cards (AI launches, suggested teammate, worth-switching report,
// decision) for any UI. Answer them through /api/mcp or the Slack buttons.
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const id = (await params).id;
  if (!/^[0-9a-f-]{36}$/.test(id)) return NextResponse.json({ error: "not found" }, { status: 404 });
  const f = (await getFounder(id)) as CardFounder | null;
  if (!f) return NextResponse.json({ error: "not found" }, { status: 404 });
  return NextResponse.json({ cards: cards(f) });
}
