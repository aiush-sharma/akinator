import { Link } from "react-router-dom";
import { Navbar } from "@/components/Navbar";
import { Mascot } from "@/components/Mascot";

const STEPS = [
  {
    title: "Think",
    body: "Pick a real or fictional character and keep it in your mind. KanxoBhai will try to figure out who it is.",
  },
  {
    title: "Answer",
    body: "You’ll get up to 20 questions. Answer with Yes, Probably, Don’t know, Probably not, or No. Use keys 1–5 for faster play, and press Undo if you change your mind.",
  },
  {
    title: "Reveal",
    body: "Kanxobhai makes a guess. If it’s right, confirm it. If not, you can keep playing once — and if it still can’t guess, teach it your character.",
  },
];

export default function HowToPlayPage() {
  return (
    <div className="page-shell">
      <Navbar />
      <main
        className="content-wrap"
        style={{ paddingTop: 24, paddingBottom: 48, flex: 1 }}
      >
        <section style={{ textAlign: "center", paddingTop: 8 }}>
          <Mascot mood="idle" size={140} />
          <h1 className="h1-title" style={{ margin: "20px 0 0" }}>
            How to play
          </h1>
          <p
            className="body-text muted"
            style={{ margin: "12px auto 0", maxWidth: 420 }}
          >
            Pick a character, answer up to 20 questions, then confirm the guess
            or teach KanxoBhai.
          </p>
        </section>

        <section
          className="surface-card"
          style={{ padding: 24, marginTop: 32 }}
          aria-label="Steps"
        >
          <ol className="step-list">
            {STEPS.map((step) => (
              <li key={step.title}>
                <h2 className="step-title">{step.title}</h2>
                <p className="body-text muted step-body">{step.body}</p>
              </li>
            ))}
          </ol>
        </section>

        <div
          style={{ marginTop: 32, display: "flex", justifyContent: "center" }}
        >
          <Link to="/" className="btn btn-primary">
            Start game
          </Link>
        </div>
      </main>
    </div>
  );
}
