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

export default function ResultPage() {
  const router = useRouter();
  const { showToast } = useToast();
  const { session, setSession } = useGame();
  const [starting, setStarting] = useState(false);

  const characterName = session?.lastCharacterName ?? "your character";
  const questionsCount = session?.lastQuestionsCount ?? session?.answers.length ?? 0;

  async function handlePlayAgain() {
    setStarting(true);
    try {
      const game = await createGame();
      const next = createEmptySession({
        sessionId: game.sessionId,
        question: game.question ?? null,
        guess: game.guess ?? null,
        questionCount: game.questionCount,
      });
      setSession(next);
      router.push(game.guess ? "/guess" : "/play");
    } catch (err) {
      const message = getApiErrorMessage(err, "Could not start a new game. Please try again.");
      showToast({ type: "error", message });
    } finally {
      setStarting(false);
    }
  }

  async function handleShare() {
    const text = questionsCount > 0
      ? `MindSpark guessed ${characterName} in ${questionsCount} questions!`
      : `MindSpark guessed ${characterName}!`;
    try {
      if (typeof navigator !== "undefined" && navigator.share) {
        await navigator.share({ title: "MindSpark", text });
        return;
      }
      if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
        showToast({ type: "success", message: "Result copied to clipboard!" });
        return;
      }
      showToast({ type: "error", message: "Sharing is not available in this browser." });
    } catch (err) {
      if (err instanceof Error && err.name === "AbortError") return;
      showToast({ type: "error", message: "Could not share your result. Please try again." });
    }
  }

  return (
    <div className="page-shell">
      <Navbar />
      <main className="content-wrap" style={{ paddingTop: 32, paddingBottom: 48, flex: 1 }}>
        <section className="surface-card" style={{ padding: 32, textAlign: "center" }}>
          <Mascot mood="happy" />
          <h1 className="display-title" style={{ margin: "24px 0 0" }}>
            I got it!
          </h1>
          <p className="body-text muted" style={{ margin: "16px 0 32", textWrap: "pretty" as const }}>
            {questionsCount > 0
              ? `Guessed ${characterName} in ${questionsCount} questions.`
              : `Guessed ${characterName}!`}
          </p>
          <div style={{ display: "flex", gap: 12, justifyContent: "center", flexWrap: "wrap" }}>
            <Button variant="primary" onClick={() => void handlePlayAgain()} loading={starting}>
              Play again
            </Button>
            <Button variant="outline" onClick={() => void handleShare()}>
              Share result
            </Button>
          </div>
        </section>
      </main>
    </div>
  );
}
