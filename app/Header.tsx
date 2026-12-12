export function Header({ step }: { step: number }) {
  const steps = ["Survey", "Issue 1", "Pulse check", "What changed"];
  return (
    <header><div className="w nav">
      <div className="av" aria-hidden="true">FB</div>
      <div><h1>Founder brief</h1><div className="sub">Searches the web · learns from every rating</div></div>
      <nav className="steps" aria-label="Progress">{steps.map((s, i) => <span key={s} className={i < step ? "done" : i === step ? "on" : ""} aria-current={i === step ? "step" : undefined}>{s}</span>)}</nav>
    </div></header>
  );
}
