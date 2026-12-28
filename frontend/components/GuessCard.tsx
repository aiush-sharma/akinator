"use client";

import { useState } from "react";
import { Button } from "./Button";

type GuessCardProps = {
  name: string;
  image?: string;
  onConfirm: () => void;
  onReject: () => void;
  loading?: boolean;
};

export function GuessCard({
  name,
  image,
  onConfirm,
  onReject,
  loading = false,
}: GuessCardProps) {
  const [imageFailed, setImageFailed] = useState(false);
  const showImage = Boolean(image) && !imageFailed;

  return (
    <section className="surface-card" style={{ padding: 24 }}>
      <p className="caption-text muted" style={{ margin: "0 0 8px" }}>
        My best guess
      </p>
      <h1 className="h1-title" style={{ margin: "0 0 24px", textWrap: "balance" as const }}>
        I think it is…
      </h1>

      <div
        style={{
          width: "100%",
          maxWidth: 320,
          margin: "0 auto 24px",
          aspectRatio: "4 / 5",
          borderRadius: 16,
          border: "1px solid var(--border)",
          background:
            "linear-gradient(180deg, color-mix(in srgb, var(--primary) 10%, var(--surface-2)), var(--surface-2))",
          overflow: "hidden",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: showImage ? 0 : 24,
        }}
      >
        {showImage ? (
          // eslint-disable-next-line @next/next/no-img-element -- external character image URLs are user-provided/backend-defined.
          <img
            src={image}
            alt={name}
            style={{ width: "100%", height: "100%", objectFit: "cover" }}
            onError={() => setImageFailed(true)}
          />
        ) : (
          <div style={{ textAlign: "center", color: "var(--muted)" }}>
            <svg
              viewBox="0 0 96 96"
              width="72"
              height="72"
              aria-hidden="true"
              style={{ margin: "0 auto 12px" }}
              fill="none"
            >
              <circle cx="48" cy="38" r="16" stroke="currentColor" strokeWidth="2.2" />
              <path d="M20 82c4-14 16-22 28-22s24 8 28 22" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
            </svg>
            <p className="caption-text" style={{ margin: 0 }}>
              Character image
            </p>
          </div>
        )}
      </div>

      <p
        className="question-text"
        style={{ margin: "0 0 24px", textAlign: "center", textWrap: "balance" as const }}
        aria-label={`Character name: ${name}`}
      >
        {name}
      </p>

      <div style={{ display: "grid", gap: 12 }}>
        <Button variant="primary" fullWidth onClick={onConfirm} loading={loading} disabled={loading}>
          Yes, correct
        </Button>
        <Button variant="outline" fullWidth onClick={onReject} disabled={loading}>
          No, keep trying
        </Button>
      </div>
    </section>
  );
}
