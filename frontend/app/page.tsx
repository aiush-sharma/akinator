"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Navbar } from "@/components/Navbar";
import { Mascot } from "@/components/Mascot";
import { Button } from "@/components/Button";
import { useToast } from "@/components/Toast";
import { createGame } from "@/lib/api/games";
import { getApiErrorMessage } from "@/lib/api/client";
import { createEmptySession, useGame } from "@/context/GameContext";

const STEPS = [
  {
    number: "1",
    title: "Think",
    description: "Pick a character and keep it secret.",
  },
  {
    number: "2",
    title: "Answer",
    description: "Reply to up to 20 questions.",
  },
  {
    number: "3",
    title: "Reveal",
    description: "See the guess, or teach the game.",
  },
] as const;

export default function HomePage() {
  const router = useRouter();
  const { showToast } = useToast();
  const { setSession } = useGame();
  const [starting, setStarting] = useState(false);
  const [startError, setStartError] = useState<string | null>(null);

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
      router.push(game.guess ? "/guess" : "/play");
    } catch (error) {
      const message = getApiErrorMessage(error, "Could not start a new game. Please try again.");
      setStartError(message);
      showToast({ type: "error", message });
    } finally {
      setStarting(false);
    }
  }

  return (
    <div className="page-shell">
      <Navbar />
      <main className="content-wrap" style={{ paddingTop: 24, paddingBottom: 48, flex: 1 }}>
        <section style={{ textAlign: "center", paddingTop: 16, paddingBottom: 8 }}>
          <Mascot mood="idle" />
          <p
            className="caption-text"
            style={{
              margin: "20px 0 0",
              color: "var(--accent)",
              letterSpacing: "0.08em",
              textTransform: "uppercase" as const,
              fontWeight: 500,
            }}
          >
            A character-guessing game
          </p>
          <h1 className="display-title" style={{ margin: "16px 0 0", textWrap: "balance" as const }}>
            Think of a character. I’ll read your mind.
          </h1>
          <p
            className="body-text muted"
            style={{ margin: "16px auto 0", maxWidth: 420, textWrap: "pretty" as const }}
          >
            Answer a few simple questions and watch MindSpark guess.
          </p>

          <div style={{ marginTop: 32, display: "flex", justifyContent: "center" }}>
            <Button variant="primary" onClick={handleStart} loading={starting}>
              Start game
            </Button>
          </div>

          {startError && (
            <div
              className="error-banner"
              role="alert"
              style={{ marginTop: 20, textAlign: "left", display: "flex", gap: 12, alignItems: "flex-start", justifyContent: "space-between", flexWrap: "wrap" }}
            >
              <p style={{ margin: 0, flex: 1, minWidth: 180 }}>{startError}</p>
              <Button variant="outline" size="sm" onClick={handleStart} disabled={starting}>
                Retry
              </Button>
            </div>
          )}
        </section>

        <section aria-label="How it works" style={{ marginTop: 40 }}>
          <div
            style={{
              display: "grid",
              gap: 16,
              gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))",
            }}
          >
            {STEPS.map((step) => (
              <div
                key={step.number}
                className="surface-card"
                style={{ padding: 20, boxShadow: "none" }}
              >
                <p
                  className="caption-text"
                  style={{
                    margin: 0,
                    color: "var(--accent)",
                    fontWeight: 500,
                  }}
                >
                  {step.number}. {step.title}
                </p>
                <p className="body-text muted" style={{ margin: "8px 0 0" }}>
                  {step.description}
                </p>
              </div>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
