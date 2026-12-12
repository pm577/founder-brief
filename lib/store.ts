import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { promises as fs } from "fs";
import path from "path";
import type { Founder } from "./profile";

// Supabase when configured (deploys), else a JSON file (local dev only).
// Schema: supabase.sql. Founder state is one JSONB row; profile_events is
// an append-only copy of every change for analysis.
let sb: SupabaseClient | null = null;
const supa = () => {
  if (!process.env.SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) return null;
  return (sb ??= createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } }));
};
const FILE = path.join(process.cwd(), "data", "db.json");
async function readFile(): Promise<Record<string, Founder>> {
  try { return JSON.parse(await fs.readFile(FILE, "utf8")); } catch { return {}; }
}

export async function getFounder(id: string): Promise<Founder | null> {
  const s = supa();
  if (s) {
    const { data, error } = await s.from("founders").select("state").eq("id", id).maybeSingle();
    if (error) throw error;
    return (data?.state as Founder) ?? null;
  }
  return (await readFile())[id] ?? null;
}

export async function saveFounder(f: Founder) {
  const s = supa();
  if (s) {
    const { error } = await s.from("founders").upsert({ id: f.id, email: f.email, state: f, updated_at: new Date().toISOString() });
    if (error) throw error;
    // saveFounder also runs on vote clicks and context updates, so log each
    // issue's events once: skip if rows for this issue already exist.
    const last = f.issues.at(-1);
    const { count } = last?.events.length
      ? await s.from("profile_events").select("id", { count: "exact", head: true }).eq("founder_id", f.id).eq("issue_no", last.no)
      : { count: 1 };
    if (last?.events.length && !count) {
      const rows = last.events.map((e) => ({ founder_id: f.id, issue_no: last.no, field: e.field, before: e.before, after: e.after, why: e.why, topic: e.topic ?? null, source: e.source }));
      const { error: e2 } = await s.from("profile_events").insert(rows);
      if (e2) console.error("profile_events insert failed", e2);
    }
    return;
  }
  if (process.env.VERCEL) throw new Error("Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY: the file store doesn't work on Vercel.");
  const db = await readFile();
  db[f.id] = f;
  await fs.mkdir(path.dirname(FILE), { recursive: true });
  await fs.writeFile(FILE, JSON.stringify(db, null, 2));
}
