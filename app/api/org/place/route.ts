import { NextResponse } from "next/server";
import { z } from "zod";
import { ask } from "@/lib/claude";
import { placeByKeywords } from "@/lib/place";

const Body = z.object({ role: z.string().max(100), teams: z.array(z.object({ head: z.string().max(60), label: z.string().max(60), text: z.string().max(2000) })).max(12) });
const Pick = z.object({ head: z.string() });

// Which team a hand-added person joins. Claude reads the teams and the title; if it is slow,
// missing or unsure, the keyword match answers. Nothing is stored here.
export async function POST(req: Request) {
  const b = Body.safeParse(await req.json().catch(() => null));
  if (!b.success) return NextResponse.json({ error: "Invalid" }, { status: 400 });
  const { role, teams } = b.data;
  const fallback = placeByKeywords(role, teams);
  if (!process.env.ANTHROPIC_API_KEY || !role.trim()) return NextResponse.json({ head: fallback, by: "rules" });
  const prompt = `A startup's teams, each with its lead id and what its people do:\n${teams.map((t) => `- ${t.head}: ${t.label}. ${t.text.slice(0, 400)}`).join("\n")}\n\nA new person's title: "${role}". Which lead should they report to? Answer with that lead id, or "none" if they belong to no team (for example sales, finance or operations).`;
  const r = await Promise.race([ask(Pick, prompt).catch(() => null), new Promise<null>((ok) => setTimeout(() => ok(null), 2500))]);
  const head = r?.head && (r.head === "none" || teams.some((t) => t.head === r.head)) ? (r.head === "none" ? null : r.head) : fallback;
  return NextResponse.json({ head, by: r ? "claude" : "rules" });
}
