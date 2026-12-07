# Начало Book I (2nd ed.) — Ch. 1–7 data extraction: coverage and quality log

Source: Ball's scanned textbook PDFs (/workspace/study/nachalo/, image-only spreads, OCR'd with Tesseract rus+eng), the course schedules 1–5, and the course handouts/quiz keys (docs in /workspace/study/nachalo-work/docs/). Nothing was added from outside these sources; items that could not be read reliably were omitted or flagged below.

## Files (in /workspace/study/nachalo-data/)
| File | Content | Count |
|---|---|---|
| vocab.json | `{id, russian, english, chapter, part_of_speech, topic, gender, gender_source, notes}` | 939 entries (ch1 150, ch2 115, ch3 125, ch4 131, ch5 129, ch6 143, ch7 146) |
| grammar.json | `{chapter, section, title, explanation (md), tables (md), examples [{ru,en}], note?}` | 125 sections (ch1 24, ch2 15, ch3 15, ch4 21, ch5 17, ch6 14, ch7 19) |
| cases.json | 5 cases (Nominative, Accusative, Genitive, Prepositional, Dative): uses (with chapter/section/examples), triggers, endings for nouns/adjectives/possessives/pronouns | 5 |
| verbs.json | 77 verbs (present, past, aspect pair/future) + `patterns` (conjugation types, past, imperative, future, aspect, motion verbs) | 77 |
| sentences.json | `{id, chapter, type, prompt, answer, source, exercise?, note?}`; types: translate, fill-in, ending, conjugation, example | 558 (331 from quiz/review keys + 227 textbook `example` pairs) |

Sentence items by chapter: ch1 54, ch2 27, ch3 215, ch4 65, ch5 66, ch6 86, ch7 45 (ch7: textbook examples only — no quiz key was provided for chapter 7).

## Section coverage (schedule list vs. what is in grammar.json)
All sections named in the schedules are in grammar.json except the following, which are absent or reduced:
- **1.5** (Group B letters), **1.14**, **1.20** (asking a question), **1.25** (consonant palatalization): not summarized (pronunciation drills / text not readable). **1.28** is my label for the unnumbered "Word study: days and months" box.
- **7.8**: not named in the schedule and no heading found in the book; not included.
- **2.11, 2.15, 3.15, 4.21**: 2.11 is an intonation (audio) section; 2.15, 3.15 and 4.21 are my labels for end-of-part summary material (Это надо знать, или-intonation, case-uses table).
- Sections with **partial** text (explanation built from tables/vocabulary/checklist only; see each entry's `note`): 3.11, 3.13, 4.8, 5.2, 5.10, 7.2, 7.7, 7.18.
- Section numbers **inferred from sequence** (heading unreadable): 4.13, 4.14, 4.16, 5.12 (the dash), 7.12 (пора box, labelled 7.12).

## Known problems in the sources (logged, not silently fixed)
- Textbook pages are scans with **no text layer**. OCR does not preserve stress marks (they appear as ё/б/й artefacts), so no `stressed` field exists. Stress is not in any file.
- The R–E glossary scan cuts off the first letter of entries on left-hand pages, so the glossary cross-check of vocab chapters was only partial (403 of 460 matchable headwords agree on chapter; the disagreements are homographs, re-introduced words or OCR noise).
- Workbook PDFs (1-1 … 1-7) have a garbage text layer (Cyrillic read as Latin letters) and no keys; they were not used.
- Vocabulary list part numbers "(1)–(4v)" were dropped ("v" = video part).
- Gender is null for ь-nouns the book did not mark, for plural-only nouns, and for US/Chicago-type proper names.
- Verb entry "попадать куда … to end up calling (some place)" — gloss kept as printed by OCR.
- The "быть" footnote in the ch4 vocabulary list was unreadable.
- verbs.json: forms of он/она, мы, вы were filled by the book's standard pattern when only я/ты/они are listed; perfective futures of prefix pairs (напишу, прочитаю …) follow 7.11; past forms follow 4.14; all marked with `*_note` fields. The past of идти (шёл) and the past of есть (ел) are not in the book text read, so they are omitted.
- cases.json: noun endings follow the course handout "Noun Case Endings"; adjective endings follow "Adjectival Endings". Plural declension (other than Nominative, and some adjective plurals from the handout) is not taught in Ch. 1–7, so it is not given. The Instrumental case is not covered through Ch. 7 (the book only says there are six cases).

### Typos / errors found in course materials
- Handout "Noun Case Endings": Prepositional example "станциии" (typo for станции). The Dative -ия row is written "-я / +и" (станция → станции), which is correct but looks inconsistent with the other rows.
- Ch.1 Review key: "Сегондя" → corrected to **Сегодня** (note in sentences.json).
- Ch.2 key: "профессорА" (capital А marks stress) normalized to профессора.
- Review Ch.4 key: #6 "врачА" normalized to врача; **#19 key is wrong**: "Марина любит магазин электроники" for "works in an electronics store" (should be works, e.g. работает в магазине электроники) — kept as printed and flagged; #7 key adds a stray alternative "на нём".
- Review for Ch.2 Quiz, Part I (plural of окно, письмо, платье, упражнение, такси) has **no answer key**; answers were supplied from rule 2.3 and flagged (такси: indeclinable, flagged for verification).
- Quiz 5 key #5: the Russian for the second English sentence is missing.
- OCR of examples: all Russian example sentences in grammar.json were checked word-by-word against the OCR text of the book/docs (all words found); sentences were re-typed by hand to remove OCR errors, but a few phrases are re-assembled from table fragments and may differ slightly from the printed example.

## Schedule facts surfaced while reading (for the user)
- Schedule 5: **written final Thursday, Dec 17, 7:00–9:00 PM**; **oral final Friday, Dec 11, in the morning** (schedule says "held on Zoom"; the sign-up document earlier said ICC 307F — conflict, not resolved).
- Final review sessions: Ch.5 on Mon Dec 7, Ch.6 on Tue Dec 8.
