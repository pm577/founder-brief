export function Header({ step }: { step: number }) {
  const steps = ["1 Survey", "2 Issue 1", "3 Pulse check", "4 What changed"];
  return (
    <header><div className="w">
      <h1>Founder brief</h1>
      <p>Take the survey, read your issue, rate it, then see the next issue with every change to your profile and to what Exa searches for, and the reason for each.</p>
      <div className="steps">{steps.map((s, i) => <span key={s} className={i < step ? "done" : i === step ? "on" : ""}>{s}</span>)}</div>
    </div></header>
  );
}
