import { Link } from "react-router-dom";
import { cases, chapterLabel, grammar, inChapters, sentences, verbs, vocab } from "../lib/data";
import { useProgress } from "../lib/progress";
import { useTitle } from "../components/ui";

export function Home() {
  useTitle("");
  const { chapters, progress } = useProgress();
  const words = vocab.filter((item) => inChapters(item.chapter, chapters));
  const known = words.filter((item) => progress.vocab[item.id] === "known").length;
  const sections = grammar.filter((item) => inChapters(item.chapter, chapters)).length;
  const verbCount = verbs.filter((item) => item.chapters.some((chapter) => inChapters(chapter, chapters))).length;
  const sentenceCount = sentences.filter((item) => inChapters(item.chapter, chapters)).length;
  const caseCount = cases.filter((item) => item.uses.some((use) => inChapters(use.chapter, chapters))).length;

  return (
    <div className="home">
      <p className="kicker">RUSS-1011 · Начало, Book I</p>
      <h1>Everything from chapters 1–7, in one place.</h1>
      <p className="lede">
        The textbook is hard to flip through. This desk holds only what is in the book and the course keys:
        the word lists, grammar sections, case endings, verb tables, and exercise sentences. Nothing here was
        added from another course or a dictionary.
      </p>
      <p className="showing">Showing {chapterLabel(chapters)}.</p>
      <div className="home-grid">
        <article className="home-card">
          <h2>
            <Link to="/vocab">Vocabulary</Link>
          </h2>
          <p className="count">
            {words.length} <span>words</span>
          </p>
          <p>{known} marked known on this device.</p>
          <p className="links">
            <Link to="/vocab/cards">Flashcards</Link>
            <Link to="/vocab/test">Test</Link>
          </p>
        </article>
        <article className="home-card">
          <h2>
            <Link to="/grammar">Grammar</Link>
          </h2>
          <p className="count">
            {sections} <span>sections</span>
          </p>
          <p>Explanations, tables, and the book’s examples.</p>
        </article>
        <article className="home-card">
          <h2>
            <Link to="/cases">Cases</Link>
          </h2>
          <p className="count">
            {caseCount} <span>{caseCount === 1 ? "case" : "cases"}</span>
          </p>
          <p>Which case to use, the endings, and a form drill.</p>
          <p className="links">
            <Link to="/cases/drill">Endings drill</Link>
          </p>
        </article>
        <article className="home-card">
          <h2>
            <Link to="/verbs">Verbs</Link>
          </h2>
          <p className="count">
            {verbCount} <span>verbs</span>
          </p>
          <p>Conjugation tables and a drill of the forms in the file.</p>
          <p className="links">
            <Link to="/verbs/drill">Conjugation drill</Link>
          </p>
        </article>
        <article className="home-card">
          <h2>
            <Link to="/sentences">Sentences</Link>
          </h2>
          <p className="count">
            {sentenceCount} <span>items</span>
          </p>
          <p>Translate, fill in, and endings practice, plus the book’s examples.</p>
        </article>
        <article className="home-card">
          <h2>
            <Link to="/progress">Progress</Link>
          </h2>
          <p>Saved in this browser only. No account.</p>
        </article>
      </div>
      <aside className="aside">
        <p>
          Stress marks did not survive the scans, so they are not in this site. A typed answer treats ё and е as
          the same and ignores stress marks.
        </p>
        <p>
          When a note says a section number was inferred, a table is partial, or a quiz key was corrected, that
          note stays on the card.
        </p>
        <p>
          From the course schedule that came with the files: chapter 5 review Monday Dec 7, chapter 6 review
          Tuesday Dec 8, oral final Friday Dec 11 in the morning, written final Thursday Dec 17, 7:00–9:00 PM.
        </p>
      </aside>
    </div>
  );
}
