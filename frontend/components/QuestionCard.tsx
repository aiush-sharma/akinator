type QuestionCardProps = {
  number: number;
  text: string;
  id?: string | number;
};

export function QuestionCard({ number, text, id }: QuestionCardProps) {
  return (
    <section className="question-enter" key={id ?? number} aria-labelledby="current-question">
      <p className="caption-text muted" style={{ marginBottom: 8 }}>
        Question {number}
      </p>
      <h1 id="current-question" className="question-text" style={{ margin: 0, textWrap: "balance" as const }}>
        {text}
      </h1>
    </section>
  );
}
