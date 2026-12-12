// Layer 3: a delegated suggestion becomes a small MVP the teammate can react to.
// "Here's how Anthropic does onboarding" sent to the Head of People turns into
// a one-page clickable prototype plus a one-screen spec (what the source does,
// the smallest version for this team, first week, success metric).
//
// Claude writes the prototype; a fixed template stands in when Claude is not
// configured or declines, so the demo never dead-ends. Delivery reuses the
// delegation rule: dry run to data/outbox/ unless DELEGATE_SEND=1 with Resend.
// State lives on the founder record (f.mvps), next to f.team and f.routes.
import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { Resend } from "resend";
import { z } from "zod";
import { toOutbox } from "./integrations/outbox";
import type { Route, TeamFounder, Teammate } from "./team";

export type Spec = { name: string; problem: string; reference: string; steps: string[]; firstWeek: string; metric: string; risks: string[] };
export type Mvp = {
  id: string; routeId: string; to: string; at: string; spec: Spec; html: string;
  source: "claude" | "template"; trigger: "founder" | "teammate_yes";
  delivery: string; answer?: "build" | "pass";
};
export type MvpFounder = TeamFounder & { mvps?: Mvp[] };

const MODEL = "claude-opus-5-5";
let client: Anthropic | null = null;
const anthropic = () => (client ??= new Anthropic());
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

const Out = z.object({
  spec: z.object({
    name: z.string(), problem: z.string(), reference: z.string(),
    steps: z.array(z.string()), firstWeek: z.string(), metric: z.string(), risks: z.array(z.string()),
  }),
  html: z.string(),
});

function prompt(f: TeamFounder, m: Teammate, r: Route, source: string) {
  const p = f.profile;
  return `A ${p.stage} founder building ${p.sector} read the piece below and sent it to ${m.name}, their ${m.role} (focus: ${m.focus.join(", ") || m.role}).
Turn it into the smallest thing ${m.name.split(" ")[0]} could try with this team next week: an MVP, not a strategy.

${r.task ? `The founder handed over this task: ${r.task}\nThe MVP should move that task forward.\n` : ""}Piece: ${r.title}
URL: ${r.url}
Founder's takeaway: ${r.take}
Excerpt:
"""${source.slice(0, 6000)}"""

Return:
- spec.name: a short working name for the MVP (max 6 words).
- spec.problem: one sentence, the problem at a ${p.stage} ${p.sector} company this addresses.
- spec.reference: 1-2 sentences on what the source company or author actually does, using only what the excerpt says. If the excerpt does not say, say what the piece covers and that the details are unconfirmed.
- spec.steps: 3-5 concrete steps to build the MVP, each under 20 words, sized for one person and under a week.
- spec.firstWeek: what exists at the end of week one.
- spec.metric: one measurable success signal with a number and a time window.
- spec.risks: 1-3 short ways this could fail or not fit a small team.
- html: a complete, self-contained one-page HTML prototype of the MVP (a working mock of the artifact itself: e.g. an onboarding checklist, a pricing page, a board-update template, an outbound sequence, a dashboard), not a page describing it. Inline CSS only, system fonts, accent colour #ff6200, background #f3f6f8, 6px radius. Small inline JS for interactivity (checkboxes, tabs, toggles) is fine. No external scripts, fonts, images or network requests. Use realistic placeholder content for a ${p.sector} company; no real people's names or contact details. Under 250 lines. Put a small footer: "Prototype drafted from: ${r.title.replace(/"/g, "'").slice(0, 80)}".`;
}

async function draft(f: TeamFounder, m: Teammate, r: Route, source: string) {
  const res = await anthropic().beta.messages.parse({
    model: MODEL,
    max_tokens: 16000,
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    output_config: { effort: "low", format: betaZodOutputFormat(Out) },
    messages: [{ role: "user", content: prompt(f, m, r, source) }],
  });
  if (res.stop_reason === "refusal" || !res.parsed_output) return null;
  return res.parsed_output;
}

