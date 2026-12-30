export function QuestionCard({ text, id }) {
  return (
    <section className="question-enter" key={id} aria-labelledby="current-question">
      <h1 id="current-question" className="question-text" style={{ margin: 0, textWrap: "balance" }}>
        {text}
      </h1>
    </section>
  );
}
