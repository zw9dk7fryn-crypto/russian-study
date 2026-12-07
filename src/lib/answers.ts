import { transliterate } from "./translit";

/** Stress marks and the diaeresis that NFD pulls out of ё. Breve on й stays. */
const STRIP = /[\u0300\u0301\u0308\u0483\u00B4\u02C8\u02CA]/g;

export function fold(s: string): string {
  return s
    .normalize("NFD")
    .replace(STRIP, "")
    .normalize("NFC")
    .replace(/ё/gi, "е")
    .toLowerCase()
    .replace(/[«»“”„"]/g, "")
    .replace(/[–—]/g, "-")
    .replace(/[()]/g, "")
    .replace(/[.!?,;:[\]/]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function looseKeys(s: string): string[] {
  const f = fold(s);
  if (!f) return [];
  const noHyphen = f.replace(/-/g, "");
  const spaced = f.replace(/-/g, " ").replace(/\s+/g, " ").trim();
  return [...new Set([f, noHyphen, spaced])];
}

/** Optional parentheticals, both "(что)" and "читал(а)" / "(микро)район". */
function expandParens(input: string, limit = 24): string[] {
  const out: string[] = [];
  const walk = (s: string) => {
    if (out.length >= limit) return;
    const m = s.match(/\(([^)]*)\)/);
    if (!m || m.index === undefined) {
      out.push(s);
      return;
    }
    const before = s.slice(0, m.index);
    const after = s.slice(m.index + m[0].length);
    walk(before + m[1] + after);
    walk(`${before} ${after}`.replace(/\s+/g, " "));
  };
  walk(input);
  return out;
}

function addFolded(set: Set<string>, raw: string) {
  for (const key of looseKeys(raw)) set.add(key);
}

/**
 * Accepted forms of a textbook answer.
 * ` | ` joins required parts. ` OR ` and ` / ` separate alternatives.
 * Text in parentheses is optional.
 */
export function answerVariants(answer: string): string[] {
  const set = new Set<string>();
  for (const expansion of expandParens(answer)) {
    addFolded(set, expansion);
    const lines = expansion.split(/\s+\|\s+/);
    const options = lines.map((line) => {
      const alts = line
        .split(/\s+OR\s+|\s+\/\s+/)
        .map((part) => part.trim())
        .filter(Boolean);
      return alts.length ? alts : [line.trim()];
    });
    const combos: string[][] = [[]];
    for (const alts of options) {
      const next: string[][] = [];
      for (const combo of combos) {
        for (const alt of alts) {
          if (next.length >= 32) break;
          next.push([...combo, alt]);
        }
      }
      combos.splice(0, combos.length, ...next);
    }
    for (const combo of combos) addFolded(set, combo.join(" "));
  }
  return [...set];
}

export function matchesAnswer(input: string, answer: string, translit = false): boolean {
  const accepted = new Set(answerVariants(answer));
  const tries = [input];
  if (translit && /[a-z]/i.test(input)) tries.push(transliterate(input));
  return tries.some((tryText) => looseKeys(tryText).some((key) => accepted.has(key)));
}

/** English glosses: full string, or any ";" / numbered sense. */
export function glossVariants(gloss: string): string[] {
  const set = new Set<string>();
  addFolded(set, gloss);
  const parts = gloss.split(/\s*;\s*|\s+(?=\d+\.\s)/);
  for (const part of parts) {
    const cleaned = part.replace(/^\d+\.\s*/, "").trim();
    if (cleaned.length >= 2) addFolded(set, cleaned);
  }
  return [...set];
}

export function matchesGloss(input: string, gloss: string): boolean {
  const accepted = new Set(glossVariants(gloss));
  return looseKeys(input).some((key) => accepted.has(key));
}

export function hasCyrillic(s: string): boolean {
  return /[А-Яа-яЁё]/.test(s);
}

export function shuffle<T>(items: readonly T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function noteTone(text: string): "caution" | "quiet" {
  if (
    /infer|partial|unreadable|not legible|ocr|key error|do not teach|verify|no answer|filled in|not in the book|typo|normalized|flagged/i.test(
      text,
    )
  ) {
    return "caution";
  }
  return "quiet";
}
