"use client";
// Optional "anything else?" note under the team. Type or speak (browser speech recognition
// where available). Front end only for now: kept in this browser, not sent anywhere.
import { useEffect, useRef, useState } from "react";

type Rec = { start(): void; stop(): void; continuous: boolean; interimResults: boolean; lang: string; onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> ; resultIndex: number }) => void) | null; onend: (() => void) | null };

export default function AboutBox() {
  const [text, setText] = useState(""), [on, setOn] = useState(false), [can, setCan] = useState(false);
  const rec = useRef<Rec | null>(null), base = useRef("");
  useEffect(() => {
    const w = window as unknown as { SpeechRecognition?: new () => Rec; webkitSpeechRecognition?: new () => Rec };
    setCan(!!(w.SpeechRecognition ?? w.webkitSpeechRecognition));
    try { setText(localStorage.getItem("ob:about") ?? ""); } catch { /* storage off */ }
  }, []);
  useEffect(() => { try { localStorage.setItem("ob:about", text); } catch { /* storage off */ } }, [text]);

  function toggle() {
    if (on) { rec.current?.stop(); return; }
    const w = window as unknown as { SpeechRecognition?: new () => Rec; webkitSpeechRecognition?: new () => Rec };
    const R = w.SpeechRecognition ?? w.webkitSpeechRecognition; if (!R) return;
    const r = new R(); r.continuous = true; r.interimResults = true; r.lang = navigator.language || "en-US";
    base.current = text ? text.replace(/\s*$/, " ") : "";
    r.onresult = (e) => { let s = ""; for (let i = 0; i < e.results.length; i++) s += e.results[i][0].transcript; setText(base.current + s.trim()); };
    r.onend = () => setOn(false);
    rec.current = r; r.start(); setOn(true);
  }

  return (
    <label className="ob-about">
      <span>Anything else I should know about you?</span>
      <div>
        <textarea rows={2} value={text} onChange={(e) => setText(e.target.value)} placeholder={on ? "Listening…" : "Optional. What you're working on, what you'd like less of."} />
        {can && <button type="button" className={on ? "ob-mic on" : "ob-mic"} onClick={toggle} aria-label={on ? "Stop recording" : "Speak instead"} aria-pressed={on}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5 11a7 7 0 0 0 14 0M12 18v3" /></svg>
        </button>}
      </div>
    </label>
  );
}
