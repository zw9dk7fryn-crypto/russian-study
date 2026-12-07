import { useEffect, useMemo, useState } from "react";
import { fold, hasCyrillic, matchesAnswer, shuffle } from "../lib/answers";
import { inChapters, sentences, type Sentence } from "../lib/data";
import { useProgress } from "../lib/progress";
import { DataNote, NeedChapters, RussianField, SpeakButton, useTitle } from "../components/ui";
import { noteTone } from "../lib/answers";

const PRACTICE_TYPES = ["translate", "fill-in", "ending", "conjugation"] as const;

export function SentencesPage() {
  useTitle("Sentences");
  const { chapters } = useProgress();
  const [tab, setTab] = useState<"practice" | "examples">("practice");
  const pool = useMemo(
    () => sentences.filter((item) => inChapters(item.chapter, chapters)),
    [chapters],
  );

  return (
    <section>
      <h1>Sentences</h1>
      <p className="lede">
        Practice items come from the review and quiz keys. Examples are the sentence pairs printed with the grammar
        sections. Grade yourself — the check only compares what you typed with the key.
      </p>
      <NeedChapters show={chapters.length === 0} />
      <div className="filters">
        <button type="button" className={tab === "practice" ? "on" : ""} onClick={() => setTab("practice")}>
          Practice
        </button>
        <button type="button" className={tab === "examples" ? "on" : ""} onClick={() => setTab("examples")}>
          Examples ({pool.filter((item) => item.type === "example").length})
        </button>
      </div>
      {chapters.length > 0 && tab === "practice" && <Practice chapters={chapters} />}
      {chapters.length > 0 && tab === "examples" && <Examples chapters={chapters} />}
    </section>
  );
}

function Practice({ chapters }: { chapters: number[] }) {
  const { progress, setSentence } = useProgress();
  const [types, setTypes] = useState<string[]>([...PRACTICE_TYPES]);
  const [deck, setDeck] = useState<Sentence[]>([]);
  const [index, setIndex] = useState(0);
  const [value, setValue] = useState("");
  const [shown, setShown] = useState(false);
  const [check, setCheck] = useState<"correct" | "wrong" | null>(null);

  const source = useMemo(
    () =>
      sentences.filter(
        (item) => inChapters(item.chapter, chapters) && (PRACTICE_TYPES as readonly string[]).includes(item.type) && types.includes(item.type),
      ),
    [chapters, types],
  );

  useEffect(() => {
    setDeck(shuffle(source));
    setIndex(0);
    setValue("");
    setShown(false);
    setCheck(null);
  }, [source]);

  function toggleType(type: string) {
    setTypes((prev) => (prev.includes(type) ? prev.filter((item) => item !== type) : [...prev, type]));
  }

  const item = deck[index];

  function runCheck() {
    if (!item) return;
    const ok = matchesAnswer(value, item.answer, hasCyrillic(item.answer));
    setCheck(ok ? "correct" : "wrong");
    setShown(true);
  }

  function grade(kind: "got" | "missed") {
    if (!item) return;
    setSentence(item.id, kind);
    setIndex((prev) => prev + 1);
    setValue("");
    setShown(false);
    setCheck(null);
  }

  return (
    <div className="drill">
      <div className="filters">
        {PRACTICE_TYPES.map((type) => (
          <button
            type="button"
            key={type}
            className={types.includes(type) ? "on" : ""}
            aria-pressed={types.includes(type)}
            onClick={() => toggleType(type)}
          >
            {type}
          </button>
        ))}
        <button
          type="button"
          onClick={() => {
            setDeck(shuffle(source));
            setIndex(0);
            setShown(false);
            setCheck(null);
            setValue("");
          }}
        >
          Reshuffle
        </button>
      </div>
      {!item ? (
        <p className="empty">{source.length === 0 ? "No practice items in these chapters." : "End of the set."}</p>
      ) : (
        <article className="card">
          <p className="session-meta">
            <span>
              {index + 1} / {deck.length}
            </span>
            <span>
              {item.type}
              {item.exercise ? ` · ${item.exercise}` : ""} · ch. {item.chapter}
            </span>
          </p>
          <h2 className="prompt">
            {item.prompt} {hasCyrillic(item.prompt) && <SpeakButton text={item.prompt} />}
          </h2>
          {item.source && <p className="hint">{item.source}</p>}
          {item.note && noteTone(item.note) === "caution" && <DataNote text={item.note} />}
          {hasCyrillic(item.answer) ? (
            <RussianField label="Your answer" value={value} onChange={setValue} onSubmit={runCheck} multiline />
          ) : (
            <textarea aria-label="Your answer" rows={3} value={value} onChange={(event) => setValue(event.target.value)} />
          )}
          <div className="row-actions">
            <button type="button" onClick={runCheck}>
              Check
            </button>
            <button type="button" onClick={() => setShown(true)}>
              Show answer
            </button>
          </div>
          {check && (
            <p className={`verdict ${check === "correct" ? "correct" : "wrong"}`}>
              {check === "correct" ? "Matches the key." : "Doesn’t match the key. Compare, then grade yourself."}
            </p>
          )}
          {shown && (
            <div className="answer-block">
              <p className="ru">
                {item.answer} {hasCyrillic(item.answer) && <SpeakButton text={item.answer} />}
              </p>
              {item.note && noteTone(item.note) !== "caution" && <DataNote text={item.note} />}
              <div className="row-actions">
                <button type="button" className="good-btn" onClick={() => grade("got")}>
                  I got it
                </button>
                <button type="button" className="bad-btn" onClick={() => grade("missed")}>
                  I missed it
                </button>
              </div>
              {progress.sentences[item.id] && <p className="hint">Last time: {progress.sentences[item.id]}</p>}
            </div>
          )}
        </article>
      )}
    </div>
  );
}

function Examples({ chapters }: { chapters: number[] }) {
  const [query, setQuery] = useState("");
  const q = fold(query);
  const items = useMemo(
    () => sentences.filter((item) => item.type === "example" && inChapters(item.chapter, chapters)),
    [chapters],
  );
  const rows = items.filter((item) => !q || fold(`${item.prompt} ${item.answer}`).includes(q));
  return (
    <div>
      <div className="filters">
        <input
          type="search"
          placeholder="Search examples"
          aria-label="Search examples"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
      </div>
      <p className="hint">{rows.length} examples</p>
      <ul className="plain-list">
        {rows.map((item) => (
          <li key={item.id}>
            <p className="eyebrow">ch. {item.chapter}</p>
            <p>{item.prompt}</p>
            <p className="ru">
              {item.answer} {hasCyrillic(item.answer) && <SpeakButton text={item.answer} />}
            </p>
            <DataNote text={item.note} />
          </li>
        ))}
      </ul>
    </div>
  );
}
