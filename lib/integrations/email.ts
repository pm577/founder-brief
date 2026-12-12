import type { Channel } from "./types";
import { sendIssue } from "../email";

// Wraps the existing Resend sender so email sits behind the same interface.
export const email: Channel = {
  id: "email",
  label: "Email (Resend)",
  needs: ["RESEND_API_KEY", "RESEND_FROM"],
  configured: () => !!(process.env.RESEND_API_KEY && process.env.RESEND_FROM),
  async deliver(f, _is, { dry }) {
    if (!f.email) return { channel: "email", mode: "dry-run", ok: false, detail: "This founder has no email address." };
    if (dry || !this.configured()) return { channel: "email", mode: "dry-run", ok: true, detail: `Not sent. Would go to ${f.email}.` };
    try { await sendIssue(f); return { channel: "email", mode: "live", ok: true, detail: `Sent to ${f.email}` }; }
    catch (e) { return { channel: "email", mode: "live", ok: false, detail: (e as Error).message }; }
  },
};