// Deterministic fallback: a checklist prototype built from the item itself.
function template(f: TeamFounder, m: Teammate, r: Route): { spec: Spec; html: string } {
  const first = m.name.split(" ")[0];
  const spec: Spec = {
    name: `${r.topicLabel} pilot`,
    problem: `A ${f.profile.stage} ${f.profile.sector} team has no tested way to apply “${r.title.slice(0, 70)}”.`,
    reference: r.take || `See the source: ${r.title}.`,
    steps: [`Read the source and list the 3 practices that fit our size`, `Pick one and write it as a checklist for one real case this week`, `Run it once, note what broke`, `Share a 5-line readout with the founder`],
    firstWeek: `One practice from the piece tried on one real case, with a short readout.`,
    metric: `${first} says it saved time or improved the outcome on at least 1 of 1 case within 7 days.`,
    risks: [`The source describes a larger company's process`, `One trial is too small to judge`],
  };
  const items = spec.steps.map((s, i) => `<label><input type="checkbox" onchange="u()"> <span>${i + 1}. ${esc(s)}</span></label>`).join("");
  const html = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${esc(spec.name)}</title>
<style>body{font-family:system-ui,sans-serif;background:#f3f6f8;margin:0;padding:24px;color:#111}.c{background:#fff;border-radius:6px;padding:20px;max-width:560px;margin:auto}
h1{font-size:20px;margin:0 0 4px}.m{color:#666;font-size:13px}label{display:block;padding:10px;border:1px solid #e3e8ee;border-radius:6px;margin:8px 0;cursor:pointer}
.bar{height:8px;background:#e3e8ee;border-radius:6px;overflow:hidden}.bar i{display:block;height:100%;width:0;background:#ff6200;transition:width .2s}footer{font-size:11px;color:#888;margin-top:16px}</style></head>
<body><div class="c"><h1>${esc(spec.name)}</h1><p class="m">For ${esc(m.name)}, ${esc(m.role)} · goal: ${esc(spec.metric)}</p>
<div class="bar"><i id="b"></i></div>${items}<p class="m" id="t">0 of ${spec.steps.length} done</p>
<footer>Prototype drafted from: ${esc(r.title.slice(0, 80))}</footer></div>
<script>function u(){var c=document.querySelectorAll('input'),n=0;c.forEach(function(x){if(x.checked)n++});document.getElementById('b').style.width=(100*n/c.length)+'%';document.getElementById('t').textContent=n+' of '+c.length+' done'}</script></body></html>`;
  return { spec, html };
}

async function deliver(f: TeamFounder, m: Teammate, x: Mvp, r: Route) {
  const base = process.env.APP_URL ?? "http://localhost:3000";
  const from = f.name || "Your founder";
  const view = `${base}/api/mvp?founder=${f.id}&mvp=${x.id}`;
  const ans = (v: string) => `${base}/api/mvp/answer?founder=${f.id}&mvp=${x.id}&v=${v}`;
  const s = x.spec;
  const subject = `An MVP to try: ${s.name}`;
  const html = `<div style="font-family:system-ui,sans-serif;max-width:600px">
<p>${esc(from)} sent you “<a href="${esc(r.url)}">${esc(r.title)}</a>”. Here is a small version you could try this week.</p>
<h2 style="font-size:18px">${esc(s.name)}</h2>
<p><b>Problem.</b> ${esc(s.problem)}</p><p><b>What the source does.</b> ${esc(s.reference)}</p>
<p><b>Steps</b></p><ol>${s.steps.map((t) => `<li>${esc(t)}</li>`).join("")}</ol>
<p><b>End of week one.</b> ${esc(s.firstWeek)}<br><b>Success.</b> ${esc(s.metric)}</p>
<p><a href="${view}" style="background:#ff6200;color:#fff;padding:10px 14px;border-radius:6px;text-decoration:none">Open the prototype</a></p>
<p>Worth building? <a href="${ans("build")}">Yes, I'll try it</a> · <a href="${ans("pass")}">Not now</a></p></div>`;
  const live = process.env.DELEGATE_SEND === "1" && process.env.RESEND_API_KEY && process.env.RESEND_FROM && m.email && !m.email.endsWith("@example.com");
  if (!live) {
    const file = await toOutbox("mvp", f.id, { to: m.email, subject, html, prototype: x.html });
    return `Dry run: not sent${file ? `, saved to ${file}` : ""}`;
  }
  const { error } = await new Resend(process.env.RESEND_API_KEY).emails.send({ from: process.env.RESEND_FROM!, to: m.email!, subject, html });
  return error ? `Send failed: ${error.message}` : `Emailed ${m.email}`;
}

// One MVP per delegated route. Returns the existing one if already built.
export async function buildMvp(f: MvpFounder, routeId: string, trigger: Mvp["trigger"]): Promise<Mvp> {
  const r = f.routes?.find((x) => x.id === routeId);
  if (!r) throw new Error("No such delegation");
  const done = f.mvps?.find((x) => x.routeId === routeId);
  if (done) return done;
  const m = f.team?.find((x) => x.id === r.to);
  if (!m) throw new Error("That teammate is no longer on the team");
  const source = f.issues.find((i) => i.no === r.issue)?.items[r.idx]?.text ?? r.take;
  let out: { spec: Spec; html: string } | null = null, from: Mvp["source"] = "claude";
  try { out = await draft(f, m, r, source); } catch (e) { console.error("mvp draft failed", e); }
  if (!out || !/<html|<body|<div/i.test(out.html)) { out = template(f, m, r); from = "template"; }
  const x: Mvp = { id: `m${r.id}`, routeId, to: m.id, at: new Date().toISOString(), spec: out.spec, html: out.html, source: from, trigger, delivery: "" };
  x.delivery = await deliver(f, m, x, r);
  f.mvps = [...(f.mvps ?? []), x];
  f.pendingContext = [...(f.pendingContext ?? []), { field: `MVP: ${r.topicLabel}`, before: "", after: x.spec.name, why: `${trigger === "teammate_yes" ? `${m.name} confirmed “${r.title.slice(0, 60)}” was theirs` : `You asked for an MVP of “${r.title.slice(0, 60)}”`}, so ${m.name.split(" ")[0]} got a prototype to try`, topic: r.topic, source: "rule" }];
  return x;
}

export function answerMvp(f: MvpFounder, id: string, v: "build" | "pass") {
  const x = f.mvps?.find((m) => m.id === id);
  if (!x || x.answer) return null;
  x.answer = v;
  return x;
}

// List view without the HTML bodies.
export const mvpList = (f: MvpFounder) => (f.mvps ?? []).map(({ html: _h, ...rest }) => rest);
