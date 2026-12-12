// Link preview image for a card: GitHub repos use GitHub's own social card;
// other pages use their og:image (looked up once, cached in memory). If there
// is none, a generated tile with the site name and title. Only https pages.
import { NextResponse } from "next/server";

const cache = new Map<string, string | null>();
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

function tile(host: string, title: string) {
  const words = title.split(/\s+/); const lines: string[] = []; let cur = "";
  for (const w of words) { if ((cur + " " + w).trim().length > 34) { lines.push(cur.trim()); cur = w; } else cur += " " + w; if (lines.length === 3) break; }
  if (lines.length < 3 && cur.trim()) lines.push(cur.trim());
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 630"><rect width="1200" height="630" fill="#F5F5F5"/><rect x="0" y="0" width="12" height="630" fill="#171717"/>`
    + `<text x="80" y="120" font-family="Geist,system-ui,sans-serif" font-size="34" fill="#737373">${esc(host)}</text>`
    + lines.map((l, i) => `<text x="80" y="${250 + i * 78}" font-family="Geist,system-ui,sans-serif" font-size="62" font-weight="600" fill="#171717">${esc(l)}</text>`).join("")
    + `</svg>`;
  return new NextResponse(svg, { headers: { "content-type": "image/svg+xml", "cache-control": "public, max-age=86400" } });
}

export async function GET(req: Request) {
  const q = new URL(req.url).searchParams;
  const raw = q.get("u") ?? "", title = (q.get("t") ?? "").slice(0, 120);
  let u: URL; try { u = new URL(raw); } catch { return tile("link", title); }
  // Public https hosts only: no IP literals, no single-label or local names.
  if (u.protocol !== "https:" || /^[\d.]+$|^\[|localhost|\.local$|\.internal$/i.test(u.hostname) || !u.hostname.includes(".")) return tile(u.hostname, title);
  const gh = u.hostname === "github.com" && u.pathname.split("/").filter(Boolean);
  if (gh && gh.length >= 2) return NextResponse.redirect(`https://opengraph.githubassets.com/1/${gh[0]}/${gh[1]}`, 302);
  if (!cache.has(u.href)) {
    let img: string | null = null;
    try {
      const r = await fetch(u.href, { signal: AbortSignal.timeout(3500), headers: { "user-agent": "Mozilla/5.0 (link preview)" }, redirect: "follow" });
      const html = (await r.text()).slice(0, 200_000);
      const m = html.match(/<meta[^>]+(?:property|name)=["'](?:og:image|twitter:image)["'][^>]*content=["']([^"']+)["']/i) ?? html.match(/<meta[^>]+content=["']([^"']+)["'][^>]*(?:property|name)=["'](?:og:image|twitter:image)["']/i);
      if (m) { const abs = new URL(m[1].replace(/&amp;/g, "&"), u.href); if (abs.protocol === "https:") img = abs.href; }
    } catch { /* no preview */ }
    cache.set(u.href, img);
  }
  const img = cache.get(u.href);
  // No real preview image: 404, so the card simply shows none (a text tile only repeated the headline).
  return img ? NextResponse.redirect(img, 302) : new NextResponse(null, { status: 404 });
}
