import { calendar } from "./calendar";
import { email } from "./email";
import { github } from "./github";
import { website } from "./website";
import { notion } from "./notion";
import { slack } from "./slack";
import type { Channel, Source } from "./types";

export const CHANNELS: Record<string, Channel> = { slack, notion, email };
export const SOURCES: Record<string, Source> = { calendar, github, website };

export function status() {
  const row = (x: Channel | Source, kind: string) => ({ id: x.id, label: x.label, kind, live: x.configured(), needs: x.needs });
  return [...Object.values(CHANNELS).map((c) => row(c, "channel")), ...Object.values(SOURCES).map((s) => row(s, "source"))];
}
