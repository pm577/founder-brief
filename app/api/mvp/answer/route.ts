import { getFounder, saveFounder } from "@/lib/store";
import { answerMvp, type MvpFounder } from "@/lib/mvp";

// One-click answer from the MVP email. Same link-scanner caveat as /api/f.
export async function GET(req: Request) {
  const u = new URL(req.url);
  const v = u.searchParams.get("v");
  const id = u.searchParams.get("founder") ?? "";
  const msg = (t: string) => new Response(`<!doctype html><meta name=viewport content="width=device-width"><body style="font-family:system-ui;padding:40px;max-width:520px">${t}</body>`, { headers: { "content-type": "text/html" } });
  if (!/^[0-9a-f-]{36}$/.test(id) || (v !== "build" && v !== "pass")) return msg("This link is no longer valid.");
  const f = (await getFounder(id)) as MvpFounder | null;
  if (!f) return msg("This link is no longer valid.");
  const x = answerMvp(f, u.searchParams.get("mvp") ?? "", v);
  if (!x) return msg("Already answered. Thanks.");
  await saveFounder(f);
  return msg(v === "build" ? "Noted. Your founder will see that you're trying it." : "Noted. Parked for now.");
}
