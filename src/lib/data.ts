import vocabRaw from "../data/vocab.json";
import grammarRaw from "../data/grammar.json";
import casesRaw from "../data/cases.json";
import verbsRaw from "../data/verbs.json";
import sentencesRaw from "../data/sentences.json";

/**
 * The JSON was extracted from scans and course keys, so records don't share
 * one shape. Loaders below keep every field that is present and fill only
 * the gaps the types need (missing gender, optional notes, verb tenses that
 * some entries don't have, endings stored as a string or an object).
 */

export type Vocab = {
  id: string;
  russian: string;
  english: string;
  chapter: number;
  partOfSpeech: string;
  topic?: string;
  gender?: string;
  genderSource?: string;
  notes?: string;
};

export type Example = { ru: string; en: string };

export type GrammarSection = {
  chapter: number;
  section: string;
  /** Unique path segment. Two boxes in the book are both numbered 7.12. */
  slug: string;
  title: string;
  explanation: string;
  tables: string;
  examples: Example[];
  note?: string;
};

export type Sentence = {
  id: number;
  chapter: number;
  type: "translate" | "fill-in" | "ending" | "conjugation" | "example" | string;
  prompt: string;
  answer: string;
  source?: string;
  exercise?: string;
  note?: string;
};

export type Forms = Record<string, string>;

export type Aspect = {
  perfective: string | null;
  note?: string;
  future?: Forms;
  futureNote?: string;
  past?: Forms;
  pastNote?: string;
};

export type Verb = {
  infinitive: string;
  english: string;
  chapterIntroduced: number;
  chapters: number[];
  conjugationType?: string;
  present?: Forms;
  presentNote?: string;
  past?: Forms;
  pastNote?: string;
  future?: Forms;
  futureNote?: string;
  aspect?: Aspect;
  bookNotes?: string;
};

export type CaseUse = {
  use: string;
  chapter: number;
  section: string;
  examples: Example[];
};

export type CaseEntry = {
  case: string;
  russianName: string;
  asks: string;
  uses: CaseUse[];
  triggers: string[];
  endings: Record<string, unknown>;
  notes?: string;
};

function str(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  const trimmed = value.trim();
  return trimmed ? trimmed : undefined;
}

function num(value: unknown, fallback = 0): number {
  const n = typeof value === "number" ? value : Number(value);
  return Number.isFinite(n) ? n : fallback;
}

function forms(value: unknown): Forms | undefined {
  if (!value || typeof value !== "object" || Array.isArray(value)) return undefined;
  const out: Forms = {};
  for (const [key, cell] of Object.entries(value as Record<string, unknown>)) {
    const text = str(cell);
    if (text) out[key] = text;
  }
  return Object.keys(out).length ? out : undefined;
}

function examples(value: unknown): Example[] {
  if (!Array.isArray(value)) return [];
  const out: Example[] = [];
  for (const item of value) {
    if (!item || typeof item !== "object") continue;
    const row = item as Record<string, unknown>;
    const ru = str(row.ru) ?? str(row.russian) ?? "";
    const en = str(row.en) ?? str(row.english) ?? "";
    if (ru || en) out.push({ ru, en });
  }
  return out;
}

function loadVocab(raw: unknown[]): Vocab[] {
  return raw.map((item, index) => {
    const row = (item ?? {}) as Record<string, unknown>;
    return {
      id: str(row.id) ?? `vocab-${index}`,
      russian: str(row.russian) ?? "",
      english: str(row.english) ?? "",
      chapter: num(row.chapter),
      partOfSpeech: str(row.part_of_speech) ?? "other",
      topic: str(row.topic),
      gender: str(row.gender),
      genderSource: str(row.gender_source),
      notes: str(row.notes),
    };
  }).filter((row) => row.russian && row.english && row.chapter >= 1);
}

function loadGrammar(raw: unknown[]): GrammarSection[] {
  const rows = raw.map((item) => {
    const row = (item ?? {}) as Record<string, unknown>;
    return {
      chapter: num(row.chapter),
      section: str(row.section) ?? "",
      title: str(row.title) ?? "",
      explanation: typeof row.explanation === "string" ? row.explanation : "",
      tables: typeof row.tables === "string" ? row.tables : "",
      examples: examples(row.examples),
      note: str(row.note),
    };
  }).filter((row) => row.section && row.title);
  const tallies = new Map<string, number>();
  for (const row of rows) tallies.set(row.section, (tallies.get(row.section) ?? 0) + 1);
  const seen = new Map<string, number>();
  return rows.map((row) => {
    const index = (seen.get(row.section) ?? 0) + 1;
    seen.set(row.section, index);
    const slug = (tallies.get(row.section) ?? 1) > 1 ? `${row.section}-${index}` : row.section;
    return { ...row, slug };
  });
}

function loadSentences(raw: unknown[]): Sentence[] {
  return raw.map((item, index) => {
    const row = (item ?? {}) as Record<string, unknown>;
    let prompt = str(row.prompt) ?? "";
    let answer = str(row.answer) ?? "";
    // One quiz row stored the English prompt and the Russian key together in `answer`.
    if (!prompt && answer.includes("--")) {
      const [left, right] = answer.split(/\s*--\s*/);
      if (left && right && /[A-Za-z]/.test(left) && /[А-Яа-яЁё]/.test(right)) {
        prompt = left.trim();
        answer = right.trim();
      }
    }
    return {
      id: num(row.id, index + 1),
      chapter: num(row.chapter),
      type: str(row.type) ?? "example",
      prompt,
      answer,
      source: str(row.source),
      exercise: str(row.exercise),
      note: str(row.note),
    };
  }).filter((row) => row.prompt && row.answer);
}

