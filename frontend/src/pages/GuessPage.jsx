import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Navbar } from "@/components/Navbar";
import { Mascot } from "@/components/Mascot";
import { GuessCard } from "@/components/GuessCard";
import { Button } from "@/components/Button";
import { useToast } from "@/components/Toast";
import { useGame } from "@/context/GameContext";
import { submitResult } from "@/lib/api/games";
import { getApiErrorMessage } from "@/lib/api/client";

export default function GuessPage() {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const { session, hydrated, updateSession, recordResult, clearSession } = useGame();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  const guess = session?.currentGuess ?? null;
  const guessName = guess?.name ?? "Your character";

  useEffect(() => {
    if (!hydrated) return;
    if (!session?.sessionId) {
      navigate("/play", { replace: true });
    }
  }, [hydrated, session?.sessionId, navigate]);

  async function handleConfirm() {
    if (!session?.sessionId || busy) return;
    setBusy(true);
    setError(null);
    try {
      await submitResult(session.sessionId, {
        correct: true,
        characterId: guess?.id,
      });
      recordResult({
        characterName: guessName,
        questionsCount: session.answers.length || session.questionCount,
      });
      navigate("/result");
    } catch (err) {
      const message = getApiErrorMessage(err, "Could not confirm the result. Please try again.");
      setError(message);
      showToast({ type: "error", message });
    } finally {
      setBusy(false);
    }
  }

  async function handleReject() {
    if (!session?.sessionId || busy) return;
    setBusy(true);
    setError(null);
    const nextRejectionCount = session.rejectionCount + 1;
    try {
      const response = await submitResult(session.sessionId, {
        correct: false,
        characterId: guess?.id,
      });

      const rejectedIds = guess?.id
        ? Array.from(new Set([...session.rejectedCharacterIds, guess.id]))
        : session.rejectedCharacterIds;

      if (nextRejectionCount >= 2 || response.done) {
        updateSession((prev) => ({
          ...prev,
          rejectionCount: nextRejectionCount,
          rejectedCharacterIds: rejectedIds,
          currentGuess: null,
          status: "playing",
        }));
        navigate("/learn");
        return;
      }

      const lastAnswer = session.answers[session.answers.length - 1];
      const fallbackQuestion = lastAnswer
        ? { id: lastAnswer.questionId, text: lastAnswer.text }
        : null;

      updateSession((prev) => ({
        ...prev,
        rejectionCount: nextRejectionCount,
        rejectedCharacterIds: rejectedIds,
        currentQuestion:
          response.question ?? prev.currentQuestion ?? fallbackQuestion,
        currentGuess: null,
        status: "playing",
      }));
      navigate("/play");
    } catch (err) {
      const message = getApiErrorMessage(err, "Could not record your answer. Please try again.");
      setError(message);
      showToast({ type: "error", message });
    } finally {
      setBusy(false);
    }
  }

  async function handleRetry() {
    if (error) {
      setError(null);
      return;
    }
    clearSession();
    navigate("/play", { replace: true });
  }

  return (
    <div className="page-shell">
      <Navbar />
      <main className="content-wrap" style={{ paddingTop: 24, paddingBottom: 48, flex: 1 }}>
        <div style={{ display: "flex", justifyContent: "center", marginBottom: 16 }}>
          <Mascot mood="thinking" size={130} />
        </div>

        {!hydrated || !session?.sessionId ? (
          <p className="body-text muted" role="status" style={{ textAlign: "center" }}>
            Loading your guess…
          </p>
        ) : guess ? (
          <GuessCard
            name={guess.name}
            image={guess.imageUrl}
            imageSource={guess.imageSource}
            onConfirm={() => void handleConfirm()}
            onReject={() => void handleReject()}
            loading={busy}
          />
        ) : (
          <section className="surface-card" style={{ padding: 24 }}>
            <h1 className="h1-title" style={{ margin: "0 0 12px" }}>
              No guess yet
            </h1>
            <p className="body-text muted" style={{ margin: "0 0 20px" }}>
              Answer a few questions first and MindSpark will take a guess.
            </p>
            <Button variant="primary" onClick={() => navigate("/play")}>
              Back to game
            </Button>
          </section>
        )}

        {error && (
          <div
            className="error-banner"
            role="alert"
            style={{ marginTop: 16, display: "flex", gap: 12, alignItems: "flex-start", justifyContent: "space-between", flexWrap: "wrap" }}
          >
            <p style={{ margin: 0, flex: 1, minWidth: 180 }}>{error}</p>
            <Button variant="outline" size="sm" onClick={() => void handleRetry()} disabled={busy}>
              Retry
            </Button>
          </div>
        )}
      </main>
    </div>
  );
}
