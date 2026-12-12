import { after } from "next/server";
import { getFounder, saveFounder } from "@/lib/store";
import { buildMvp, type MvpFounder } from "@/lib/mvp";
import { answer, type TeamFounder } from "@/lib/team";

export const maxDuration = 300; // room for the MVP build in after()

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
  // Layer 3: a confirmed delegation becomes an MVP for that teammate, built after the response.
  if (v === "yes" && process.env.MVP_ON_YES !== "0") after(async () => {
    const g = (await getFounder(id)) as MvpFounder | null;
    if (!g) return;
    try { await buildMvp(g, r.id, "teammate_yes"); await saveFounder(g); } catch (e) { console.error("mvp on yes failed", e); }
  });
  return msg(v === "yes" ? "Noted. You'll keep getting items like this, and a small prototype to try is on its way." : "Noted. The router will send fewer of these to you.");
}
