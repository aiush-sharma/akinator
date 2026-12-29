type QuestionCardProps = {
  text: string;
  id?: string | number;
};

export function QuestionCard({ text, id }: QuestionCardProps) {
  return (
    <section className="question-enter" key={id} aria-labelledby="current-question">
      <h1 id="current-question" className="question-text" style={{ margin: 0, textWrap: "balance" as const }}>
        {text}
      </h1>
    </section>
  );
}
