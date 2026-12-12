export function Header({ step }: { step: number }) {
  const steps = ["Survey", "Issue 1", "Pulse check", "What changed"];
  const today = new Date().toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  return (
    <header><div className="w">
      <div className="top"><span className="k">Built on Exa search</span><span suppressHydrationWarning>{today}</span></div>
      <h1>Founder <em>brief</em></h1>
      <p>A newsletter that learns from you. Rate each item, and the next issue shows every change to your profile and to what Exa searches for, with the reason for each.</p>
      <hr className="rule" />
      <nav className="steps" aria-label="Progress">{steps.map((s, i) => <span key={s} className={i < step ? "done" : i === step ? "on" : ""} aria-current={i === step ? "step" : undefined}>{String(i + 1).padStart(2, "0")} {s}</span>)}</nav>
    </div></header>
  );
}
