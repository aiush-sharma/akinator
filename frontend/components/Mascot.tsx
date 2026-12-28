export type MascotMood = "idle" | "thinking" | "happy" | "confused";

type MascotProps = {
  mood?: MascotMood;
  className?: string;
  size?: number;
};

function moodLabel(mood: MascotMood): string {
  switch (mood) {
    case "thinking":
      return "MindSpark mascot thinking";
    case "happy":
      return "MindSpark mascot happy";
    case "confused":
      return "MindSpark mascot confused";
    case "idle":
    default:
      return "MindSpark mascot";
  }
}

function Face({ mood }: { mood: MascotMood }) {
  const eyeY = mood === "happy" ? 88 : 90;
  const eyeRx = mood === "confused" ? 4.5 : 5;
  const eyeRy = mood === "confused" ? 5.5 : 5;
  return (
    <g>
      {/* eyebrows */}
      {mood === "thinking" ? (
        <>
          <path d="M72 74 Q82 68 92 74" fill="none" stroke="var(--text)" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M108 74 Q118 70 128 76" fill="none" stroke="var(--text)" strokeWidth="2.4" strokeLinecap="round" />
        </>
      ) : mood === "confused" ? (
        <>
          <path d="M72 76 Q82 70 92 73" fill="none" stroke="var(--text)" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M108 73 Q118 67 128 72" fill="none" stroke="var(--text)" strokeWidth="2.4" strokeLinecap="round" />
        </>
      ) : mood === "happy" ? (
        <>
          <path d="M72 76 Q82 71 92 75" fill="none" stroke="var(--text)" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M108 75 Q118 71 128 76" fill="none" stroke="var(--text)" strokeWidth="2.2" strokeLinecap="round" />
        </>
      ) : (
        <>
          <path d="M72 75 Q82 70 92 75" fill="none" stroke="var(--text)" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M108 75 Q118 70 128 75" fill="none" stroke="var(--text)" strokeWidth="2.2" strokeLinecap="round" />
        </>
      )}

      {/* eyes */}
      {mood === "happy" ? (
        <>
          <path d="M76 92 Q82 86 88 92" fill="none" stroke="var(--text)" strokeWidth="2.8" strokeLinecap="round" />
          <path d="M112 92 Q118 86 124 92" fill="none" stroke="var(--text)" strokeWidth="2.8" strokeLinecap="round" />
        </>
      ) : (
        <g className="mascot-blink">
          <ellipse cx="82" cy={eyeY} rx={eyeRx} ry={eyeRy} fill="var(--text)" />
          <ellipse cx="118" cy={eyeY} rx={eyeRx} ry={eyeRy} fill="var(--text)" />
          <circle cx="84.5" cy={eyeY - 2} r="1.8" fill="var(--surface)" />
          <circle cx="120.5" cy={eyeY - 2} r="1.8" fill="var(--surface)" />
        </g>
      )}

      {/* mouth */}
      {mood === "happy" ? (
        <path d="M88 108 Q100 120 112 108" fill="none" stroke="var(--text)" strokeWidth="2.8" strokeLinecap="round" />
      ) : mood === "thinking" ? (
        <path d="M92 112 Q100 108 108 112" fill="none" stroke="var(--text)" strokeWidth="2.6" strokeLinecap="round" />
      ) : mood === "confused" ? (
        <path d="M92 114 Q98 110 104 114 Q108 118 112 114" fill="none" stroke="var(--text)" strokeWidth="2.4" strokeLinecap="round" />
      ) : (
        <path d="M90 110 Q100 117 110 110" fill="none" stroke="var(--text)" strokeWidth="2.6" strokeLinecap="round" />
      )}
    </g>
  );
}

export function Mascot({ mood = "idle", className = "", size }: MascotProps) {
  const isThinking = mood === "thinking";
  return (
    <div
      className={`mascot-wrap ${className}`.trim()}
      style={size ? { width: size, height: size } : undefined}
      aria-hidden="false"
    >
      <svg
        viewBox="0 0 200 200"
        width="100%"
        height="100%"
        role="img"
        aria-label={moodLabel(mood)}
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <radialGradient id="spark-glow" cx="35%" cy="30%" r="75%">
            <stop offset="0%" stopColor="var(--accent)" stopOpacity="0.95" />
            <stop offset="55%" stopColor="var(--primary)" stopOpacity="0.95" />
            <stop offset="100%" stopColor="var(--primary)" stopOpacity="0.75" />
          </radialGradient>
          <radialGradient id="spark-inner" cx="35%" cy="30%" r="70%">
            <stop offset="0%" stopColor="var(--surface)" stopOpacity="0.35" />
            <stop offset="100%" stopColor="var(--surface)" stopOpacity="0" />
          </radialGradient>
          <filter id="soft-glow" x="-20%" y="-20%" width="140%" height="150%">
            <feGaussianBlur stdDeviation="4" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* outer glow */}
        <g className="mascot-spark">
          <ellipse cx="100" cy="108" rx="58" ry="62" fill="var(--primary)" opacity="0.18" />
        </g>

        {/* spark accents */}
        <g className="mascot-spark" filter="url(#soft-glow)">
          <path d="M100 18 L106 36 L124 40 L108 52 L112 70 L100 58 L88 70 L92 52 L76 40 L94 36 Z" fill="var(--accent)" opacity="0.95" />
          <circle cx="42" cy="72" r="4" fill="var(--accent)" opacity="0.9" />
          <circle cx="160" cy="78" r="3" fill="var(--accent)" opacity="0.85" />
          <path d="M158 122 L162 130 L170 132 L162 136 L160 144 L156 136 L148 132 L156 130 Z" fill="var(--accent)" opacity="0.75" />
        </g>

        {/* body */}
        <g className={isThinking ? "mascot-thinking" : "mascot-float"}>
          <path
            d="M100 42 C136 42 164 70 164 104 C164 138 140 162 110 168 C106 178 96 184 84 182 C90 176 92 170 92 164 C62 158 36 136 36 104 C36 70 64 42 100 42 Z"
            fill="url(#spark-glow)"
            stroke="color-mix(in srgb, var(--accent) 45%, var(--primary))"
            strokeWidth="2"
          />
          <path
            d="M100 50 C131 50 154 74 154 103 C154 132 133 152 108 157 C92 160 70 154 56 138 C46 126 44 110 48 96 C56 68 76 50 100 50 Z"
            fill="url(#spark-inner)"
          />
          {/* cheeks */}
          <ellipse cx="68" cy="108" rx="8" ry="5" fill="var(--accent)" opacity="0.28" />
          <ellipse cx="132" cy="108" rx="8" ry="5" fill="var(--accent)" opacity="0.28" />
          <Face mood={mood} />
          {/* little spark on chest */}
          <path d="M100 126 L103 133 L111 135 L104 139 L102 147 L98 139 L91 135 L98 133 Z" fill="var(--accent)" opacity="0.9" />
        </g>
      </svg>
    </div>
  );
}
