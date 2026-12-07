import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { DrillSession } from "../components/DrillSession";
import { DataNote, NeedChapters, NestedData, SpeakButton, useTitle } from "../components/ui";
import { fold } from "../lib/answers";
import { patternChapters, verbDrillItems } from "../lib/drills";
import { inChapters, patterns, verbs, type Forms, type Verb } from "../lib/data";
import { useProgress } from "../lib/progress";

function FormTable({ title, forms, note }: { title: string; forms?: Forms; note?: string }) {
  if (!forms) return null;
  return (
    <div className="form-block">
      <h4>{title}</h4>
      <div className="table-wrap">
        <table>
          <tbody>
            {Object.entries(forms).map(([person, form]) => (
              <tr key={person}>
                <th>{person}</th>
                <td>
                  <span className="ru">{form}</span> <SpeakButton text={form} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <DataNote text={note} />
    </div>
  );
}

function VerbCard({ verb }: { verb: Verb }) {
  return (
    <details className="verb">
      <summary>
        <span className="ru">{verb.infinitive}</span>
        <span>{verb.english}</span>
        <span className="tags">
          <span>ch. {verb.chapters.join(", ")}</span>
          {verb.conjugationType && <span>{verb.conjugationType}</span>}
        </span>
      </summary>
      <div className="verb-body">
        <p>
          <SpeakButton text={verb.infinitive} label={`Listen to ${verb.infinitive}`} />
        </p>
        <DataNote text={verb.bookNotes} />
        <FormTable title="Present" forms={verb.present} note={verb.presentNote} />
        <FormTable title="Past" forms={verb.past} note={verb.pastNote} />
        <FormTable title="Future" forms={verb.future} note={verb.futureNote} />
        {verb.aspect && (
          <div className="form-block">
            <h4>Aspect pair</h4>
            <p>
              Perfective:{" "}
              {verb.aspect.perfective ? (
                <span className="ru">
                  {verb.aspect.perfective} <SpeakButton text={verb.aspect.perfective} />
                </span>
              ) : (
                "—"
              )}
            </p>
            <DataNote text={verb.aspect.note} />
            <FormTable title="Perfective future" forms={verb.aspect.future} note={verb.aspect.futureNote} />
            <FormTable title="Perfective past" forms={verb.aspect.past} note={verb.aspect.pastNote} />
          </div>
        )}
      </div>
    </details>
  );
}

export function VerbsPage() {
  useTitle("Verbs");
  const { chapters } = useProgress();
  const [query, setQuery] = useState("");
  const q = fold(query);
  const rows = useMemo(
    () =>
      verbs.filter((verb) => {
        if (!verb.chapters.some((chapter) => inChapters(chapter, chapters))) return false;
        if (!q) return true;
        return fold(`${verb.infinitive} ${verb.english} ${verb.aspect?.perfective ?? ""}`).includes(q);
      }),
    [chapters, q],
  );

  return (
    <section>
      <header className="page-head">
        <h1>Verbs</h1>
        <Link to="/verbs/drill">Conjugation drill</Link>
      </header>
      <p className="lede">
        Forms listed in the verb file. Where the book only printed я / ты / они, the other persons were filled by
        the book’s pattern and the note says so.
      </p>
      <NeedChapters show={chapters.length === 0} />
      <div className="filters">
        <input
          type="search"
          placeholder="Search a verb"
          aria-label="Search verbs"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
      </div>
      <p className="hint">{rows.length} verbs</p>
      {rows.map((verb) => (
        <VerbCard key={verb.infinitive} verb={verb} />
      ))}
      <h2>Patterns</h2>
      {Object.entries(patterns).map(([name, value]) => (
        <PatternGroup key={name} name={name} value={value} chapters={chapters} />
      ))}
    </section>
  );
}

function PatternGroup({ name, value, chapters }: { name: string; value: unknown; chapters: number[] }) {
  if (value && typeof value === "object" && !Array.isArray(value)) {
    const entries = Object.entries(value as Record<string, unknown>);
    const nested = entries.some(([, cell]) => cell && typeof cell === "object");
    if (nested && entries.length > 1) {
      const visible = entries.filter(([, cell]) => {
        const found = patternChapters(cell);
        return !found || found.some((chapter) => chapters.includes(chapter));
      });
      if (visible.length === 0) return null;
      return (
        <section className="case-block">
          <h3>{name.replace(/_/g, " ")}</h3>
          {visible.map(([key, cell]) => (
            <div key={key} className="subblock">
              <h4>{key}</h4>
              <NestedData value={cell} />
            </div>
          ))}
        </section>
      );
    }
  }
  const found = patternChapters(value);
  if (found && !found.some((chapter) => chapters.includes(chapter))) return null;
  return (
    <section className="case-block">
      <h3>{name.replace(/_/g, " ")}</h3>
      <NestedData value={value} />
    </section>
  );
}

export function VerbDrillPage() {
  useTitle("Conjugation drill");
  const { chapters } = useProgress();
  const items = useMemo(
    () => verbDrillItems().filter((item) => inChapters(item.chapter, chapters)),
    [chapters],
  );
  return (
    <>
      <p className="links">
        <Link to="/verbs">Verb tables</Link>
      </p>
      <NeedChapters show={chapters.length === 0} />
      {chapters.length > 0 && (
        <DrillSession
          title="Conjugation drill"
          lede="Each card is one form from the verb tables, including past and the perfective future when the file has it."
          items={items}
          statKey="verbDrill"
        />
      )}
    </>
  );
}
