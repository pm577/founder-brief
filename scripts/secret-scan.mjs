// Fails if a tracked file contains something that looks like a real credential,
// or if a .env file other than .env.example is tracked. Runs first in `npm run check`.
import { execSync } from "node:child_process";
import { readFileSync } from "node:fs";

const files = execSync("git ls-files -z", { encoding: "utf8" }).split("\0").filter(Boolean);
const patterns = [
  ["Anthropic key", /sk-ant-[A-Za-z0-9_-]{20,}/],
  ["OpenAI-style key", /\bsk-[A-Za-z0-9]{32,}/],
  ["Resend key", /\bre_[A-Za-z0-9]{16,}_[A-Za-z0-9]{8,}/],
  ["GitHub token", /\b(ghp|gho|ghs|ghu|github_pat)_[A-Za-z0-9_]{20,}/],
  ["Slack token or webhook", /xox[abprs]-[A-Za-z0-9-]{10,}|hooks\.slack\.com\/services\/T[A-Z0-9]+\/B[A-Z0-9]+\/[A-Za-z0-9]{10,}/],
  ["Notion token", /\b(secret|ntn)_[A-Za-z0-9]{30,}/],
  ["JWT (e.g. Supabase service role)", /eyJ[A-Za-z0-9_-]{15,}\.eyJ[A-Za-z0-9_-]{15,}\.[A-Za-z0-9_-]{10,}/],
  ["Private key", /-----BEGIN [A-Z ]*PRIVATE KEY-----/],
  ["Google Calendar secret iCal", /calendar\.google\.com\/calendar\/ical\/[^\s"']+\/private-[a-f0-9]{16,}/],
  ["Key assigned in env style", /^\s*[A-Z_]*(API_KEY|TOKEN|SECRET|SERVICE_ROLE_KEY)\s*=\s*["']?[A-Za-z0-9_\-]{20,}/m],
];

const problems = [];
for (const f of files) {
  if (/(^|\/)\.env(\.|$)/.test(f) && !f.endsWith(".env.example")) problems.push(`${f}: .env file is tracked`);
  if (f === "scripts/secret-scan.mjs" || f.endsWith("package-lock.json")) continue;
  let text;
  try { text = readFileSync(f, "utf8"); } catch { continue; }
  if (text.includes("\0")) continue;
  for (const [name, re] of patterns) if (re.test(text)) problems.push(`${f}: ${name}`);
}
if (problems.length) {
  console.error("SECRET SCAN FAIL\n" + problems.map((p) => "  " + p).join("\n"));
  process.exit(1);
}
console.log(`secret scan ok (${files.length} tracked files)`);
