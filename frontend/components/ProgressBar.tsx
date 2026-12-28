type ProgressBarProps = {
  current: number;
  max: number;
  label?: string;
};

export function ProgressBar({ current, max, label }: ProgressBarProps) {
  const safeMax = Math.max(max, 1);
  const safeCurrent = Math.min(Math.max(current, 0), safeMax);
  const percent = Math.round((safeCurrent / safeMax) * 100);
  const text = label ?? `Question ${safeCurrent} of ${safeMax}`;

  return (
    <div>
      <div
        style={{
          display: "flex",
          alignItems: "baseline",
          justifyContent: "space-between",
          gap: 16,
          marginBottom: 10,
        }}
      >
        <p className="caption-text muted" aria-hidden="true">
          {text}
        </p>
        <p className="caption-text muted" aria-hidden="true">
          {percent}%
        </p>
      </div>
      <div
        className="progress-track"
        role="progressbar"
        aria-label="Question progress"
        aria-valuenow={safeCurrent}
        aria-valuemin={0}
        aria-valuemax={safeMax}
        aria-valuetext={text}
      >
        <div className="progress-fill" style={{ width: `${percent}%` }} />
      </div>
    </div>
  );
}
