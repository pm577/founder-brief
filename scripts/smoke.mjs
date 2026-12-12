// End-to-end smoke test with stubbed Exa and Claude. Run after `next build`:
//   node scripts/smoke.mjs
// Starts a stub API on :4010 and the app on :3099 with a throwaway data dir,
// then walks survey -> issue 1 -> team + delegation -> integrations (dry run)
// -> pulse check -> issue 2 change list. Exits non-zero on the first failure.
import http from "node:http";
import { spawn } from "node:child_process";
import { mkdtempSync, cpSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { createHmac } from "node:crypto";

const APP = "http://localhost:3099";
let n = 0;
const stub = http.createServer((req, res) => {
  let b = ""; req.on("data", (c) => (b += c)); req.on("end", () => {
    const j = b ? JSON.parse(b) : {};
    res.setHeader("content-type", "application/json");
    if (req.url.startsWith("/search") || req.url.startsWith("/contents")) {
      n++;
      const num = j.numResults ?? (j.urls?.length || j.ids?.length || 2);
      return res.end(JSON.stringify({ requestId: "r", results: Array.from({ length: num }, (_, i) => ({
        id: `${n}-${i}`, title: `Article ${n}-${i} about ${["sales", "pricing", "hiring"][i % 3]}`, url: j.includeDomains?.includes("github.com") ? `https://github.com/acme${n}/tool${i}` : `https://site${i % 3}.com/p${n}-${i}`,
        publishedDate: "2026-12-01", highlights: ["First sentence. Second sentence."], text: "Bio text about sales and pricing." })) }));
    }
    if (req.url.startsWith("/v1/messages")) {
      const p = JSON.stringify(j.messages);
      const out = p.includes("librarian") ? { items: [0, 1, 2, 3].map((i) => ({ i, relevance: "Stub relevance.", suggestion: "Stub suggestion.", lens: "Stub lens." })) }
        : p.includes("weekly brief") ? { items: [{ i: 0, take: "Stub takeaway.", use: "Try it on one workflow.", value: "Saves a few hours a month (estimate).", score: 8 }] }
        : p.includes("what do you want more of") ? { boost: [], add: [{ label: "Enterprise deals", phrase: "how startups close first enterprise deals", weight: 0.7 }], drop: [] }
        : p.includes("worth switching") ? { replaces: "Claude API", dims: ["time", "ease", "context", "better", "lasting"].map((key) => ({ key, score: 4, note: "Stub note." })) }
        : p.includes("smallest thing") ? { spec: { name: "Stub onboarding pilot", problem: "p", reference: "r", steps: ["a", "b", "c"], firstWeek: "w", metric: "m", risks: ["x"] }, html: "<!doctype html><html><body><div>stub prototype</div></body></html>" }
        : {};
      return res.end(JSON.stringify({ id: "m", type: "message", role: "assistant", model: j.model, content: [{ type: "text", text: JSON.stringify(out) }], stop_reason: "end_turn", usage: { input_tokens: 1, output_tokens: 1 } }));
    }
    res.statusCode = 404; res.end("{}");
  });
}).listen(4010);

// Run the app from a temp copy of the build so data/ is throwaway.
const root = process.cwd(), work = mkdtempSync(path.join(tmpdir(), "fb-smoke-"));
const env = { ...process.env, PORT: "3099", EXA_API_KEY: "x", EXA_BASE_URL: "http://localhost:4010", ANTHROPIC_API_KEY: "x", ANTHROPIC_BASE_URL: "http://localhost:4010",
  SUPABASE_URL: "", SUPABASE_SERVICE_ROLE_KEY: "", RESEND_API_KEY: "", SLACK_WEBHOOK_URL: "", NOTION_TOKEN: "", GCAL_ICS_URL: "", DELEGATE_SEND: "", VERCEL: "", SLACK_BOT_TOKEN: "", SLACK_CHANNEL: "", SLACK_SIGNING_SECRET: "smoke-signing-value", SLACK_FOUNDER_ID: "", MCP_TOKEN: "", MCP_FOUNDER_ID: "" };
const app = spawn(process.execPath, [path.join(root, "node_modules/next/dist/bin/next"), "start", root], { cwd: work, env, stdio: ["ignore", "pipe", "pipe"] });
let log = ""; app.stdout.on("data", (d) => (log += d)); app.stderr.on("data", (d) => (log += d));

const fail = (m) => { console.error("SMOKE FAIL:", m, "\n--- app log ---\n" + log.slice(-3000)); app.kill(); stub.close(); process.exit(1); };
const ok = (m) => console.log("ok  ", m);
const call = async (method, url, body) => {
  const r = await fetch(APP + url, { method, redirect: "manual", headers: body ? { "content-type": "application/json" } : {}, body: body ? JSON.stringify(body) : undefined });
  const t = await r.text(); let j = null; try { j = JSON.parse(t); } catch {}
  return { status: r.status, j, t, loc: r.headers.get("location") };
};
const expect = (c, m) => (c ? ok(m) : fail(m));

try {
  for (let i = 0; ; i++) { try { await fetch(APP); break; } catch { if (i > 60) fail("app did not start"); await new Promise((r) => setTimeout(r, 500)); } }
  // The app resolves data/ against its cwd only if it reads process.cwd(); next start serves `root`, so point data there too and clean after.
  const c = await call("POST", "/api/founders", { stage: "seed", sector: "B2B SaaS for HR", topics: ["pricing", "gtm", "fundraising"], style: "tactical", focus: "first sales hire", email: "" });
  expect(c.status === 200 && c.j?.id, `survey creates founder (${c.status})`);
  const id = c.j.id;
  let f = (await call("GET", `/api/founders/${id}`)).j;
  expect(f.issues.length === 1 && f.issues[0].items.length === 6, `issue 1 has 6 items (${f.issues[0]?.items.length})`);
  expect(f.issues[0].plan.every((p) => p.startPublishedDate), "plan carries startPublishedDate");
  expect((await call("GET", `/f/${id}`)).status === 200, "issue page renders");
  {
    const a = await call("POST", "/api/founders", { stage: "seed", sector: "B2B SaaS for HR", topics: ["ainews", "gtm", "pricing"], style: "tactical", focus: "first sales hire", email: "" });
    const ap = a.status === 200 ? (await call("GET", `/api/founders/${a.j.id}`)).j.issues[0].plan : [];
    const lead = ap[0], other = ap.find((p) => p.id !== "ainews");
    const age = (d) => (Date.now() - Date.parse(d)) / 864e5;
    expect(lead?.id === "ainews" && lead.n >= 3 && /AI model/.test(lead.query), `"New in AI" leads the issue (${lead?.id} n=${lead?.n})`);
    expect(lead && age(lead.startPublishedDate) <= 31 && other && age(other.startPublishedDate) > 45, "AI news keeps a 30-day window while other topics use the profile window");
  }
  expect((await call("GET", `/f/${id}/swipe`)).status === 200, "swipe page renders");
  expect((await call("GET", `/f/${id}/go`)).status === 200, "yes/no page renders");
  expect((await call("GET", `/f/${id}/slack`)).status === 200, "slack drop page renders");
  expect((await call("GET", `/f/${id}/discord`)).status === 200, "discord drop page renders");
  expect((await call("GET", `/f/${id}/org`)).status === 200, "org chart page renders");
  {
    // Onboarding: company -> org chart (stub search finds no current roles, so it falls back to the demo company),
    // then a confirmed custom chart becomes the founder's routable team.
    expect((await call("GET", "/onboard")).status === 200, "onboarding page renders");
    const o = await call("POST", "/api/org", { name: "Ada Test", company: "Acme" });
    expect(o.status === 200 && o.j?.source === "demo" && o.j.people.length > 5, `thin research falls back to the demo org (${o.status} ${o.j?.source})`);
    const org = [
      { id: "you", name: "Ada Test", role: "Founder & CEO", dept: "ceo", manager: null, topics: [], focus: [] },
      { id: "bo-lead", name: "Bo Lead", role: "CTO", dept: "eng", manager: "you", topics: ["ai_eng"], focus: ["infra"], tools: ["GitHub"] },
      { id: "cy-dev", name: "Cy Dev", role: "ML engineer", dept: "eng", manager: "bo-lead", topics: ["ai_repo"], focus: ["evals"], url: "https://example.com/cy" },
    ];
    const oc = await call("POST", "/api/founders", { name: "Ada Test", stage: "seed", sector: "Acme: robots", focus: "", topics: ["industry", "ainews"], style: "tactical", email: "", demo: true, org });
    expect(oc.status === 200 && oc.j?.id, `confirmed org creates a founder (${oc.status})`);
    const ot = (await call("GET", `/api/founders/${oc.j.id}/team`)).j;
    expect(ot.org?.length === 3 && ot.team.map((m) => m.id).join(",") === "bo-lead,cy-dev", `the confirmed org is the team (${ot.team?.map((m) => m.id)})`);
    expect((await call("GET", `/f/${oc.j.id}/org`)).status === 200, "own org chart page renders");
    // The fictional Contoso Robotics stage demo: its scripted month and its own org.
    const { STAGE_ORG } = { STAGE_ORG: [{ id: "you", name: "Alex Morgan", role: "Co-Founder & CEO", dept: "ceo", manager: null, topics: [], focus: [] }, { id: "kai", name: "Kai Tanaka", role: "Founding Research Engineer", dept: "eng", manager: "you", topics: ["ai_repo"], focus: [] }] };
    const qc = await call("POST", "/api/founders", { name: "Alex Morgan", stage: "seed", sector: "Contoso Robotics", focus: "", topics: ["industry"], style: "tactical", email: "", demo: true, script: "stage", org: STAGE_ORG });
    const qf = (await call("GET", `/api/founders/${qc.j?.id}`)).j;
    expect(qc.status === 200 && qf.issues[0].items.some((a) => /LeRobot/.test(a.title)) && qf.issues[0].items.every((a) => a.to !== "founder"), `Contoso Robotics demo month: connect-the-dots cards, each sent to a teammate (${qc.status})`);
  }
  expect((await call("GET", "/org-delegation.html")).t.includes("TheAgentCompany"), "standalone org animation is served");
  {
    const q = await call("POST", "/api/founders", { stage: "seed", sector: "TheAgentCompany", topics: ["ainews", "ai_repo", "ai_mcp"], style: "tactical", focus: "", email: "", team: "sample" });
    const qf = (await call("GET", `/api/founders/${q.j.id}`)).j;
    const qi = qf.issues[0].items;
    expect(qi.length === 6 && ["ainews", "ai_repo", "ai_mcp"].every((t) => qi.filter((a) => a.topic === t).length === 2), `Start issue: 2 launches, 2 repos, 2 MCP servers (${qi.map((a) => a.topic).join(",")})`);
    expect(qi.filter((a) => a.topic === "ai_repo").every((a) => a.domain === "github.com"), "repo cards come from github.com");
    expect(qf.team?.length === 3 && qi[0].value && typeof qi[0].score === "number", "Start loads the team and each card has a value line and score");
    expect((await call("GET", `/f/${q.j.id}/go`)).status === 200, "manager top-3 page renders");
    const dm = await call("POST", "/api/founders", { stage: "seed", sector: "TheAgentCompany", topics: ["ainews", "ai_repo", "ai_mcp"], style: "tactical", focus: "", email: "", team: "sample", demo: true });
    const dt = (await call("GET", `/api/founders/${dm.j.id}/team`)).j;
    const di = (await call("GET", `/api/founders/${dm.j.id}`)).j.issues[0].items;
    expect(di.length === 7 && di.every((a) => a.why?.length === 3 && a.basis?.date) && di[0].topic === "industry", "demo month: news first, 6 cards, each with a dated basis and 3 why bullets");
    expect(dt.suggestions.map((x) => x?.to ?? "founder").join(",") === "founder,founder,founder,ali,noah,ali,mia", `founder cards first, then the team (${dt.suggestions.map((x) => x?.to).join(",")})`);
  }

  const v = await call("GET", `/api/f?founder=${id}&issue=1&item=1&v=up`);
  expect(v.status === 307 || v.status === 302, `email vote link redirects (${v.status})`);

  const t = await call("POST", `/api/founders/${id}/team`, { action: "sample" });
  expect(t.status === 200, `sample team loads (${t.status})`);
  const tv = (await call("GET", `/api/founders/${id}/team`)).j;
  expect(tv.team?.length > 0, `team has members (${tv.team?.length})`);
  const d = await call("POST", `/api/founders/${id}/delegate`, { issue: 1, picks: [{ idx: 0, to: tv.team[0].id }, { idx: 2, to: tv.team[0].id }] });
  expect(d.status === 200 && d.j?.routes?.length === 2, `delegation routes 2 items (${d.status} ${d.j?.routes?.length})`);

  // Layer 3: a delegated item becomes an MVP prototype + spec for the teammate (dry run to outbox).
  const mv = await call("POST", `/api/founders/${id}/mvp`, { route: "1-0" });
  expect(mv.status === 200 && mv.j?.mvps?.length === 1 && mv.j.mvps[0].source === "claude" && mv.j.mvps[0].delivery.startsWith("Dry run"), `founder builds an MVP from a delegation (${mv.status} ${mv.t.slice(0, 200)})`);
  const mid = mv.j.mvps[0].id;
  const page = await fetch(`${APP}/api/mvp?founder=${id}&mvp=${mid}`);
  expect(page.status === 200 && (await page.text()).includes("stub prototype") && page.headers.get("content-security-policy")?.startsWith("sandbox"), "prototype is served under a CSP sandbox");
  expect((await call("GET", `/f/${id}/mvp`)).status === 200, "MVP page renders");
  expect((await call("POST", `/api/founders/${id}/mvp`, { route: "nope" })).status === 400, "unknown delegation is rejected");
  expect((await call("GET", `/api/mvp/answer?founder=${id}&mvp=${mid}&v=build`)).t.includes("trying it"), "teammate answers the MVP email");
  expect((await call("GET", `/api/d?founder=${id}&route=1-2&v=yes`)).status === 200, "teammate confirms the second delegation");
  let auto = null;
  for (let i = 0; i < 40 && !auto; i++) { await new Promise((r) => setTimeout(r, 250)); auto = (await call("GET", `/api/founders/${id}/mvp`)).j.mvps.find((m) => m.routeId === "1-2"); }
  expect(auto?.trigger === "teammate_yes", "teammate's Yes builds an MVP automatically");

  const integ = (await call("GET", "/api/integrations"));
  expect(integ.status === 200, "integrations status");
  const del = await call("POST", `/api/integrations/deliver/${id}`, { channels: ["slack", "notion"], dry: true });
  expect(del.status === 200 && del.j?.results?.length === 2, `integrations dry-run delivery (${del.status})`);
  const ctx = await call("POST", `/api/integrations/context/${id}`, { sources: ["calendar"], sample: true });
  expect(ctx.status === 200, `calendar context preview (${ctx.status})`);

  // Task deck: sample week -> Exa resources per task -> rate one, delegate one.
  const ts = await call("POST", `/api/founders/${id}/tasks`, { action: "sync", sample: true });
  expect(ts.status === 200 && ts.j?.tasks?.length > 0 && ts.j?.cards?.length > 0, `task deck builds from sample week (${ts.status} ${ts.j?.tasks?.length} tasks, ${ts.j?.cards?.length} cards)`);
  expect(ts.j.cards.every((c) => c.task && c.taskId), "every task card names its task");
  const ta = await call("POST", `/api/founders/${id}/tasks`, { action: "add", title: "Prepare board meeting deck" });
  expect(ta.status === 200 && ta.j.tasks[0].source === "manual", `manual task added (${ta.status})`);
  const deck = ta.j, dcard = deck.cards[1];
  const tsub = await call("POST", `/api/founders/${id}/tasks`, { action: "submit", round: deck.round, acts: [{ key: deck.cards[0].key, kind: "vote", vote: "up" }, { key: dcard.key, kind: "delegate", to: tv.team[1].id }] });
  expect(tsub.status === 200 && tsub.j.result?.routes?.length === 1, `task deck submit delegates 1 task (${tsub.status} ${tsub.t.slice(0, 200)})`);
  expect(!tsub.j.tasks.some((x) => x.title === dcard.task), "delegated task leaves the founder's deck");
  expect((await call("POST", `/api/founders/${id}/tasks`, { action: "submit", round: deck.round, acts: [] })).status === 409, "stale deck is rejected");
  const sg = (await call("GET", `/api/founders/${id}/suggestions`)).j;
  expect(sg?.suggestions?.some((x) => x.task === dcard.task && x.to.id === tv.team[1].id), "suggestions API lists the delegated task");

  // Librarian: GitHub repo + Anthropic/OpenAI lens per task, use/won't use, rewind, hand-off.
  const lb = await call("POST", `/api/founders/${id}/library`, { action: "build", sample: true });
  expect(lb.status === 200 && lb.j?.items?.length === 4, `librarian builds 4 suggestions (${lb.status} ${lb.t.slice(0, 200)})`);
  expect(lb.j.items.every((x) => x.repoIsGithub && x.repo.url.startsWith("https://github.com/") && x.relevance === "Stub relevance."), "every suggestion points to a GitHub repo with a relevance note");
  expect(lb.j.items.every((x) => x.estimate?.use?.p === 0.5), "estimates start at 50/50 with no history");
  const inv = lb.j.items.find((x) => x.topic === "fundraising");
  expect(inv && inv.assignee?.to, `investor update is suggested for a teammate (${inv?.assignee?.to})`);
  const w0 = (await call("GET", `/api/founders/${id}`)).j.profile.topics.find((x) => x.id === "fundraising").weight;
  const used = await call("POST", `/api/founders/${id}/library`, { action: "decide", id: inv.id, pick: "use" });
  const usedIt = used.j.items.find((x) => x.id === inv.id);
  expect(used.status === 200 && usedIt.status === "used" && usedIt.changed?.before === w0 && usedIt.changed.after > w0, `"I'll use it" merges and raises the topic weight (${used.status})`);
  expect((await call("POST", `/api/founders/${id}/library`, { action: "decide", id: inv.id, pick: "skip" })).status === 400, "double decision is rejected");
  const rw = await call("POST", `/api/founders/${id}/library`, { action: "rewind", id: inv.id });
  expect(rw.j.items.find((x) => x.id === inv.id).status === "open" && (await call("GET", `/api/founders/${id}`)).j.profile.topics.find((x) => x.id === "fundraising").weight === w0, "rewind reopens and restores the weight");
  const other = lb.j.items.find((x) => x.id !== inv.id);
  await call("POST", `/api/founders/${id}/library`, { action: "decide", id: other.id, pick: "skip" });
  const sent = await call("POST", `/api/founders/${id}/library`, { action: "send", id: inv.id });
  expect(sent.status === 200 && sent.j.items.find((x) => x.id === inv.id).routeId, `suggestion is handed to the CFO (${sent.status} ${sent.t.slice(0, 200)})`);
  expect((await call("GET", `/f/${id}/library`)).status === 200, "librarian page renders");

  expect((await call("GET", `/api/founders/not-a-uuid/team`)).status === 404, "bad id is a 404, not a crash");

  const fb = await call("POST", `/api/founders/${id}/feedback`, { issue: 1, ratings: { 3: { vote: "down", reason: "source" }, 4: { vote: "down", reason: "knew" }, 5: { vote: "more" } }, free: "enterprise deal stories" });
  expect(fb.status === 200, `pulse check builds issue 2 (${fb.status} ${fb.t.slice(0, 200)})`);
  f = (await call("GET", `/api/founders/${id}`)).j;
  const is2 = f.issues[1], fields = is2.events.map((e) => e.field);
  expect(is2.items.length > 0, `issue 2 has items (${is2.items.length})`);
  expect(fields.some((x) => x.startsWith("Routing:")), "change list includes delegation routing");
  expect(is2.events.some((e) => e.why.includes("the task")), "change list includes task delegation");
  expect(fields.some((x) => x.startsWith("MVP:")), "change list includes MVPs sent");
  expect(fields.some((x) => x.startsWith("Librarian:")), "change list includes librarian use/won't-use answers");
  expect(fields.includes("Excluded sources") && fields.includes("Recency window"), "change list includes vote rules");
  expect(fields.includes("New topic"), "change list includes free-text topic");
  expect(is2.plan.some((p) => p.excludeDomains.length), "issue 2 plan sends excludeDomains");
  expect(!is2.items.some((a) => f.issues[0].items.some((b) => b.url === a.url)), "no repeated links");
  expect((await call("POST", `/api/founders/${id}/feedback`, { issue: 1, ratings: {}, free: "" })).status === 409, "stale pulse is rejected");
  // Fake workspace: one-click connect, fake API in real response shapes, tasks from every tool.
  expect((await call("GET", "/api/fake/slack")).j?.ok === true, "fake Slack API answers");
  const ics = await fetch(`${APP}/api/fake/calendar`);
  expect(ics.headers.get("content-type")?.startsWith("text/calendar") && (await ics.text()).includes("BEGIN:VEVENT"), "fake Calendar serves iCal");
  const ws = await call("POST", `/api/workspace/${id}`, { provider: "all", on: true });
  expect(ws.status === 200 && ws.j.providers.every((p) => p.connected && p.preview.length), `connect all: every tool has tasks (${ws.j?.providers?.map((p) => p.preview.length).join(",")})`);
  const sy = await call("POST", `/api/founders/${id}/tasks`, { action: "sync", sample: false });
  const srcs = new Set((sy.j?.tasks ?? []).map((t) => t.source));
  expect(sy.status === 200 && ["notion", "slack", "gmail", "calendar", "github", "linear", "drive"].every((x) => srcs.has(x)), `tasks pulled from all 7 tools (${[...srcs].join(",")})`);
  expect((await call("GET", `/f/${id}/connect`)).status === 200, "connect page renders");
  // Name-only onboarding: quick Exa lanes return, nothing is stored, consent is required.
  const rs = await call("POST", "/api/research", { name: "Sarah Johnson", company: "TheAgentCompany", consent: true });
  expect(rs.status === 200 && rs.j?.lanes?.length >= 6 && rs.j?.proposal?.topics, `research returns lanes and a proposal (${rs.status} ${rs.j?.lanes?.length})`);
  expect((await call("POST", "/api/research", { name: "Sarah Johnson" })).status === 400, "research without consent is refused");
  expect((await call("GET", "/research")).status === 200, "research page renders");

  // Launch cards on every surface: cards API, MCP server, Slack bot (dry run + signed clicks).
  {
    const lc = await call("POST", "/api/founders", { stage: "seed", sector: "B2B SaaS for HR", topics: ["ainews", "gtm", "ops"], style: "news", focus: "", email: "" });
    const cid = lc.j.id;
    const cs = (await call("GET", `/api/founders/${cid}/cards`)).j?.cards ?? [];
    expect(cs.length >= 3 && cs.every((c) => c.worthSwitching.dims.length === 5 && ["switch", "pilot", "wait"].includes(c.worthSwitching.verdict)), `cards carry a 5-question worth-switching report (${cs.length})`);
    expect(cs.every((c) => c.goesTo && !/exa/i.test(JSON.stringify(c.goesTo))), "every card names who it goes to, without naming the search provider");
    const rpc = (method, params, id = 1) => call("POST", "/api/mcp", { jsonrpc: "2.0", id, method, params });
    const init = await rpc("initialize", { protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name: "smoke", version: "0" } });
    expect(init.j?.result?.serverInfo?.name === "relay" && init.j.result.capabilities.tools, "MCP initialize");
    expect((await call("POST", "/api/mcp", { jsonrpc: "2.0", method: "notifications/initialized" })).status === 202, "MCP notification gets 202");
    const tl = (await rpc("tools/list")).j?.result?.tools?.map((t) => t.name) ?? [];
    expect(["get_brief", "answer_card", "delegate", "worth_switching", "get_team"].every((n) => tl.includes(n)), `MCP lists 5 tools (${tl})`);
    const tool = async (name, args) => (await rpc("tools/call", { name, arguments: { founder_id: cid, ...args } })).j?.result;
    const gb = await tool("get_brief", {});
    expect(!gb.isError && gb.structuredContent.cards.length === cs.length, "MCP get_brief returns the cards");
    const ws = await tool("worth_switching", { card_id: cs[0].id });
    expect(!ws.isError && ws.structuredContent.source === "claude" && ws.structuredContent.verdict === "switch", `MCP worth_switching uses Claude (${ws.structuredContent?.source})`);
    expect((await call("GET", `/api/founders/${cid}/cards`)).j.cards[0].worthSwitching.source === "claude", "Claude report is cached on the card");
    const yes = await tool("answer_card", { card_id: cs[0].id, answer: "yes" });
    expect(!yes.isError && yes.structuredContent.decision.to && yes.structuredContent.decision.delivery.startsWith("Dry run"), `MCP Yes delegates (dry run) (${JSON.stringify(yes.structuredContent).slice(0, 200)})`);
    expect((await tool("answer_card", { card_id: cs[0].id, answer: "no" })).structuredContent.already, "a card is answered once");
    expect((await tool("answer_card", { card_id: "9-9", answer: "no" })).isError, "unknown card is an error");
    expect((await rpc("tools/call", { name: "nope", arguments: {} })).j?.error?.code === -32602, "unknown tool is a JSON-RPC error");
    const dt = async (name, args = {}) => (await rpc("tools/call", { name, arguments: args })).j?.result;
    const t3 = await dt("get_top3");
    expect(!t3.isError && t3.structuredContent.cards.length === 3 && t3.structuredContent.cards[0].suggested_owner.name === "Kai Tanaka" && !/\bexa\b/i.test(JSON.stringify(t3)), "MCP demo get_top3: Alex's top 3, first goes to Kai, no search provider named");
    expect((await dt("list_team")).structuredContent.team.length === 12, "MCP demo list_team: 12 Contoso Robotics people");
    const dd = await dt("delegate", { card_id: "q1", to: "Kai, Noa" });
    expect(!dd.isError && dd.structuredContent.sent_to.length === 2, "MCP demo delegate to two people by first name");
    expect((await dt("delegate", { card_id: "q1", to: "Nobody" })).isError, "MCP demo delegate to an unknown person is an error");
    const sp = await call("POST", "/api/slack/post", { founder_id: cid });
    const blocks = sp.j?.preview?.blocks ?? [];
    expect(sp.status === 200 && sp.j.mode === "dry-run" && blocks.some((b) => b.type === "actions") && blocks.some((b) => JSON.stringify(b).includes("Sent to")), "Slack bot dry run: open cards have Yes/No, answered ones say where they went");
    expect(blocks.length <= 50 && !/exa/i.test(JSON.stringify(blocks)), "Slack message stays within 50 blocks and never names the search provider");
    const signed = async (url, body, secret = "smoke-signing-value") => {
      const ts = String(Math.floor(Date.now() / 1000));
      const sig = "v0=" + createHmac("sha256", secret).update(`v0:${ts}:${body}`).digest("hex");
      const r = await fetch(APP + url, { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded", "x-slack-request-timestamp": ts, "x-slack-signature": sig }, body });
      return { status: r.status, t: await r.text() };
    };
    const click = (action) => "payload=" + encodeURIComponent(JSON.stringify({ type: "block_actions", response_url: "https://example.com/not-slack", actions: [{ action_id: action, value: JSON.stringify({ f: cid, c: cs[1].id }) }] }));
    expect((await signed("/api/slack/interact", click("card_no"), "wrong")).status === 401, "unsigned Slack click is refused");
    expect((await signed("/api/slack/interact", click("card_no"))).status === 200, "signed Slack No click is accepted");
    let dec = null;
    for (let i = 0; i < 40 && !dec; i++) { await new Promise((r) => setTimeout(r, 250)); dec = (await call("GET", `/api/founders/${cid}/cards`)).j.cards.find((c) => c.id === cs[1].id).decision; }
    expect(dec?.answer === "no", "Slack No is recorded on the card");
    const sc = await signed("/api/slack/command", `command=%2Fbrief&text=${cid}`);
    expect(sc.status === 200 && JSON.parse(sc.t).response_type === "in_channel" && JSON.parse(sc.t).blocks.length > 3, "/brief slash command returns the cards");
  }
  console.log("\nSMOKE PASS");
} catch (e) { fail(e.stack || String(e)); }
app.kill(); stub.close(); rmSync(work, { recursive: true, force: true });
