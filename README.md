# Начало — study desk (Book I, chapters 1–7)

A small static site for Georgetown RUSS-1011. It holds the vocabulary, grammar, cases, verbs, and sentences extracted from *Начало* Book I and the course keys. It does not add words, rules, or sentences from anywhere else.

Stress marks are not in the data (the textbook scans did not keep them). Where a source note says a section was inferred, a table is partial, or a quiz key was corrected, that note is shown on the card.

## Run it

```bash
npm install
npm run dev
```

Open the URL Vite prints (usually http://localhost:5173).

Check the answer-matching rules and that the JSON still loads:

```bash
npm run check
```

Production build:

```bash
npm run build
npm run preview
```

The site is a client-side app. `npm run build` writes `dist/`. Upload that folder to any static host. Routes use a hash (`/#/vocab`), and asset paths are relative, so GitHub Pages, Netlify, Cloudflare Pages, and an S3 bucket all work without a rewrite rule.

## What’s in the app

The chapter chips in the header apply everywhere. Any combination of chapters 1–7; all of them start on. Progress (known words, sentence grades, quiz scores) is stored in `localStorage` under `nachalo-progress-v1`. There is no account and no server.

- **Vocabulary** — searchable list, flashcards (Russian → English and English → Russian, flip, knew it / missed it, reshuffle, missed only), multiple choice and typed tests.
- **Typed Russian** — ё and е match, stress marks are ignored, and every Russian answer box has an on-screen phonetic (YaWERT) keyboard. Phonetic typing maps the same layout from a physical QWERTY keyboard (Alt+E for ё). Latin digraphs (`ya`, `zh`, `shch`) still match typed answers.
- **Grammar** — each textbook section, with its explanation, tables, and examples.
- **Cases** — “which case when,” the endings tables, and a drill built only from forms written in those tables or in the ending exercises.
- **Verbs** — conjugation tables and a drill of the forms in the file.
- **Sentences** — practice for translate / fill-in / ending / conjugation items (show the key, then grade yourself) and a browsable example list.
- **Audio** — a speaker button on Russian words and sentences uses the browser Web Speech API (`ru-RU`). If the browser has no speech API, or no Russian voice, the button stays but playback may be silent.

## Deploy

1. `npm run build`
2. Publish the `dist/` directory.

Examples:

- **GitHub Pages:** push the repo, enable Pages, and set the build output to `dist` (or commit `dist` on a `gh-pages` branch). Hash routing means the project site and the user site both work.
- **Netlify / Cloudflare Pages:** build command `npm run build`, publish directory `dist`.

## Data

`src/data/*.json` is the source of truth. The loaders in `src/lib/data.ts` only smooth out shape differences in the extract (a vocab entry with no gender, a verb with no present tense, case endings stored as a string or a table). They do not fill in missing grammatical forms.

`COVERAGE.md` is the extraction log: what was unreadable, which section numbers were inferred, and the course-schedule dates shown on the home page.

The textbook is copyrighted by its publisher. This site is a personal study aid built from the student’s own course materials.
