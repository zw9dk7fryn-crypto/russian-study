import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { DrillSession } from "../components/DrillSession";
import { DataNote, NeedChapters, NestedData, SpeakButton, useTitle } from "../components/ui";
import { fold } from "../lib/answers";
import { caseDrillItems } from "../lib/drills";
import { caseSummary, caseTotalNote, cases, inChapters } from "../lib/data";
import { useProgress } from "../lib/progress";

export function CasesPage() {
  useTitle("Cases");
  const { chapters } = useProgress();
  const [query, setQuery] = useState("");
  const q = fold(query);
  const visible = useMemo(
    () =>
      cases
        .map((entry) => ({
          ...entry,
          uses: entry.uses.filter((use) => {
            if (!inChapters(use.chapter, chapters)) return false;
            if (!q) return true;
            const blob = `${entry.case} ${entry.russianName} ${entry.asks} ${use.use} ${use.section} ${use.examples
              .map((example) => `${example.ru} ${example.en}`)
              .join(" ")} ${entry.triggers.join(" ")}`;
            return fold(blob).includes(q);
          }),
        }))
        .filter((entry) => entry.uses.length > 0),
    [chapters, q],
  );

  return (
    <section>
      <header className="page-head">
        <h1>Cases</h1>
        <Link to="/cases/drill">Endings drill</Link>
      </header>
      <p className="lede">
        Which case the book uses for each situation, then the endings. The drill only asks for forms that are
        written out in the case tables or in the ending exercises.
      </p>
      {caseTotalNote && <DataNote text={caseTotalNote} />}
      <NeedChapters show={chapters.length === 0} />
      {visible.length > 0 && (
        <ul className="summary">
          {visible.map((entry) => (
            <li key={entry.case}>
              <strong>{entry.case}</strong>
              <span>{caseSummary[entry.case]}</span>
            </li>
          ))}
        </ul>
      )}
      <div className="filters">
        <input
          type="search"
          placeholder="Search a situation, preposition, or verb"
          aria-label="Search cases"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
      </div>
      {visible.map((entry) => (
        <article key={entry.case} className="case-block">
          <header>
            <h2>
              {entry.case} <span className="ru">{entry.russianName}</span>
            </h2>
            <p className="eyebrow">{entry.asks}</p>
          </header>
          <DataNote text={entry.notes} />
          {entry.triggers.length > 0 && (
            <ul className="triggers">
              {entry.triggers.map((trigger) => (
                <li key={trigger}>{trigger}</li>
              ))}
            </ul>
          )}
          <h3>When</h3>
          <ul className="plain-list">
            {entry.uses.map((use) => (
              <li key={`${use.section}-${use.use}`}>
                <p className="eyebrow">
                  ch. {use.chapter} · {use.section}
                </p>
                <p>{use.use}</p>
                {use.examples.map((example, index) => (
                  <p key={index} className="example-line">
                    <span className="ru">
                      {example.ru} <SpeakButton text={example.ru} />
                    </span>
                    <span>{example.en}</span>
                  </p>
                ))}
              </li>
            ))}
          </ul>
          <h3>Endings</h3>
          <NestedData value={entry.endings} />
        </article>
      ))}
      {chapters.length > 0 && visible.length === 0 && <p className="empty">No uses in the selected chapters.</p>}
    </section>
  );
}

export function CaseDrillPage() {
  useTitle("Endings drill");
  const { chapters } = useProgress();
  const items = useMemo(
    () => caseDrillItems().filter((item) => inChapters(item.chapter, chapters)),
    [chapters],
  );
  return (
    <>
      <p className="links">
        <Link to="/cases">Case reference</Link>
      </p>
      <NeedChapters show={chapters.length === 0} />
      {chapters.length > 0 && (
        <DrillSession
          title="Endings drill"
          lede="Noun, adjective, and pronoun forms taken from the endings tables and the ending exercises. If a cell lists two forms, either one counts."
          items={items}
          statKey="caseDrill"
        />
      )}
    </>
  );
}
