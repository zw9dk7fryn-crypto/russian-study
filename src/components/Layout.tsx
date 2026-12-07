import { NavLink, Outlet } from "react-router-dom";
import { useState } from "react";
import { CHAPTERS, chapterLabel } from "../lib/data";
import { useProgress } from "../lib/progress";

const LINKS = [
  { to: "/", label: "Home", end: true },
  { to: "/vocab", label: "Vocab" },
  { to: "/grammar", label: "Grammar" },
  { to: "/cases", label: "Cases" },
  { to: "/verbs", label: "Verbs" },
  { to: "/sentences", label: "Sentences" },
];

export function Layout() {
  const { chapters, toggleChapter, setAllChapters } = useProgress();
  const [open, setOpen] = useState(false);
  const allOn = chapters.length === CHAPTERS.length;

  return (
    <div className="app">
      <a className="skip" href="#content">
        Skip to content
      </a>
      <header className="site-header">
        <div className="header-row">
          <NavLink to="/" className="wordmark" end>
            Начало
            <small>Book I · 1–7</small>
          </NavLink>
          <nav className="nav" aria-label="Sections">
            {LINKS.map((link) => (
              <NavLink key={link.to} to={link.to} end={link.end} className={({ isActive }) => (isActive ? "active" : "")}>
                {link.label}
              </NavLink>
            ))}
          </nav>
          <button type="button" className="chapters-toggle" aria-expanded={open} onClick={() => setOpen((value) => !value)}>
            {chapterLabel(chapters)}
          </button>
        </div>
        <div className={`chapters${open ? " open" : ""}`}>
          <button type="button" className={allOn ? "on" : ""} aria-pressed={allOn} onClick={setAllChapters}>
            All
          </button>
          {CHAPTERS.map((chapter) => {
            const on = chapters.includes(chapter);
            return (
              <button
                type="button"
                key={chapter}
                className={on ? "on" : ""}
                aria-pressed={on}
                onClick={() => toggleChapter(chapter)}
              >
                {chapter}
              </button>
            );
          })}
        </div>
      </header>
      <main id="content">
        <Outlet />
      </main>
    </div>
  );
}
