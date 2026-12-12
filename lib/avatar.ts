// Illustrated avatars, generated from a seed: flat shapes on a soft tinted
// circle (head, hair, eyes, smile, shoulders). No photos, no real faces, no
// network. Same seed, same face. Pure: usable on server, client and in the
// standalone pitch HTML (copied there verbatim as plain JS).

const SKIN = ["#F2D3B8", "#E8B992", "#D19A6E", "#A86E46", "#7A4A2C", "#F6DEC9"];
const HAIR = ["#2B2118", "#4A3222", "#8A5A2B", "#C99A55", "#1F1F24", "#7C2D12", "#9CA3AF"];
const SHIRT = ["#1F2937", "#2563EB", "#0F766E", "#7C3AED", "#BE185D", "#B45309", "#334155", "#15803D"];
// Soft backgrounds per team, so a glance at the tree shows the department.
export const TINT: Record<string, string> = { ceo: "#E5E7EB", founders: "#E0E7FF", eng: "#DBEAFE", product: "#EDE9FE", science: "#DCFCE7", gtm: "#FEF3C7", ops: "#FCE7F3" };

function hash(s: string) { let h = 2166136261; for (const c of s) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }

export function avatarSvg(seed: string, tint = "#E5E7EB"): string {
  const h = hash(seed), pick = <T,>(a: T[], k: number) => a[(h >>> k) % a.length];
  const skin = pick(SKIN, 0), hair = pick(HAIR, 3), shirt = pick(SHIRT, 6);
  const style = (h >>> 9) % 6, glasses = (h >>> 12) % 5 === 0, beard = (h >>> 14) % 6 === 0;
  const hairs = [
    `<path d="M30 40c0-12 9-20 20-20s20 8 20 20c-4-6-11-9-20-9s-16 3-20 9z" fill="${hair}"/>`,                                   // short
    `<path d="M28 44c-2-16 8-26 22-26s24 10 22 26c-2-8-6-12-10-13-6 4-18 4-24 0-4 1-8 5-10 13z" fill="${hair}"/>`,              // side part
    `<path d="M27 70V42c0-14 10-23 23-23s23 9 23 23v28h-8V44c-4-5-9-7-15-7s-11 2-15 7v26z" fill="${hair}"/>`,                   // long
    `<circle cx="50" cy="30" r="14" fill="${hair}"/><path d="M31 42c1-10 9-17 19-17s18 7 19 17c-5-4-11-6-19-6s-14 2-19 6z" fill="${hair}"/>`, // curly top
    `<path d="M31 38c2-10 10-16 19-16s17 6 19 16z" fill="${hair}"/><circle cx="66" cy="30" r="7" fill="${hair}"/>`,             // bun
    `<path d="M32 36c3-8 10-12 18-12s15 4 18 12c-6-2-12-3-18-3s-12 1-18 3z" fill="${hair}"/>`,                                   // buzz
  ];
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><circle cx="50" cy="50" r="50" fill="${tint}"/>`
    + `<clipPath id="c"><circle cx="50" cy="50" r="50"/></clipPath><g clip-path="url(#c)">`
    + (style === 2 ? hairs[2] : "")
    + `<path d="M18 104c2-20 15-30 32-30s30 10 32 30z" fill="${shirt}"/>`
    + `<rect x="44" y="60" width="12" height="16" rx="5" fill="${skin}"/>`
    + `<ellipse cx="50" cy="46" rx="17" ry="19" fill="${skin}"/>`
    + (style === 2 ? `<path d="M33 42c3-9 9-13 17-13s14 4 17 13c-6-3-11-4-17-4s-11 1-17 4z" fill="${hair}"/>` : hairs[style])
    + `<circle cx="43.5" cy="47" r="1.9" fill="#1F2937"/><circle cx="56.5" cy="47" r="1.9" fill="#1F2937"/>`
    + (glasses ? `<g fill="none" stroke="#1F2937" stroke-width="1.6"><circle cx="43.5" cy="47" r="5"/><circle cx="56.5" cy="47" r="5"/><path d="M48.5 47h3"/></g>` : "")
    + (beard ? `<path d="M36 52c2 10 8 14 14 14s12-4 14-14c-3 4-8 6-14 6s-11-2-14-6z" fill="${hair}"/>` : `<path d="M45 56q5 4 10 0" fill="none" stroke="#1F2937" stroke-width="1.6" stroke-linecap="round"/>`)
    + `</g></svg>`;
}

export const avatarUri = (seed: string, tint?: string) => `data:image/svg+xml;utf8,${encodeURIComponent(avatarSvg(seed, tint))}`;