function loadAspect(value: unknown): Aspect | undefined {
  if (!value || typeof value !== "object" || Array.isArray(value)) return undefined;
  const row = value as Record<string, unknown>;
  const perfective =
    typeof row.perfective === "string" ? row.perfective : row.perfective === null ? null : null;
  const aspect: Aspect = {
    perfective,
    note: str(row.note),
    future: forms(row.future),
    futureNote: str(row.future_note),
    past: forms(row.past),
    pastNote: str(row.past_note),
  };
  if (!aspect.note && !aspect.future && !aspect.past && aspect.perfective === null && !("perfective" in row)) {
    return undefined;
  }
  return aspect;
}

function loadVerbs(raw: unknown): Verb[] {
  const list = Array.isArray(raw)
    ? raw
    : raw && typeof raw === "object" && Array.isArray((raw as { verbs?: unknown }).verbs)
      ? ((raw as { verbs: unknown[] }).verbs)
      : [];
  return list.map((item) => {
    const row = (item ?? {}) as Record<string, unknown>;
    const introduced = num(row.chapter_introduced);
    const chapters = Array.isArray(row.chapters)
      ? row.chapters.map((n) => num(n)).filter((n) => n >= 1)
      : [];
    return {
      infinitive: str(row.infinitive) ?? "",
      english: str(row.english) ?? "",
      chapterIntroduced: introduced,
      chapters: chapters.length ? chapters : introduced ? [introduced] : [],
      conjugationType: str(row.conjugation_type),
      present: forms(row.present),
      presentNote: str(row.present_note),
      past: forms(row.past),
      pastNote: str(row.past_note),
      future: forms(row.future),
      futureNote: str(row.future_note),
      aspect: loadAspect(row.aspect),
      bookNotes: str(row.book_notes),
    };
  }).filter((row) => row.infinitive);
}

function loadCases(raw: unknown): { cases: CaseEntry[]; summary: Record<string, string>; totalNote?: string } {
  const root = (raw ?? {}) as Record<string, unknown>;
  const list = Array.isArray(root.cases) ? root.cases : [];
  const cases: CaseEntry[] = list.map((item) => {
    const row = (item ?? {}) as Record<string, unknown>;
    const usesRaw = Array.isArray(row.uses) ? row.uses : [];
    const uses: CaseUse[] = usesRaw.map((use) => {
      const u = (use ?? {}) as Record<string, unknown>;
      return {
        use: str(u.use) ?? "",
        chapter: num(u.chapter),
        section: str(u.section) ?? "",
        examples: examples(u.examples),
      };
    }).filter((use) => use.use);
    const triggers = Array.isArray(row.prepositions_and_triggers)
      ? row.prepositions_and_triggers.map((t) => str(t)).filter((t): t is string => Boolean(t))
      : [];
    const endings =
      row.endings && typeof row.endings === "object" && !Array.isArray(row.endings)
        ? (row.endings as Record<string, unknown>)
        : {};
    return {
      case: str(row.case) ?? "Case",
      russianName: str(row.russian_name) ?? "",
      asks: str(row.asks) ?? "",
      uses,
      triggers,
      endings,
      notes: str(row.notes),
    };
  });
  const summary: Record<string, string> = {};
  if (root.summary_table && typeof root.summary_table === "object") {
    for (const [key, value] of Object.entries(root.summary_table as Record<string, unknown>)) {
      const text = str(value);
      if (text) summary[key] = text;
    }
  }
  return { cases, summary, totalNote: str(root.case_total_note) };
}

const verbFile = verbsRaw as { verbs?: unknown; patterns?: unknown };
const caseFile = loadCases(casesRaw);

export const vocab: Vocab[] = loadVocab(vocabRaw as unknown[]);
export const grammar: GrammarSection[] = loadGrammar(grammarRaw as unknown[]);
export const sentences: Sentence[] = loadSentences(sentencesRaw as unknown[]);
export const verbs: Verb[] = loadVerbs(verbFile);
export const patterns: Record<string, unknown> =
  verbFile.patterns && typeof verbFile.patterns === "object"
    ? (verbFile.patterns as Record<string, unknown>)
    : {};
export const cases: CaseEntry[] = caseFile.cases;
export const caseSummary: Record<string, string> = caseFile.summary;
export const caseTotalNote: string | undefined = caseFile.totalNote;

export const CHAPTERS = [1, 2, 3, 4, 5, 6, 7] as const;

export function inChapters(chapter: number, selected: readonly number[]): boolean {
  if (selected.length === 0) return false;
  return selected.includes(chapter);
}

export function chapterLabel(selected: readonly number[]): string {
  if (selected.length === 0) return "no chapters";
  if (selected.length === CHAPTERS.length) return "chapters 1–7";
  const sorted = [...selected].sort((a, b) => a - b);
  return `chapter${sorted.length > 1 ? "s" : ""} ${sorted.join(", ")}`;
}
