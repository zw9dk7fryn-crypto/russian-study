import { cases, sentences, verbs, type CaseEntry, type Verb } from "./data";

export type DrillItem = {
  id: string;
  chapter: number;
  prompt: string;
  answers: string[];
  note?: string;
  /** Russian to read aloud. The expected answer is not included. */
  speak?: string;
  kind: string;
};

const WORD = /^[А-ЯЁа-яё-]+$/;

function russianWords(value: string): string[] | null {
  const cleaned = value.replace(/\([^)]*\)/g, "").trim();
  if (!cleaned) return null;
  const parts = cleaned.split(/\s*,\s*/);
  if (parts.length === 0 || parts.some((part) => !WORD.test(part))) return null;
  return parts;
}

function cellForms(raw: string): { forms: string[]; note?: string } {
  let text = raw.trim();
  const notes: string[] = [];
  const trailing = text.match(/^(.*?)\s*\(([^)]*)\)\s*$/);
  if (trailing && trailing[1].trim()) {
    text = trailing[1].trim();
    notes.push(trailing[2].trim());
  }
  const leading = text.match(/^\(([^)]*)\)\s*(.+)$/);
  if (leading) {
    notes.push(leading[1].trim());
    text = leading[2].trim();
  }
  const forms = text
    .split(/\s*\/\s*/)
    .map((part) => part.trim())
    .filter((part) => WORD.test(part));
  return { forms, note: notes.filter(Boolean).join(" · ") || undefined };
}

function introChapter(entry: CaseEntry): number {
  const chapters = entry.uses.map((use) => use.chapter).filter((n) => n >= 1);
  return chapters.length ? Math.min(...chapters) : 1;
}

const GENDER: Record<string, string> = {
  "m.": "masculine",
  "f.": "feminine",
  "n.": "neuter",
  "pl.": "plural",
};

function paradigmItems(entry: CaseEntry, chapter: number, into: DrillItem[]) {
  const endings = entry.endings;
  for (const group of ["possessives", "pronouns", "demonstratives"] as const) {
    const block = endings[group];
    if (!block || typeof block !== "object" || Array.isArray(block)) continue;
    for (const [key, value] of Object.entries(block as Record<string, unknown>)) {
      if (key === "order" || key === "invariable") continue;
      // Possessives and demonstratives store m/f/n/pl paradigms.
      // Pronoun arrays are just lists of dictionary forms ("я", "ты"…), not a paradigm.
      if (group !== "pronouns" && Array.isArray(value) && value.every((cell) => typeof cell === "string")) {
        const order = String((block as { order?: unknown }).order ?? "m., f., n., pl.")
          .split(",")
          .map((part) => part.trim());
        value.forEach((cell, index) => {
          const parsed = cellForms(String(cell));
          if (!parsed.forms.length || parsed.forms.length > 2) return;
          const slot = GENDER[order[index]] ?? order[index] ?? String(index + 1);
          into.push({
            id: `${entry.case}-${group}-${key}-${index}`,
            chapter,
            kind: group,
            prompt: `${entry.case}, ${slot}: ${key}`,
            answers: parsed.forms,
            note: parsed.note,
            speak: WORD.test(key) ? key : undefined,
          });
        });
        continue;
      }
      if (typeof value === "string") {
        const parsed = cellForms(value);
        if (parsed.forms.length === 1 || parsed.forms.length === 2) {
          const speak = russianWords(key)?.[0] ?? (WORD.test(key) ? key : undefined);
          into.push({
            id: `${entry.case}-${group}-${key}`,
            chapter,
            kind: group,
            prompt: `${entry.case} of ${key}`,
            answers: parsed.forms,
            note: parsed.note,
            speak,
          });
        }
      }
    }
  }
}

