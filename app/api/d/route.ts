import { getFounder, saveFounder } from "@/lib/store";
import { answer, type TeamFounder } from "@/lib/team";

// One-click answer from a delegation email ("Yes" / "Not mine").
// Same caveat as /api/f: link scanners can pre-fetch GET links.
export async function GET(req: Request) {
  const u = new URL(req.url);
  const v = u.searchParams.get("v");
  const id = u.searchParams.get("founder") ?? "";
  const msg = (t: string) => new Response(`<!doctype html><meta name=viewport content="width=device-width"><body style="font-family:system-ui;padding:40px;max-width:520px">${t}</body>`, { headers: { "content-type": "text/html" } });
  if (!/^[0-9a-f-]{36}$/.test(id) || (v !== "yes" && v !== "no")) return msg("This link is no longer valid.");
  const f = (await getFounder(id)) as TeamFounder | null;
  if (!f) return msg("This link is no longer valid.");
  const r = answer(f, u.searchParams.get("route") ?? "", v);
  if (!r) return msg("Already answered. Thanks.");
  await saveFounder(f);
  return msg(v === "yes" ? "Noted. You'll keep getting items like this." : "Noted. The router will send fewer of these to you.");
}
