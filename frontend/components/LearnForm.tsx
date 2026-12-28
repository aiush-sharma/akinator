"use client";

import { useState, type FormEvent } from "react";
import { Button } from "./Button";

export type LearnFormValues = {
  name: string;
  question: string;
  answer: number;
};

type LearnFormProps = {
  onSubmit: (values: LearnFormValues) => Promise<void> | void;
  onSkip: () => void;
  submitting?: boolean;
};

type FieldErrors = {
  name?: string;
  question?: string;
  answer?: string;
};

export function LearnForm({ onSubmit, onSkip, submitting = false }: LearnFormProps) {
  const [name, setName] = useState("");
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState<"yes" | "no" | "">("");
  const [errors, setErrors] = useState<FieldErrors>({});

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextErrors: FieldErrors = {};
    const trimmedName = name.trim();
    const trimmedQuestion = question.trim();

    if (trimmedName.length < 2) {
      nextErrors.name = "Please enter a character name (at least 2 characters).";
    }
    if (trimmedQuestion.length > 0 && trimmedQuestion.length < 8) {
      nextErrors.question = "If you add a question, make it a full question (at least 8 characters).";
    }
    if (answer !== "yes" && answer !== "no") {
      nextErrors.answer = "Please choose yes or no for your character.";
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    await onSubmit({
      name: trimmedName,
      question: trimmedQuestion,
      answer: answer === "yes" ? 1 : 0,
    });
  }

  return (
    <form onSubmit={handleSubmit} noValidate style={{ display: "grid", gap: 20 }}>
      <div>
        <label className="field-label" htmlFor="character-name">
          Who was your character?
        </label>
        <input
          id="character-name"
          name="name"
          className="input-field"
          type="text"
          value={name}
          onChange={(e) => {
            setName(e.target.value);
            if (errors.name) setErrors((prev) => ({ ...prev, name: undefined }));
          }}
          placeholder="e.g. Ada Lovelace"
          autoComplete="off"
          required
          minLength={2}
          maxLength={80}
          aria-invalid={Boolean(errors.name)}
          aria-describedby={errors.name ? "character-name-error" : undefined}
          disabled={submitting}
        />
        {errors.name && (
          <p className="field-error" id="character-name-error" role="alert">
            {errors.name}
          </p>
        )}
      </div>

      <div>
        <label className="field-label" htmlFor="distinguishing-question">
          A question that sets them apart <span className="muted">(optional)</span>
        </label>
        <input
          id="distinguishing-question"
          name="question"
          className="input-field"
          type="text"
          value={question}
          onChange={(e) => {
            setQuestion(e.target.value);
            if (errors.question) setErrors((prev) => ({ ...prev, question: undefined }));
          }}
          placeholder="e.g. Is your character a mathematician?"
          autoComplete="off"
          maxLength={160}
          aria-invalid={Boolean(errors.question)}
          aria-describedby={errors.question ? "question-error" : "question-hint"}
          disabled={submitting}
        />
        {errors.question ? (
          <p className="field-error" id="question-error" role="alert">
            {errors.question}
          </p>
        ) : (
          <p className="field-hint" id="question-hint">
            A yes/no question helps MindSpark learn faster.
          </p>
        )}
      </div>

      <fieldset style={{ border: 0, padding: 0, margin: 0, minWidth: 0 }}>
        <legend className="field-label" style={{ marginBottom: 12 }}>
          Answer for your character (yes or no)
        </legend>
        <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
          <label
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 10,
              minHeight: 48,
              padding: "10px 16px",
              borderRadius: 9999,
              border: "1px solid var(--border)",
              background:
                answer === "yes"
                  ? "color-mix(in srgb, var(--primary) 14%, var(--surface))"
                  : "var(--surface)",
              cursor: submitting ? "not-allowed" : "pointer",
            }}
          >
            <input
              type="radio"
              name="character-answer"
              value="yes"
              checked={answer === "yes"}
              onChange={() => {
                setAnswer("yes");
                if (errors.answer) setErrors((prev) => ({ ...prev, answer: undefined }));
              }}
              disabled={submitting}
              style={{ width: 18, height: 18, accentColor: "var(--primary)" }}
            />
            <span>Yes</span>
          </label>
          <label
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 10,
              minHeight: 48,
              padding: "10px 16px",
              borderRadius: 9999,
              border: "1px solid var(--border)",
              background:
                answer === "no"
                  ? "color-mix(in srgb, var(--primary) 14%, var(--surface))"
                  : "var(--surface)",
              cursor: submitting ? "not-allowed" : "pointer",
            }}
          >
            <input
              type="radio"
              name="character-answer"
              value="no"
              checked={answer === "no"}
              onChange={() => {
                setAnswer("no");
                if (errors.answer) setErrors((prev) => ({ ...prev, answer: undefined }));
              }}
              disabled={submitting}
              style={{ width: 18, height: 18, accentColor: "var(--primary)" }}
            />
            <span>No</span>
          </label>
        </div>
        {errors.answer && (
          <p className="field-error" id="answer-error" role="alert">
            {errors.answer}
          </p>
        )}
      </fieldset>

      <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginTop: 8 }}>
        <Button type="submit" variant="primary" loading={submitting}>
          Submit
        </Button>
        <Button type="button" variant="outline" onClick={onSkip} disabled={submitting}>
          Skip
        </Button>
      </div>
    </form>
  );
}