function walkArrows(value: unknown, entry: CaseEntry, chapter: number, into: DrillItem[]) {
  if (typeof value === "string") {
    const re = /([А-ЯЁа-яё]{2,})\s*→\s*(?:(в|на|о|об|обо)\s+)?([А-ЯЁа-яё]{2,})/g;
    let match: RegExpExecArray | null;
    while ((match = re.exec(value))) {
      const from = match[1];
      const prep = match[2];
      const to = match[3];
      into.push({
        id: `arrow-${entry.case}-${from}-${to}-${into.length}`,
        chapter,
        kind: "noun",
        prompt: `${entry.case} of ${from}`,
        answers: [to],
        note: prep ? `Textbook example: ${prep} ${to}` : "Example printed in the endings table",
        speak: from,
      });
    }
    return;
  }
  if (Array.isArray(value)) {
    value.forEach((item) => walkArrows(item, entry, chapter, into));
    return;
  }
  if (value && typeof value === "object") {
    for (const [key, child] of Object.entries(value as Record<string, unknown>)) {
      if (typeof child === "string") {
        const sources = russianWords(key);
        const targets = russianWords(child);
        if (sources && targets && sources.length === targets.length && sources.length > 1) {
          sources.forEach((source, index) => {
            into.push({
              id: `pair-${entry.case}-${source}-${targets[index]}`,
              chapter,
              kind: "noun",
              prompt: `${entry.case} of ${source}`,
              answers: [targets[index]],
              note: "Listed as a set in the endings table",
              speak: source,
            });
          });
        }
      }
      walkArrows(child, entry, chapter, into);
    }
  }
}

function sentenceEndingItems(): DrillItem[] {
  return sentences
    .filter((item) => item.type === "ending")
    .map((item) => ({
      id: `sent-${item.id}`,
      chapter: item.chapter,
      kind: "exercise",
      prompt: item.prompt,
      answers: [item.answer],
      note: item.note,
      speak: item.prompt.match(/[А-Яа-яЁё][А-Яа-яЁё-]*/)?.[0],
    }));
}

export function caseDrillItems(): DrillItem[] {
  const items: DrillItem[] = [];
  for (const entry of cases) {
    const chapter = introChapter(entry);
    paradigmItems(entry, chapter, items);
    walkArrows(entry.endings, entry, chapter, items);
  }
  items.push(...sentenceEndingItems());
  const seen = new Set<string>();
  return items.filter((item) => {
    const key = `${item.chapter}|${item.prompt}|${item.answers.join("~")}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return item.answers.length > 0;
  });
}

function pushForms(
  into: DrillItem[],
  verb: Verb,
  forms: Record<string, string> | undefined,
  label: string,
  note: string | undefined,
  chapter: number,
) {
  if (!forms) return;
  for (const [person, form] of Object.entries(forms)) {
    if (!form) continue;
    into.push({
      id: `${verb.infinitive}-${label}-${person}`,
      chapter,
      kind: label,
      prompt: `${verb.infinitive} · ${label} · ${person}`,
      answers: [form],
      note,
      speak: verb.infinitive,
    });
  }
}

export function verbDrillItems(): DrillItem[] {
  const items: DrillItem[] = [];
  for (const verb of verbs) {
    const chapter = verb.chapterIntroduced || verb.chapters[0] || 1;
    pushForms(items, verb, verb.present, "present", verb.presentNote, chapter);
    pushForms(items, verb, verb.past, "past", verb.pastNote, chapter);
    pushForms(items, verb, verb.future, "future", verb.futureNote, chapter);
    if (verb.aspect?.future) {
      const who = verb.aspect.perfective ? `${verb.aspect.perfective} (perfective)` : "perfective";
      pushForms(items, verb, verb.aspect.future, `future of ${who}`, verb.aspect.futureNote, Math.max(chapter, 7));
    }
    if (verb.aspect?.past && verb.aspect.perfective) {
      pushForms(
        items,
        verb,
        verb.aspect.past,
        `past of ${verb.aspect.perfective}`,
        verb.aspect.pastNote,
        Math.max(chapter, 7),
      );
    }
  }
  return items;
}

export function patternChapters(value: unknown): number[] | null {
  if (!value || typeof value !== "object") return null;
  const row = value as Record<string, unknown>;
  if (typeof row.chapter === "number") return [row.chapter];
  if (Array.isArray(row.chapter) && row.chapter.every((n) => typeof n === "number")) {
    return row.chapter as number[];
  }
  if (Array.isArray(row.sections)) {
    const found = row.sections
      .map((section) => Number(String(section).split(".")[0]))
      .filter((n) => Number.isFinite(n) && n >= 1);
    return found.length ? [...new Set(found)] : null;
  }
  return null;
}
