"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Navbar } from "@/components/Navbar";
import { Mascot } from "@/components/Mascot";
import { LearnForm, type LearnFormValues } from "@/components/LearnForm";
import { useToast } from "@/components/Toast";
import { useGame } from "@/context/GameContext";
import { submitLearn } from "@/lib/api/games";
import { getApiErrorMessage } from "@/lib/api/client";

export default function LearnPage() {
  const router = useRouter();
  const { showToast } = useToast();
  const { session } = useGame();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(values: LearnFormValues) {
    setSubmitting(true);
    setError(null);
    try {
      const history = (session?.answers ?? []).map((entry) => ({
        questionId: entry.questionId,
        value: entry.value,
      }));
      const payload = {
        name: values.name,
        question: values.question || undefined,
        answer: values.answer,
        history,
      };

      if (session?.sessionId) {
        await submitLearn(session.sessionId, payload);
      } else {
        // No active game session: keep the local flow graceful rather than blocking the player.
        showToast({
          type: "error",
          message: "No active game session — your entry could not be sent to the server.",
        });
        return;
      }

      showToast({ type: "success", message: "Submitted for review — thank you!" });
      router.push("/");
    } catch (err) {
      const message = getApiErrorMessage(err, "Could not submit your character. Please try again.");
      setError(message);
      showToast({ type: "error", message });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="page-shell">
      <Navbar />
      <main className="content-wrap" style={{ paddingTop: 24, paddingBottom: 48, flex: 1 }}>
        <div style={{ display: "flex", justifyContent: "center", marginBottom: 12 }}>
          <Mascot mood="confused" size={140} />
        </div>

        <section className="surface-card" style={{ padding: 24 }}>
          <h1 className="h1-title" style={{ margin: "0 0 8px", textWrap: "balance" as const }}>
            You beat me! Teach me.
          </h1>
          <p className="body-text muted" style={{ margin: "0 0 24px" }}>
            Your entry is reviewed before it joins the game.
          </p>

          {!session?.sessionId && (
            <div className="error-banner" role="status" style={{ marginBottom: 20 }}>
              <p style={{ margin: 0 }}>
                No active game session found. Start a game to send your entry to MindSpark, or choose Skip to return home.
              </p>
            </div>
          )}

          {error && (
            <div className="error-banner" role="alert" style={{ marginBottom: 20 }}>
              <p style={{ margin: 0 }}>{error}</p>
            </div>
          )}

          <LearnForm
            onSubmit={handleSubmit}
            onSkip={() => router.push("/")}
            submitting={submitting}
          />
        </section>
      </main>
    </div>
  );
}
