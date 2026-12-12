import { NextResponse } from "next/server";
import { recordVote } from "@/lib/service";

// One-click pulse link from the email.
export async function GET(req: Request) {
  const u = new URL(req.url);
  const id = u.searchParams.get("founder") ?? "", v = u.searchParams.get("v");
  const issue = Number(u.searchParams.get("issue")), item = Number(u.searchParams.get("item"));
  if (!/^[0-9a-f-]{36}$/.test(id) || !["up", "more", "down"].includes(v ?? "")) return NextResponse.json({ error: "bad link" }, { status: 400 });
  await recordVote(id, issue, item, v as "up" | "more" | "down");
  return NextResponse.redirect(new URL(`/f/${id}#item-${item}`, req.url));
}
