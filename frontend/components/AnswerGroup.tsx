"use client";

import { useEffect } from "react";

export type AnswerValue = 1 | 0.75 | 0.5 | 0.25 | 0;

type AnswerOption = {
  label: string;
  value: AnswerValue;
  key: string;
};

const OPTIONS: AnswerOption[] = [
  { label: "Yes", value: 1, key: "1" },
  { label: "Probably", value: 0.75, key: "2" },
  { label: "Don’t know", value: 0.5, key: "3" },
  { label: "Probably not", value: 0.25, key: "4" },
  { label: "No", value: 0, key: "5" },
];

type AnswerGroupProps = {
  onAnswer: (value: AnswerValue) => void;
  disabled?: boolean;
};

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName.toLowerCase();
  if (tag === "input" || tag === "textarea" || tag === "select") return true;
  if (target.isContentEditable) return true;
  return false;
}

export function AnswerGroup({ onAnswer, disabled = false }: AnswerGroupProps) {
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (disabled) return;
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if (isEditableTarget(event.target)) return;
      const option = OPTIONS.find((item) => item.key === event.key);
      if (!option) return;
      event.preventDefault();
      onAnswer(option.value);
    }

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [disabled, onAnswer]);

  return (
    <div role="group" aria-label="Answer choices" style={{ display: "grid", gap: 12 }}>
      {OPTIONS.map((option) => (
        <button
          key={option.key}
          type="button"
          className="answer-option"
          onClick={() => onAnswer(option.value)}
          disabled={disabled}
          aria-keyshortcuts={option.key}
        >
          <span>{option.label}</span>
          <span className="answer-key" aria-hidden="true">
            {option.key}
          </span>
        </button>
      ))}
      <p className="caption-text muted" style={{ margin: "4px 0 0", textAlign: "center" }}>
        Tip: press keys <span aria-label="1 to 5">1–5</span> to answer.
      </p>
    </div>
  );
}
