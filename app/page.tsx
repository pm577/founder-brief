"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Header } from "./Header";
import { Wordmark } from "./Logo";
import { Hero } from "./Hero";
import { QUALIA, QUALIA_ORG } from "@/lib/demo-qualia";

export default function Home() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  async function quick() {
    setBusy(true); setErr("");
    const r = await fetch("/api/founders", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ name: QUALIA.name, stage: "seed", sector: QUALIA.company, focus: "", topics: ["industry", "ainews", "fundraising", "ai_repo"], style: "tactical", email: "", demo: true, script: "qualia", org: QUALIA_ORG }) });
    const j = await r.json().catch(() => ({}));
    if (r.ok) router.push(`/f/${j.id}/go`); else { setErr(j.error ?? "Something went wrong"); setBusy(false); }
  }

  return (<>
    <Header step={-1} />
    <main><div className="w" style={{ maxWidth: 760 }}>
      <section className="card" style={{ textAlign: "center", padding: "32px 24px" }}>
        <Wordmark height={40} className="hero-logo" />
        <Hero />
        <h2 style={{ fontSize: 24 }}>What your team needs to know this month</h2>
        <p className="mute" style={{ fontSize: 15, margin: "10px 0 18px" }}>You are Fabian, CEO of Qualia. This month's robotics news, competitor moves and tools, each tied to a message from your team and three reasons it matters. Press Yes and it goes to the teammate who will use it. Press No and next month gets sharper.</p>
        <button className="go" type="button" style={{ fontSize: 18, padding: "14px 28px" }} disabled={busy} onClick={() => router.push("/onboard?name=Fabian%20Kerj&company=Qualia")}>Start as Fabian at Qualia</button>
        <p style={{ marginTop: 12 }}><button className="ghost" type="button" disabled={busy} onClick={quick}>{busy ? "Opening Fabian's month…" : "Skip to Fabian's month"}</button></p>
        {err && <div className="status err">{err}</div>}
      </section>
    </div></main>
  </>);
}
