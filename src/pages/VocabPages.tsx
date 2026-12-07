import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { fold, matchesAnswer, matchesGloss, shuffle } from "../lib/answers";
import { inChapters, vocab, type Vocab } from "../lib/data";
import { useProgress } from "../lib/progress";
import { transliterate } from "../lib/translit";
import { DataNote, NeedChapters, RussianField, SpeakButton, useTitle } from "../components/ui";

function useWordPool(): Vocab[] {
  const { chapters } = useProgress();
  return useMemo(() => vocab.filter((item) => inChapters(item.chapter, chapters)), [chapters]);
}

function matchesQuery(item: Vocab, query: string): boolean {
  const q = query.trim();
  if (!q) return true;
  const hay = fold([item.russian, item.english, item.topic, item.notes, item.partOfSpeech].filter(Boolean).join(" "));
  if (hay.includes(fold(q))) return true;
  if (/[a-z]/i.test(q)) return fold(item.russian).includes(fold(transliterate(q)));
  return false;
}

export function VocabList() {
  useTitle("Vocabulary");
  const pool = useWordPool();
  const { progress, setVocab, chapters } = useProgress();
  const [query, setQuery] = useState("");
  const [pos, setPos] = useState("all");
  const [topic, setTopic] = useState("all");
  const [hideKnown, setHideKnown] = useState(false);

  const parts = useMemo(() => [...new Set(pool.map((item) => item.partOfSpeech))].sort(), [pool]);
  const topics = useMemo(
    () => [...new Set(pool.map((item) => item.topic).filter((item): item is string => Boolean(item)))].sort(),
    [pool],
  );
  const rows = pool.filter((item) => {
    if (pos !== "all" && item.partOfSpeech !== pos) return false;
    if (topic !== "all" && item.topic !== topic) return false;
    if (hideKnown && progress.vocab[item.id] === "known") return false;
    return matchesQuery(item, query);
  });

  return (
    <section>
      <header className="page-head">
        <h1>Vocabulary</h1>
        <p className="links">
          <Link to="/vocab/cards">Flashcards</Link>
          <Link to="/vocab/test">Test</Link>
        </p>
      </header>
      <NeedChapters show={chapters.length === 0} />
      <div className="filters">
        <input
          type="search"
          placeholder="Search Russian or English"
          value={query}
          aria-label="Search vocabulary"
          onChange={(event) => setQuery(event.target.value)}
        />
        <select aria-label="Part of speech" value={pos} onChange={(event) => setPos(event.target.value)}>
          <option value="all">All parts of speech</option>
          {parts.map((part) => (
            <option key={part}>{part}</option>
          ))}
        </select>
        <select aria-label="Topic" value={topic} onChange={(event) => setTopic(event.target.value)}>
          <option value="all">All topics</option>
          {topics.map((item) => (
            <option key={item}>{item}</option>
          ))}
        </select>
        <label className="check">
          <input type="checkbox" checked={hideKnown} onChange={(event) => setHideKnown(event.target.checked)} />
          Hide known
        </label>
      </div>
      <p className="hint">{rows.length} words</p>
      <ul className="plain-list">
        {rows.map((item) => {
          const status = progress.vocab[item.id];
          return (
            <li key={item.id} className={`entry${status === "known" ? " is-known" : ""}`}>
              <div className="entry-main">
                <p className="ru">
                  {item.russian} <SpeakButton text={item.russian} />
                </p>
                <p>{item.english}</p>
                <p className="tags">
                  <span>ch. {item.chapter}</span>
                  <span>{item.partOfSpeech}</span>
                  {item.gender && <span>{item.gender}</span>}
                  {item.topic && <span>{item.topic}</span>}
                  {status && <span>{status}</span>}
                </p>
                <DataNote text={item.notes} />
              </div>
              <button
                type="button"
                className="quiet"
                onClick={() => setVocab(item.id, status === "known" ? "unknown" : "known")}
              >
                {status === "known" ? "Mark missed" : "Mark known"}
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export function Flashcards() {
  useTitle("Flashcards");
  const pool = useWordPool();
  const { progress, setVocab, chapters } = useProgress();
  const [direction, setDirection] = useState<"ru-en" | "en-ru">("ru-en");
  const [missedOnly, setMissedOnly] = useState(false);
  const [deck, setDeck] = useState<Vocab[]>([]);
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [session, setSession] = useState({ known: 0, missed: 0 });
  const [built, setBuilt] = useState(false);

  const poolKey = pool.map((item) => item.id).join("|");

  function takeSource(): Vocab[] {
    return missedOnly ? pool.filter((item) => progress.vocab[item.id] === "unknown") : pool;
  }

  useEffect(() => {
    const next = missedOnly ? pool.filter((item) => progress.vocab[item.id] === "unknown") : pool;
    setDeck(shuffle(next));
    setIndex(0);
    setFlipped(false);
    setSession({ known: 0, missed: 0 });
    setBuilt(true);
    // Rebuild only when the chapter pool or the missed-only filter changes.
    // Grading a card updates progress and must not reshuffle the deck.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [poolKey, missedOnly]);

  function reshuffle() {
    setDeck(shuffle(takeSource()));
    setIndex(0);
    setFlipped(false);
  }

  function grade(kind: "known" | "unknown") {
    const card = deck[index];
    if (!card) return;
    setVocab(card.id, kind);
    setSession((prev) =>
      kind === "known" ? { ...prev, known: prev.known + 1 } : { ...prev, missed: prev.missed + 1 },
    );
    setFlipped(false);
    setIndex((prev) => prev + 1);
  }

  const card = deck[index];
  const frontIsRussian = direction === "ru-en";
  const showRussian = frontIsRussian ? !flipped : flipped;

  return (
    <section className="drill">
      <header className="page-head">
        <h1>Flashcards</h1>
        <Link to="/vocab">List</Link>
      </header>
      <NeedChapters show={chapters.length === 0} />
      <div className="filters">
        <button type="button" className={direction === "ru-en" ? "on" : ""} onClick={() => setDirection("ru-en")}>
          Russian → English
        </button>
        <button type="button" className={direction === "en-ru" ? "on" : ""} onClick={() => setDirection("en-ru")}>
          English → Russian
        </button>
        <button type="button" className={missedOnly ? "on" : ""} aria-pressed={missedOnly} onClick={() => setMissedOnly((v) => !v)}>
          Missed only
        </button>
        <button type="button" onClick={reshuffle}>
          Reshuffle
        </button>
      </div>
      {!built ? null : deck.length === 0 ? (
        <p className="empty">
          {missedOnly ? "No words are marked missed in these chapters yet." : "No words in the selected chapters."}
        </p>
      ) : !card ? (
        <div className="setup">
          <p className="empty">End of the deck.</p>
          <p>
            This pass: {session.known} known, {session.missed} missed.
          </p>
          <button type="button" className="primary" onClick={reshuffle}>
            Start again
          </button>
        </div>
      ) : (
        <>
          <p className="session-meta">
            <span>
              {index + 1} / {deck.length}
            </span>
            <span>
              {session.known} known · {session.missed} missed
            </span>
          </p>
          <div
            className={`flash${flipped ? " flipped" : ""}`}
            role="button"
            aria-label={flipped ? "Answer. Activate to flip back." : "Prompt. Activate to flip."}
            tabIndex={0}
            onClick={() => setFlipped((value) => !value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                setFlipped((value) => !value);
              }
            }}
          >
            <span className="eyebrow">{showRussian ? "Russian" : "English"} · tap the card</span>
            <span className={showRussian ? "ru big" : "big"}>
              {showRussian ? card.russian : card.english}
              {showRussian && <SpeakButton text={card.russian} />}
            </span>
            <span className="tags">
              <span>ch. {card.chapter}</span>
              <span>{card.partOfSpeech}</span>
              {card.gender && <span>{card.gender}</span>}
            </span>
            {flipped && <DataNote text={card.notes} />}
          </div>
          <div className="row-actions">
            <button type="button" onClick={() => setFlipped((v) => !v)}>
              Flip
            </button>
            <button type="button" className="bad-btn" onClick={() => grade("unknown")}>
              I missed it
            </button>
            <button type="button" className="good-btn" onClick={() => grade("known")}>
              Knew it
            </button>
          </div>
        </>
      )}
    </section>
  );
}

type Direction = "ru-en" | "en-ru";
type Mode = "mc" | "typed";

type Question = {
  answer: Vocab;
  options: Vocab[];
  direction: Direction;
};

function buildQuestions(pool: Vocab[], direction: Direction, mode: Mode, count: number): Question[] {
  const picked = shuffle(pool).slice(0, Math.min(count, pool.length));
  return picked.map((answer) => {
    if (mode === "typed") return { answer, options: [], direction };
    const distractors = shuffle(
      pool.filter((item) => item.id !== answer.id && fold(item.english) !== fold(answer.english)),
    ).slice(0, 3);
    return { answer, options: shuffle([answer, ...distractors]), direction };
  });
}

export function VocabTest() {
  useTitle("Vocabulary test");
  const pool = useWordPool();
  const { chapters, addStat } = useProgress();
  const [direction, setDirection] = useState<Direction>("ru-en");
  const [mode, setMode] = useState<Mode>("mc");
  const [count, setCount] = useState(10);
  const [questions, setQuestions] = useState<Question[] | null>(null);
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [typed, setTyped] = useState("");
  const [typedResult, setTypedResult] = useState<"correct" | "wrong" | null>(null);
  const [score, setScore] = useState({ correct: 0, total: 0 });

  function start() {
    setQuestions(buildQuestions(pool, direction, mode, count === 0 ? pool.length : count));
    setIndex(0);
    setPicked(null);
    setTyped("");
    setTypedResult(null);
    setScore({ correct: 0, total: 0 });
  }

  function record(correct: boolean) {
    setScore((prev) => ({ correct: prev.correct + (correct ? 1 : 0), total: prev.total + 1 }));
    addStat("vocabTests", correct);
  }

  function choose(id: string, question: Question) {
    if (picked) return;
    setPicked(id);
    record(id === question.answer.id);
  }

  function checkTyped(question: Question) {
    if (typedResult) return;
    const ok =
      question.direction === "ru-en"
        ? matchesGloss(typed, question.answer.english)
        : matchesAnswer(typed, question.answer.russian, true);
    setTypedResult(ok ? "correct" : "wrong");
    record(ok);
  }

  function next() {
    setIndex((prev) => prev + 1);
    setPicked(null);
    setTyped("");
    setTypedResult(null);
  }

  if (chapters.length === 0) {
    return (
      <section>
        <h1>Vocabulary test</h1>
        <NeedChapters show />
      </section>
    );
  }

  if (!questions) {
    return (
      <section className="setup">
        <h1>Vocabulary test</h1>
        <p className="lede">Multiple choice, or type the answer. Russian typing accepts ё/е, stress marks, and Latin input.</p>
        <div className="filters">
          <button type="button" className={direction === "ru-en" ? "on" : ""} onClick={() => setDirection("ru-en")}>
            Russian → English
          </button>
          <button type="button" className={direction === "en-ru" ? "on" : ""} onClick={() => setDirection("en-ru")}>
            English → Russian
          </button>
          <button type="button" className={mode === "mc" ? "on" : ""} onClick={() => setMode("mc")}>
            Multiple choice
          </button>
          <button type="button" className={mode === "typed" ? "on" : ""} onClick={() => setMode("typed")}>
            Typed answer
          </button>
        </div>
        <label>
          How many
          <select value={count} onChange={(event) => setCount(Number(event.target.value))}>
            <option value={10}>10</option>
            <option value={20}>20</option>
            <option value={0}>All ({pool.length})</option>
          </select>
        </label>
        <button type="button" className="primary" onClick={start} disabled={pool.length === 0}>
          Start test
        </button>
      </section>
    );
  }

  const question = questions[index];
  if (!question) {
    return (
      <section className="setup">
        <h1>Test done</h1>
        <p className="score">
          {score.correct} / {score.total}
        </p>
        <button type="button" className="primary" onClick={() => setQuestions(null)}>
          Back
        </button>
      </section>
    );
  }

  const prompt = question.direction === "ru-en" ? question.answer.russian : question.answer.english;
  const revealed = question.options.length ? picked : typedResult;

  return (
    <section className="drill">
      <p className="session-meta">
        <span>
          {index + 1} / {questions.length}
        </span>
        <span>
          {score.correct} correct
        </span>
      </p>
      <article className="card">
        <p className="eyebrow">{question.direction === "ru-en" ? "What does this mean?" : "How do you say this?"}</p>
        <h1 className={question.direction === "ru-en" ? "ru prompt" : "prompt"}>
          {prompt}
          {question.direction === "ru-en" && <SpeakButton text={question.answer.russian} />}
        </h1>
        {question.options.length > 0 ? (
          <div className="options">
            {question.options.map((option) => {
              const text = question.direction === "ru-en" ? option.english : option.russian;
              let cls = "";
              if (picked) {
                if (option.id === question.answer.id) cls = "right";
                else if (option.id === picked) cls = "bad";
              }
              return (
                <div key={option.id} className="option-row">
                  <button type="button" className={cls} disabled={!!picked} onClick={() => choose(option.id, question)}>
                    {text}
                  </button>
                  {question.direction === "en-ru" && <SpeakButton text={option.russian} />}
                </div>
              );
            })}
          </div>
        ) : (
          <>
            {question.direction === "en-ru" ? (
              <RussianField label="Russian answer" value={typed} onChange={setTyped} onSubmit={() => checkTyped(question)} />
            ) : (
              <input
                aria-label="English answer"
                value={typed}
                onChange={(event) => setTyped(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") checkTyped(question);
                }}
              />
            )}
            {!typedResult && (
              <button type="button" className="primary" onClick={() => checkTyped(question)}>
                Check
              </button>
            )}
            {typedResult && (
              <div className={`verdict ${typedResult === "correct" ? "correct" : "wrong"}`}>
                <p>{typedResult === "correct" ? "Correct" : "Not a match"}</p>
                <p className="answer-line">
                  {question.direction === "ru-en" ? question.answer.english : question.answer.russian}
                  {question.direction === "en-ru" && <SpeakButton text={question.answer.russian} />}
                </p>
              </div>
            )}
          </>
        )}
        {revealed && (
          <button type="button" className="primary" onClick={next}>
            Next
          </button>
        )}
      </article>
    </section>
  );
}
