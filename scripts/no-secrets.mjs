// Fails if a tracked file looks like it holds a real API key. Part of `npm run check`.
import { execSync } from "node:child_process";
import { readFileSync } from "node:fs";
const PATTERNS = [
  /sk-ant-[A-Za-z0-9_-]{20,}/, /\bre_[A-Za-z0-9]{20,}/, /xox[abpr]-[A-Za-z0-9-]{10,}/, /hooks\.slack\.com\/services\/T[A-Z0-9]+\/B/,
  /\b(ntn|secret)_[A-Za-z0-9]{30,}/, /\bgh[pousr]_[A-Za-z0-9]{30,}/, /github_pat_[A-Za-z0-9_]{30,}/, /eyJhbGciOi[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{20,}/,
  /calendar\.google\.com\/calendar\/ical\/[^\s"']+\/private-/, /^[A-Z_]*(KEY|TOKEN|SECRET)=[^\s#]{8,}/m,
];
const files = execSync("git ls-files", { encoding: "utf8" }).split("\n").filter((f) => f && !/package-lock\.json$|\.(png|jpg|ico|woff2?)$/.test(f));
const bad = [];
for (const f of files) { let t = ""; try { t = readFileSync(f, "utf8"); } catch { continue; } for (const re of PATTERNS) if (re.test(t)) bad.push(`${f}: ${re}`); }
if (bad.length) { console.error("Possible secrets in tracked files:\n" + bad.join("\n")); process.exit(1); }
console.log(`no-secrets: ${files.length} tracked files clean`);
