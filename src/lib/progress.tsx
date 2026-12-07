import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { CHAPTERS } from "./data";

const KEY = "nachalo-progress-v1";

export type Grade = "known" | "unknown";
export type SelfGrade = "got" | "missed";
export type StatKey = "vocabTests" | "caseDrill" | "verbDrill";

type Stat = { correct: number; total: number };

export type Progress = {
  chapters: number[];
  vocab: Record<string, Grade>;
  sentences: Record<number, SelfGrade>;
  stats: Record<StatKey, Stat>;
};

type Store = {
  progress: Progress;
  chapters: number[];
  toggleChapter: (chapter: number) => void;
  setAllChapters: () => void;
  setVocab: (id: string, grade: Grade) => void;
  setSentence: (id: number, grade: SelfGrade) => void;
  addStat: (key: StatKey, correct: boolean) => void;
  reset: () => void;
};

const ProgressContext = createContext<Store | null>(null);

function emptyStat(): Stat {
  return { correct: 0, total: 0 };
}

function blank(): Progress {
  return {
    chapters: [...CHAPTERS],
    vocab: {},
    sentences: {},
    stats: {
      vocabTests: emptyStat(),
      caseDrill: emptyStat(),
      verbDrill: emptyStat(),
    },
  };
}

function asStat(value: unknown, fallback: Stat): Stat {
  if (!value || typeof value !== "object") return fallback;
  const row = value as Partial<Stat>;
  return {
    correct: typeof row.correct === "number" ? row.correct : 0,
    total: typeof row.total === "number" ? row.total : 0,
  };
}

function load(): Progress {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return blank();
    const parsed = JSON.parse(raw) as Partial<Progress>;
    const base = blank();
    const chapters = Array.isArray(parsed.chapters)
      ? [...new Set(parsed.chapters.map(Number).filter((n) => (CHAPTERS as readonly number[]).includes(n)))].sort(
          (a, b) => a - b,
        )
      : base.chapters;
    const vocab: Progress["vocab"] = {};
    if (parsed.vocab && typeof parsed.vocab === "object") {
      for (const [id, grade] of Object.entries(parsed.vocab)) {
        if (grade === "known" || grade === "unknown") vocab[id] = grade;
      }
    }
    const sentences: Progress["sentences"] = {};
    if (parsed.sentences && typeof parsed.sentences === "object") {
      for (const [id, grade] of Object.entries(parsed.sentences)) {
        if (grade === "got" || grade === "missed") sentences[Number(id)] = grade;
      }
    }
    return {
      chapters,
      vocab,
      sentences,
      stats: {
        vocabTests: asStat(parsed.stats?.vocabTests, base.stats.vocabTests),
        caseDrill: asStat(parsed.stats?.caseDrill, base.stats.caseDrill),
        verbDrill: asStat(parsed.stats?.verbDrill, base.stats.verbDrill),
      },
    };
  } catch {
    return blank();
  }
}

export function ProgressProvider({ children }: { children: ReactNode }) {
  const [progress, setProgress] = useState<Progress>(load);

  useEffect(() => {
    localStorage.setItem(KEY, JSON.stringify(progress));
  }, [progress]);

  const store: Store = {
    progress,
    chapters: progress.chapters,
    toggleChapter: (chapter) =>
      setProgress((prev) => {
        const has = prev.chapters.includes(chapter);
        const chapters = has
          ? prev.chapters.filter((item) => item !== chapter)
          : [...prev.chapters, chapter].sort((a, b) => a - b);
        return { ...prev, chapters };
      }),
    setAllChapters: () => setProgress((prev) => ({ ...prev, chapters: [...CHAPTERS] })),
    setVocab: (id, grade) =>
      setProgress((prev) => ({ ...prev, vocab: { ...prev.vocab, [id]: grade } })),
    setSentence: (id, grade) =>
      setProgress((prev) => ({ ...prev, sentences: { ...prev.sentences, [id]: grade } })),
    addStat: (key, correct) =>
      setProgress((prev) => ({
        ...prev,
        stats: {
          ...prev.stats,
          [key]: {
            correct: prev.stats[key].correct + (correct ? 1 : 0),
            total: prev.stats[key].total + 1,
          },
        },
      })),
    reset: () => setProgress(blank()),
  };

  return <ProgressContext.Provider value={store}>{children}</ProgressContext.Provider>;
}

export function useProgress(): Store {
  const store = useContext(ProgressContext);
  if (!store) throw new Error("useProgress must be used inside ProgressProvider");
  return store;
}
