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

// Demo company for stage: a fictional software company with a public GitHub
// org and website (TheAgentCompany, the simulated company behind the CMU agent
// benchmark of the same name). `"demo": true` on the context route uses these inputs.
export const DEMO_INPUT = {
  github: "TheAgentCompany",
  company: "TheAgentCompany",
  site: "https://theagentcompany.github.io",
} as const;
