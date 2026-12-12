import { NextResponse } from "next/server";
import { getFounder } from "@/lib/store";
import { suggestions, type TeamFounder } from "@/lib/team";

// Every delegated suggestion (task + resource -> teammate), newest first.
// Stable shape: DelegatedSuggestion in lib/team.ts.
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const id = (await params).id;
  if (!/^[0-9a-f-]{36}$/.test(id)) return NextResponse.json({ error: "not found" }, { status: 404 });
  const f = (await getFounder(id)) as TeamFounder | null;
  return f ? NextResponse.json({ suggestions: suggestions(f).reverse() }) : NextResponse.json({ error: "not found" }, { status: 404 });
}
