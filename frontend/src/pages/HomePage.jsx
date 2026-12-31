import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Navbar } from "@/components/Navbar";
import { Mascot } from "@/components/Mascot";
import { Button } from "@/components/Button";
import { useToast } from "@/components/Toast";
import { createGame } from "@/lib/api/games";
import { getApiErrorMessage } from "@/lib/api/client";
import { createEmptySession, useGame } from "@/context/GameContext";

const STEPS = [
  {
    title: "Think",
    description: "Pick a character and keep it secret.",
  },
  {
    title: "Answer",
    description: "Reply to up to 20 questions.",
  },
  {
    title: "Reveal",
    description: "See the guess, or teach the game.",
  },
];

export default function HomePage() {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const { setSession } = useGame();
  const [starting, setStarting] = useState(false);
  const [startError, setStartError] = useState(null);

  async function handleStart() {
    setStarting(true);
    setStartError(null);
    try {
      const game = await createGame();
      const session = createEmptySession({
        sessionId: game.sessionId,
        question: game.question ?? null,
        guess: game.guess ?? null,
        questionCount: game.questionCount,
      });
      setSession(session);
      navigate(game.guess ? "/guess" : "/play");
    } catch (error) {
      const message = getApiErrorMessage(
        error,
        "Could not start a new game. Please try again.",
      );
      setStartError(message);
      showToast({ type: "error", message });
    } finally {
      setStarting(false);
    }
  }

  return (
    <div className="page-shell">
      <Navbar />
      <main
        className="content-wrap"
        style={{ paddingTop: 24, paddingBottom: 48, flex: 1 }}
      >
        <section
          style={{ textAlign: "center", paddingTop: 16, paddingBottom: 8 }}
        >
          <Mascot mood="idle" />
          <h1
            className="display-title"
            style={{ margin: "20px 0 0", textWrap: "balance" }}
          >
            Think of a character. I’ll read your mind.
          </h1>
          <p
            className="body-text muted"
            style={{ margin: "16px auto 0", maxWidth: 420, textWrap: "pretty" }}
          >
            Answer a few simple questions and watch  guess.
          </p>

          <div
            style={{ marginTop: 32, display: "flex", justifyContent: "center" }}
          >
            <Button variant="primary" onClick={handleStart} loading={starting}>
              Start game
            </Button>
          </div>

          {startError && (
            <div
              className="error-banner"
              role="alert"
              style={{
                marginTop: 20,
                textAlign: "left",
                display: "flex",
                gap: 12,
                alignItems: "flex-start",
                justifyContent: "space-between",
                flexWrap: "wrap",
              }}
            >
              <p style={{ margin: 0, flex: 1, minWidth: 180 }}>{startError}</p>
              <Button
                variant="outline"
                size="sm"
                onClick={handleStart}
                disabled={starting}
              >
                Retry
              </Button>
            </div>
          )}
        </section>

        <section aria-label="How it works" style={{ marginTop: 40 }}>
          <div className="surface-card" style={{ padding: 24 }}>
            <ol className="step-list">
              {STEPS.map((step) => (
                <li key={step.title}>
                  <h2 className="step-title">{step.title}</h2>
                  <p className="body-text muted step-body">
                    {step.description}
                  </p>
                </li>
              ))}
            </ol>
          </div>
        </section>
      </main>
    </div>
  );
}
