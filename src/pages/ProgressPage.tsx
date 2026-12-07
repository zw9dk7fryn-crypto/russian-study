import { vocab } from "../lib/data";
import { useProgress } from "../lib/progress";
import { useTitle } from "../components/ui";

export function ProgressPage() {
  useTitle("Progress");
  const { progress, reset } = useProgress();
  const known = Object.values(progress.vocab).filter((grade) => grade === "known").length;
  const missed = Object.values(progress.vocab).filter((grade) => grade === "unknown").length;
  const got = Object.values(progress.sentences).filter((grade) => grade === "got").length;
  const sentenceMissed = Object.values(progress.sentences).filter((grade) => grade === "missed").length;

  function percent(correct: number, total: number): string {
    if (!total) return "—";
    return `${Math.round((correct / total) * 100)}%`;
  }

  return (
    <section>
      <h1>Progress</h1>
      <p className="lede">
        Stored in this browser under <code>nachalo-progress-v1</code>. Clearing site data, or the button below,
        erases it.
      </p>
      <div className="home-grid">
        <article className="home-card">
          <h2>Words</h2>
          <p className="count">
            {known} <span>known</span>
          </p>
          <p>
            {missed} marked missed · {vocab.length - known - missed} unmarked
          </p>
        </article>
        <article className="home-card">
          <h2>Sentences</h2>
          <p className="count">
            {got} <span>got</span>
          </p>
          <p>{sentenceMissed} missed</p>
        </article>
        <article className="home-card">
          <h2>Vocabulary tests</h2>
          <p className="count">
            {percent(progress.stats.vocabTests.correct, progress.stats.vocabTests.total)}
          </p>
          <p>
            {progress.stats.vocabTests.correct} / {progress.stats.vocabTests.total}
          </p>
        </article>
        <article className="home-card">
          <h2>Endings drill</h2>
          <p className="count">{percent(progress.stats.caseDrill.correct, progress.stats.caseDrill.total)}</p>
          <p>
            {progress.stats.caseDrill.correct} / {progress.stats.caseDrill.total}
          </p>
        </article>
        <article className="home-card">
          <h2>Verb drill</h2>
          <p className="count">{percent(progress.stats.verbDrill.correct, progress.stats.verbDrill.total)}</p>
          <p>
            {progress.stats.verbDrill.correct} / {progress.stats.verbDrill.total}
          </p>
        </article>
      </div>
      <button
        type="button"
        className="bad-btn"
        onClick={() => {
          if (window.confirm("Erase saved progress on this device?")) reset();
        }}
      >
        Reset progress
      </button>
    </section>
  );
}
