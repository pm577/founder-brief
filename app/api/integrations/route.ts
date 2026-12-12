import { NextResponse } from "next/server";
import { status } from "@/lib/integrations";

// Which integrations are live and which run as dry runs, plus the env vars each needs.
export async function GET() {
  return NextResponse.json({ integrations: status() });
}
