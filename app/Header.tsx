import { Wordmark } from "./Logo";
export function Header({ step }: { step: number }) {
  // The founder onboarding, in order (docs/ONBOARDING.md): research the name, confirm the profile,
  // plug in tools, answer the top 3, the team gets the yeses, then the next issue learns from the answers.
  const steps = ["You", "Profile", "Tools", "Top 3", "Your team", "Next issue"];
  return (
    <header><div className="w nav">
      <a className="brand" href="/" aria-label="Relay home"><Wordmark height={18} /></a>
      {step >= 0 && <nav className="steps" aria-label="Progress">{steps.map((s, i) => <span key={s} className={i < step ? "done" : i === step ? "on" : ""} aria-current={i === step ? "step" : undefined}>{s}</span>)}</nav>}
    </div></header>
  );
}
