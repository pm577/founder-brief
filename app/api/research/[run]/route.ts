import { NextResponse } from "next/server";
import { readDeep } from "@/lib/research";

// Poll a deep research run. The page merges `structured` into its proposal.
export async function GET(_: Request, { params }: { params: Promise<{ run: string }> }) {
  const run = (await params).run;
  if (!/^[A-Za-z0-9_-]{6,80}$/.test(run)) return NextResponse.json({ error: "bad run id" }, { status: 400 });
  try { return NextResponse.json(await readDeep(run)); }
  catch (e) { return NextResponse.json({ status: "failed", error: (e as Error).message.slice(0, 200) }, { status: 502 }); }
}
