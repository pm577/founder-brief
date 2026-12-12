import { NextResponse } from "next/server";
import { fetchFake, isProvider } from "@/lib/workspace";

// The fake API: TheAgentCompany's workspace, in the response shape of each
// product's real API (Notion data source query, Slack conversations.history,
// Gmail threads, Google Calendar iCal, GitHub issues, Linear GraphQL, Drive
// files). Fictional data only; no keys, no network.
export async function GET(_: Request, { params }: { params: Promise<{ provider: string }> }) {
  const p = (await params).provider;
  if (!isProvider(p)) return NextResponse.json({ error: "unknown provider" }, { status: 404 });
  const body = fetchFake(p);
  if (typeof body === "string") return new Response(body, { headers: { "content-type": "text/calendar; charset=utf-8", "x-fake-api": "1" } });
  return NextResponse.json(body, { headers: { "x-fake-api": "1" } });
}
