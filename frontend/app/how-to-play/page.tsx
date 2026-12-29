import Link from "next/link";
import { Navbar } from "@/components/Navbar";
import { Mascot } from "@/components/Mascot";

const STEPS = [
  {
    title: "1. Think",
    body: "Pick a real or fictional character and keep it in your mind. MindSpark will try to figure out who it is.",
  },
  {
    title: "2. Answer",
    body: "You’ll get up to 20 questions. Answer with Yes, Probably, Don’t know, Probably not, or No. Use keys 1–5 for faster play, and press Undo if you change your mind.",
  },
  {
    title: "3. Reveal",
    body: "MindSpark makes a guess. If it’s right, celebrate. If not, you can keep playing once — and if it still can’t guess, teach it your character.",
  },
] as const;

export default function HowToPlayPage() {
  return (
    <div className="page-shell">
      <Navbar />
      <main className="content-wrap" style={{ paddingTop: 24, paddingBottom: 48, flex: 1 }}>
        <section style={{ textAlign: "center", paddingTop: 8 }}>
          <Mascot mood="idle" size={140} />
          <h1 className="h1-title" style={{ margin: "20px 0 0" }}>
            How to play
          </h1>
          <p className="body-text muted" style={{ margin: "12px auto 0", maxWidth: 420 }}>
            Pick a character, answer up to 20 questions, then confirm the guess or teach MindSpark.
          </p>
        </section>

        <div style={{ display: "grid", gap: 16, marginTop: 32 }}>
          {STEPS.map((step) => (
            <section key={step.title} className="surface-card" style={{ padding: 24 }}>
              <h2 className="question-text" style={{ margin: 0, fontSize: "1.25rem", lineHeight: "1.75rem" }}>
                {step.title}
              </h2>
              <p className="body-text muted" style={{ margin: "8px 0 0" }}>
                {step.body}
              </p>
            </section>
          ))}
        </div>

        <div style={{ marginTop: 32, display: "flex", justifyContent: "center" }}>
          <Link href="/" className="btn btn-primary">
            Start game
          </Link>
        </div>
      </main>
    </div>
  );
}
