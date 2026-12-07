/**
 * Student-style Latin → Cyrillic. Longest match wins.
 * ya yo yu ye zh kh ts ch sh shch eh; ' soft sign; " hard sign;
 * y after a vowel at the end of a word → й, otherwise ы.
 * In live mode a trailing prefix of a digraph (s, z, y, …) stays Latin
 * until the next letter decides it.
 */

const DIGRAPHS: [string, string][] = [
  ["shch", "щ"],
  ["yo", "ё"],
  ["jo", "ё"],
  ["zh", "ж"],
  ["kh", "х"],
  ["ts", "ц"],
  ["ch", "ч"],
  ["sh", "ш"],
  ["yu", "ю"],
  ["ju", "ю"],
  ["ya", "я"],
  ["ja", "я"],
  ["ye", "е"],
  ["eh", "э"],
];

const SINGLE: Record<string, string> = {
  a: "а",
  b: "б",
  v: "в",
  g: "г",
  d: "д",
  e: "е",
  z: "з",
  i: "и",
  j: "й",
  k: "к",
  l: "л",
  m: "м",
  n: "н",
  o: "о",
  p: "п",
  r: "р",
  s: "с",
  t: "т",
  u: "у",
  f: "ф",
  h: "х",
  x: "х",
  y: "ы",
  "'": "ь",
  "`": "ь",
};

function applyCase(sourceFirst: string, cyr: string): string {
  if (sourceFirst !== sourceFirst.toLowerCase()) {
    return cyr.charAt(0).toUpperCase() + cyr.slice(1);
  }
  return cyr;
}

function isHold(rest: string): boolean {
  if (!/^[a-z']+$/i.test(rest)) return false;
  const low = rest.toLowerCase();
  return DIGRAPHS.some(([key]) => key.startsWith(low) && key.length > low.length);
}

export function transliterate(input: string, live = false): string {
  let i = 0;
  let out = "";
  const s = input;
  while (i < s.length) {
    const rest = s.slice(i);
    const low = rest.toLowerCase();
    let digraph: [string, string] | undefined;
    for (const pair of DIGRAPHS) {
      if (low.startsWith(pair[0])) {
        digraph = pair;
        break;
      }
    }
    if (digraph) {
      out += applyCase(s[i], digraph[1]);
      i += digraph[0].length;
      continue;
    }
    if (live && isHold(rest)) {
      out += rest;
      break;
    }
    const ch = s[i];
    const l = ch.toLowerCase();
    if (l === '"') {
      out += "ъ";
      i += 1;
      continue;
    }
    if (l === "y") {
      const prev = i > 0 ? s[i - 1].toLowerCase() : "";
      const next = i + 1 < s.length ? s[i + 1] : "";
      const prevVowel = "aeiouy".includes(prev);
      const nextIsLetter = /[a-z]/i.test(next);
      if (prevVowel && !nextIsLetter) {
        out += applyCase(ch, "й");
        i += 1;
        continue;
      }
    }
    const mapped = SINGLE[l];
    if (mapped) {
      out += applyCase(ch, mapped);
      i += 1;
      continue;
    }
    out += ch;
    i += 1;
  }
  return out;
}

export const TRANSLIT_HINT =
  "Phonetic keys, same as the on-screen layout: Q я, W ш, V ж, ] в, [ ю, \\ э, ` щ, - ь, = ъ, Alt+E ё.";

/**
 * Mac-style YaWERT letter keys, with the requested sound positions
 * (ш on W, ж on V). в sits on ], the extra key Mac's phonetic layout
 * uses for the other of that pair. ю щ э ь ъ ё use the usual extra keys:
 * [ ю, ` щ, \ э, - ь, = ъ, Alt+E ё.
 */
export const PHONETIC_BY_CODE: Record<string, string> = {
  Backquote: "щ",
  Minus: "ь",
  Equal: "ъ",
  KeyQ: "я",
  KeyW: "ш",
  KeyE: "е",
  KeyR: "р",
  KeyT: "т",
  KeyY: "ы",
  KeyU: "у",
  KeyI: "и",
  KeyO: "о",
  KeyP: "п",
  BracketLeft: "ю",
  BracketRight: "в",
  KeyA: "а",
  KeyS: "с",
  KeyD: "д",
  KeyF: "ф",
  KeyG: "г",
  KeyH: "ч",
  KeyJ: "й",
  KeyK: "к",
  KeyL: "л",
  KeyZ: "з",
  KeyX: "х",
  KeyC: "ц",
  KeyV: "ж",
  KeyB: "б",
  KeyN: "н",
  KeyM: "м",
  Backslash: "э",
};

export function phoneticFromCode(code: string, shift = false): string | null {
  const base = PHONETIC_BY_CODE[code];
  if (!base) return null;
  return shift ? base.toLocaleUpperCase("ru") : base;
}
