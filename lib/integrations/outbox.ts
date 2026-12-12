import { promises as fs } from "fs";
import path from "path";

// Dry-run deliveries are written here so the demo can show exactly what would
// have been sent, without sending anything. Best-effort: read-only disks skip it.
export async function toOutbox(channel: string, founderId: string, payload: unknown) {
  const dir = path.join(process.cwd(), "data", "outbox");
  const file = path.join(dir, `${new Date().toISOString().replace(/[:.]/g, "-")}-${channel}-${founderId.slice(0, 8)}.json`);
  try {
    await fs.mkdir(dir, { recursive: true });
    await fs.writeFile(file, JSON.stringify(payload, null, 2));
    return path.relative(process.cwd(), file);
  } catch { return null; }
}
