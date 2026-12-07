import { useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { fold } from "../lib/answers";
import { grammar, inChapters } from "../lib/data";
import { Markdown } from "../lib/markdown";
import { useProgress } from "../lib/progress";
import { DataNote, NeedChapters, SpeakButton, useTitle } from "../components/ui";

export function GrammarList() {
  useTitle("Grammar");
  const { chapters } = useProgress();
  const [query, setQuery] = useState("");
  const q = fold(query);
  const rows = useMemo(
    () =>
      grammar.filter((section) => {
        if (!inChapters(section.chapter, chapters)) return false;
        if (!q) return true;
        return fold(`${section.section} ${section.title} ${section.explanation} ${section.note ?? ""}`).includes(q);
      }),
    [chapters, q],
  );
  const byChapter = new Map<number, typeof rows>();
  for (const section of rows) {
    const list = byChapter.get(section.chapter) ?? [];
    list.push(section);
    byChapter.set(section.chapter, list);
  }

  return (
    <section>
      <h1>Grammar</h1>
      <p className="lede">Section by section, as extracted from the book. Tables and examples stay with the section they came from.</p>
      <NeedChapters show={chapters.length === 0} />
      <div className="filters">
        <input
          type="search"
          placeholder="Search sections"
          aria-label="Search grammar"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
      </div>
      {[...byChapter.entries()].map(([chapter, sections]) => (
        <div key={chapter}>
          <h2>Chapter {chapter}</h2>
          <ul className="link-list">
            {sections.map((section) => (
              <li key={section.slug}>
                <Link to={`/grammar/${section.slug}`}>
                  <span className="num">{section.section}</span>
                  {section.title}
                </Link>
                {section.note && <DataNote text={section.note} />}
              </li>
            ))}
          </ul>
        </div>
      ))}
      {rows.length === 0 && chapters.length > 0 && <p className="empty">No sections match.</p>}
    </section>
  );
}

export function GrammarDetail() {
  const { section = "" } = useParams();
  const found = grammar.find((item) => item.slug === section);
  useTitle(found ? found.title : "Grammar");
  if (!found) {
    return (
      <section>
        <p className="empty">That section isn’t in the files.</p>
        <Link to="/grammar">All sections</Link>
      </section>
    );
  }
  return (
    <article className="prose">
      <p className="links">
        <Link to="/grammar">All sections</Link>
      </p>
      <p className="eyebrow">
        Chapter {found.chapter} · {found.section}
      </p>
      <h1>{found.title}</h1>
      <DataNote text={found.note} />
      <Markdown text={found.explanation} />
      {found.tables.trim() && (
        <>
          <h2>Table</h2>
          <Markdown text={found.tables} />
        </>
      )}
      {found.examples.length > 0 && (
        <>
          <h2>Examples</h2>
          <ul className="examples">
            {found.examples.map((example, index) => (
              <li key={index}>
                <p className="ru">
                  {example.ru} <SpeakButton text={example.ru} />
                </p>
                <p>{example.en}</p>
              </li>
            ))}
          </ul>
        </>
      )}
    </article>
  );
}
