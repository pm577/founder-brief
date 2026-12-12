import { getFounder } from "@/lib/store";
import type { MvpFounder } from "@/lib/mvp";

// Serves a generated prototype. The HTML is model-written, so it runs under a
// CSP sandbox: opaque origin (no cookies, no app API), no network, inline only.
const CSP = "sandbox allow-scripts; default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; img-src data:; font-src data:";

export async function GET(req: Request) {
  const u = new URL(req.url);
  const id = u.searchParams.get("founder") ?? "";
  const f = /^[0-9a-f-]{36}$/.test(id) ? ((await getFounder(id)) as MvpFounder | null) : null;
  const x = f?.mvps?.find((m) => m.id === u.searchParams.get("mvp"));
  if (!x) return new Response("Not found", { status: 404 });
  return new Response(x.html, { headers: { "content-type": "text/html; charset=utf-8", "content-security-policy": CSP, "x-content-type-options": "nosniff" } });
}
