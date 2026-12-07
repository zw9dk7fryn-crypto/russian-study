import { useEffect, useState } from "react";
import { matchesAnswer, noteTone, shuffle } from "../lib/answers";
import type { DrillItem } from "../lib/drills";
import { useProgress, type StatKey } from "../lib/progress";
import { DataNote, RussianField, SpeakButton } from "./ui";

export function DrillSession({
  title,
  lede,
  items,
  statKey,
}: {
  title: string;
  lede: string;
  items: DrillItem[];
  statKey: StatKey;
}) {
  const { addStat } = useProgress();
  const [length, setLength] = useState(10);
  const [deck, setDeck] = useState<DrillItem[]>([]);
  const [index, setIndex] = useState(0);
  const [value, setValue] = useState("");
  const [result, setResult] = useState<"correct" | "wrong" | null>(null);
  const [missed, setMissed] = useState<DrillItem[]>([]);
  const [started, setStarted] = useState(false);
  const [score, setScore] = useState({ correct: 0, total: 0 });

  useEffect(() => {
    setStarted(false);
  }, [items]);

  function begin(source: DrillItem[]) {
    const size = length === 0 ? source.length : Math.min(length, source.length);
    setDeck(shuffle(source).slice(0, size));
    setIndex(0);
    setValue("");
    setResult(null);
    setMissed([]);
    setScore({ correct: 0, total: 0 });
    setStarted(true);
  }

  function check() {
    const item = deck[index];
    if (!item || result) return;
    const ok = item.answers.some((answer) => matchesAnswer(value, answer, true));
    setResult(ok ? "correct" : "wrong");
    setScore((prev) => ({ correct: prev.correct + (ok ? 1 : 0), total: prev.total + 1 }));
    addStat(statKey, ok);
    if (!ok) setMissed((prev) => [...prev, item]);
  }

  function next() {
    setIndex((prev) => prev + 1);
    setValue("");
    setResult(null);
  }

  if (items.length === 0) {
    return (
      <section>
        <h1>{title}</h1>
        <p className="empty">Nothing in the selected chapters to drill.</p>
      </section>
    );
  }

  if (!started) {
    return (
      <section className="setup">
        <h1>{title}</h1>
        <p className="lede">{lede}</p>
        <p className="hint">{items.length} items in the selected chapters.</p>
        <label>
          How many
          <select value={length} onChange={(event) => setLength(Number(event.target.value))}>
            <option value={10}>10</option>
            <option value={20}>20</option>
            <option value={0}>All ({items.length})</option>
          </select>
        </label>
        <button type="button" className="primary" onClick={() => begin(items)}>
          Start
        </button>
      </section>
    );
  }

  const item = deck[index];
  if (!item) {
    return (
      <section className="setup">
        <h1>Session done</h1>
        <p className="score">
          {score.correct} / {score.total}
        </p>
        <div className="row-actions">
          <button type="button" className="primary" onClick={() => begin(items)}>
            New set
          </button>
          {missed.length > 0 && (
            <button type="button" onClick={() => begin(missed)}>
              Missed only ({missed.length})
            </button>
          )}
        </div>
      </section>
    );
  }

  const showNote = item.note && (noteTone(item.note) === "caution" || result);
  return (
    <section className="drill">
      <div className="session-meta">
        <span>
          {index + 1} / {deck.length}
        </span>
        <span>
          {score.correct} correct
        </span>
      </div>
      <article className="card">
        <p className="eyebrow">{item.kind}</p>
        <h1 className="prompt">
          {item.prompt} {item.speak && <SpeakButton text={item.speak} />}
        </h1>
        {showNote && <DataNote text={item.note} />}
        {!result && item.note && noteTone(item.note) === "quiet" && (
          <details className="tiny-note">
            <summary>Source note</summary>
            <DataNote text={item.note} />
          </details>
        )}
        <RussianField label="Your answer" value={value} onChange={setValue} onSubmit={check} multiline={item.answers[0].length > 40} />
        {!result ? (
          <button type="button" className="primary" onClick={check}>
            Check
          </button>
        ) : (
          <div className={`verdict ${result}`}>
            <p>{result === "correct" ? "Correct" : "Not a match"}</p>
            <p className="answer-line">
              {item.answers.join("  ·  ")} <SpeakButton text={item.answers[0]} label="Listen to the answer" />
            </p>
            <button type="button" className="primary" onClick={next}>
              Next
            </button>
          </div>
        )}
      </article>
    </section>
  );
}
