"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Navbar } from "@/components/Navbar";
import { Mascot } from "@/components/Mascot";
import { ProgressBar } from "@/components/ProgressBar";
import { QuestionCard } from "@/components/QuestionCard";
import { AnswerGroup, type AnswerValue } from "@/components/AnswerGroup";
import { Button } from "@/components/Button";
import { useToast } from "@/components/Toast";
import { createEmptySession, useGame, type StoredAnswer } from "@/context/GameContext";
import { createGame, submitAnswer, undoAnswer } from "@/lib/api/games";
import { getApiErrorMessage } from "@/lib/api/client";

type PendingAction =
  | { type: "answer"; questionId: string; value: AnswerValue; text: string }
  | { type: "undo" }
  | { type: "start" };

export default function PlayPage() {
  const router = useRouter();
  const { showToast } = useToast();
  const { session, hydrated, setSession, updateSession, clearSession } = useGame();
  const [busy, setBusy] = useState(false);
  const [loadingSession, setLoadingSession] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pendingAction, setPendingAction] = useState<PendingAction | null>(null);
  const startedRef = useRef(false);

  const startFreshGame = useCallback(async () => {
    setLoadingSession(true);
    setError(null);
    setPendingAction(null);
    try {
      const game = await createGame();
      const next = createEmptySession({
        sessionId: game.sessionId,
        question: game.question ?? null,
        guess: game.guess ?? null,
        questionCount: game.questionCount,
      });
      setSession(next);
      if (game.guess) {
        router.replace("/guess");
      }
    } catch (err) {
      const message = getApiErrorMessage(err, "Could not start the game. Please try again.");
      setError(message);
      clearSession();
    } finally {
      setLoadingSession(false);
    }
  }, [clearSession, router, setSession]);

  useEffect(() => {
    if (!hydrated) return;
    if (session?.sessionId) return;
    if (startedRef.current) return;
    startedRef.current = true;
    void startFreshGame();
  }, [hydrated, session?.sessionId, startFreshGame]);

  useEffect(() => {
    if (!hydrated) return;
    if (session?.status === "guess" && session.currentGuess) {
      router.replace("/guess");
    }
  }, [hydrated, session, router]);

  async function handleAnswer(value: AnswerValue) {
    if (!session?.sessionId || !session.currentQuestion || busy) return;
    const question = session.currentQuestion;
    const action: PendingAction = { type: "answer", questionId: question.id, value, text: question.text };
    setPendingAction(action);
    setBusy(true);
    setError(null);

    try {
      const response = await submitAnswer({
        sessionId: session.sessionId,
        questionId: question.id,
        value,
      });

      const answerRecord: StoredAnswer = {
        questionId: question.id,
        value,
        text: question.text,
      };

      if (response.guess) {
        const next = {
          ...session,
          currentQuestion: null,
          currentGuess: response.guess,
          answers: [...session.answers, answerRecord],
          questionCount: response.questionCount ?? session.questionCount + 1,
          status: "guess" as const,
        };
        setSession(next);
        router.push("/guess");
        return;
      }

      if (response.question) {
        updateSession((prev) => ({
          ...prev,
          currentQuestion: response.question ?? null,
          currentGuess: null,
          answers: [...prev.answers, answerRecord],
          questionCount: response.questionCount ?? prev.questionCount + 1,
          status: "playing",
        }));
        return;
      }

      throw new Error("The game service did not return a next question or a guess.");
    } catch (err) {
      const message = getApiErrorMessage(err, "Could not save your answer. Please try again.");
      setError(message);
      showToast({ type: "error", message });
    } finally {
      setBusy(false);
    }
  }

  async function handleUndo() {
    if (!session?.sessionId || session.answers.length === 0 || busy) return;
    setPendingAction({ type: "undo" });
    setBusy(true);
    setError(null);
    try {
      const response = await undoAnswer(session.sessionId);
      const previous = session.answers[session.answers.length - 1];
      updateSession((prev) => {
        const remaining = prev.answers.slice(0, -1);
        const restoredQuestion =
          response.question ??
          (previous ? { id: previous.questionId, text: previous.text } : prev.currentQuestion);
        return {
          ...prev,
          currentQuestion: restoredQuestion,
          currentGuess: null,
          answers: remaining,
          questionCount: response.questionCount ?? Math.max(remaining.length + 1, 1),
          status: "playing",
        };
      });
    } catch (err) {
      const message = getApiErrorMessage(err, "Could not undo the last answer. Please try again.");
      setError(message);
      showToast({ type: "error", message });
    } finally {
      setBusy(false);
    }
  }

  async function handleRestart() {
    if (busy) return;
    setBusy(true);
    try {
      await startFreshGame();
    } finally {
      setBusy(false);
    }
  }

  async function handleRetry() {
    if (!pendingAction) {
      await startFreshGame();
      return;
    }
    if (pendingAction.type === "answer") {
      await handleAnswer(pendingAction.value);
      return;
    }
    if (pendingAction.type === "undo") {
      await handleUndo();
      return;
    }
    await startFreshGame();
  }

  const questionNumber = session ? Math.max(session.answers.length + 1, session.questionCount || 1) : 1;
  const canUndo = Boolean(session && session.answers.length > 0 && !busy && !loadingSession);

  return (
    <div className="page-shell">
      <Navbar />
      <main className="content-wrap" style={{ paddingTop: 16, paddingBottom: 48, flex: 1 }}>
        <div style={{ marginBottom: 24 }}>
          <ProgressBar current={questionNumber} max={session?.maxQuestions ?? 20} />
        </div>

        <div style={{ display: "flex", justifyContent: "center", marginBottom: 8 }}>
          <Mascot mood={busy ? "thinking" : "idle"} size={140} />
        </div>

        <div className="surface-card" style={{ padding: 24, marginTop: 16 }}>
          {loadingSession || !hydrated ? (
            <div style={{ padding: "24px 0", display: "flex", alignItems: "center", justifyContent: "center", gap: 12 }} role="status" aria-live="polite">
              <span className="spinner" aria-hidden="true" />
              <span className="body-text muted">Starting your game…</span>
            </div>
          ) : session?.currentQuestion ? (
            <div style={{ display: "grid", gap: 24 }}>
              <QuestionCard
                id={session.currentQuestion.id || questionNumber}
                number={questionNumber}
                text={session.currentQuestion.text}
              />
              <AnswerGroup onAnswer={(value) => void handleAnswer(value)} disabled={busy} />
            </div>
          ) : (
            <div style={{ display: "grid", gap: 16 }}>
              <p className="body-text" style={{ margin: 0 }}>
                No active question right now.
              </p>
              <div>
                <Button variant="primary" onClick={() => void startFreshGame()} loading={loadingSession}>
                  Start a new game
                </Button>
              </div>
            </div>
          )}
        </div>

        {error && (
          <div
            className="error-banner"
            role="alert"
            style={{ marginTop: 16, display: "flex", gap: 12, alignItems: "flex-start", justifyContent: "space-between", flexWrap: "wrap" }}
          >
            <p style={{ margin: 0, flex: 1, minWidth: 180 }}>{error}</p>
            <Button variant="outline" size="sm" onClick={() => void handleRetry()} disabled={busy || loadingSession}>
              Retry
            </Button>
          </div>
        )}

        <div style={{ marginTop: 20, display: "flex", gap: 12, justifyContent: "space-between", flexWrap: "wrap" }}>
          <Button variant="outline" onClick={() => void handleUndo()} disabled={!canUndo}>
            Undo
          </Button>
          <Button variant="secondary" onClick={() => void handleRestart()} disabled={busy || loadingSession}>
            Restart
          </Button>
        </div>
      </main>
    </div>
  );
}
