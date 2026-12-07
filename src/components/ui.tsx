import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode, type Ref } from "react";
import { noteTone } from "../lib/answers";
import { speakRussian, useSpeechStatus } from "../lib/speech";
import { PHONETIC_BY_CODE, TRANSLIT_HINT, phoneticFromCode, transliterate } from "../lib/translit";

export function SpeakButton({ text, label }: { text?: string; label?: string }) {
  const { supported, hasRussianVoice } = useSpeechStatus();
  if (!text?.trim()) return null;
  const title = !supported
    ? "This browser has no speech API"
    : hasRussianVoice === false
      ? "No Russian voice is installed. Playback may be silent."
      : "Listen";
  return (
    <button
      type="button"
      className={`icon-btn${hasRussianVoice === false ? " is-muted" : ""}`}
      title={title}
      aria-label={label ?? `Listen: ${text}`}
      onClick={(event) => {
        event.stopPropagation();
        speakRussian(text);
      }}
    >
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path
          fill="currentColor"
          d="M4 9h3.2L12 5.2v13.6L7.2 15H4V9zm10.1.4a4.5 4.5 0 0 1 0 5.2l-1.2-.9a3 3 0 0 0 0-3.4l1.2-.9zm2.4-2.1a7.5 7.5 0 0 1 0 9.4l-1.2-.9a6 6 0 0 0 0-7.6l1.2-.9z"
        />
      </svg>
    </button>
  );
}

export function DataNote({ text }: { text?: string }) {
  if (!text) return null;
  const tone = noteTone(text);
  return <p className={`data-note ${tone}`}>{text}</p>;
}

export function NeedChapters({ show }: { show: boolean }) {
  if (!show) return null;
  return (
    <p className="empty">
      No chapter is selected. Turn at least one chapter back on in the header.
    </p>
  );
}

type KeyCap = { cyr: string; hint: string; code?: string };

const KEY_TOP: KeyCap[] = [
  { cyr: "щ", hint: "`", code: "Backquote" },
  { cyr: "ь", hint: "-", code: "Minus" },
  { cyr: "ъ", hint: "=", code: "Equal" },
];

const KEY_ROWS: KeyCap[][] = [
  [
    { cyr: "я", hint: "q", code: "KeyQ" },
    { cyr: "ш", hint: "w", code: "KeyW" },
    { cyr: "е", hint: "e", code: "KeyE" },
    { cyr: "р", hint: "r", code: "KeyR" },
    { cyr: "т", hint: "t", code: "KeyT" },
    { cyr: "ы", hint: "y", code: "KeyY" },
    { cyr: "у", hint: "u", code: "KeyU" },
    { cyr: "и", hint: "i", code: "KeyI" },
    { cyr: "о", hint: "o", code: "KeyO" },
    { cyr: "п", hint: "p", code: "KeyP" },
    { cyr: "ю", hint: "[", code: "BracketLeft" },
    { cyr: "в", hint: "]", code: "BracketRight" },
  ],
  [
    { cyr: "а", hint: "a", code: "KeyA" },
    { cyr: "с", hint: "s", code: "KeyS" },
    { cyr: "д", hint: "d", code: "KeyD" },
    { cyr: "ф", hint: "f", code: "KeyF" },
    { cyr: "г", hint: "g", code: "KeyG" },
    { cyr: "ч", hint: "h", code: "KeyH" },
    { cyr: "й", hint: "j", code: "KeyJ" },
    { cyr: "к", hint: "k", code: "KeyK" },
    { cyr: "л", hint: "l", code: "KeyL" },
    { cyr: "э", hint: "\\", code: "Backslash" },
  ],
  [
    { cyr: "з", hint: "z", code: "KeyZ" },
    { cyr: "х", hint: "x", code: "KeyX" },
    { cyr: "ц", hint: "c", code: "KeyC" },
    { cyr: "ж", hint: "v", code: "KeyV" },
    { cyr: "б", hint: "b", code: "KeyB" },
    { cyr: "н", hint: "n", code: "KeyN" },
    { cyr: "м", hint: "m", code: "KeyM" },
    { cyr: "ё", hint: "alt e" },
  ],
];

function keyCap(code: string | undefined): string | undefined {
  return code ? PHONETIC_BY_CODE[code] : undefined;
}

export function RussianField({
  value,
  onChange,
  label,
  multiline = false,
  onSubmit,
}: {
  value: string;
  onChange: (value: string) => void;
  label: string;
  multiline?: boolean;
  onSubmit?: () => void;
}) {
  const field = useRef<HTMLInputElement | HTMLTextAreaElement>(null);
  const [keyboard, setKeyboard] = useState(false);
  const [live, setLive] = useState(false);

  function place(next: string, caret: number) {
    onChange(live ? transliterate(next, true) : next);
    requestAnimationFrame(() => {
      const node = field.current;
      node?.focus();
      const pos = Math.min(caret, (node?.value ?? next).length);
      node?.setSelectionRange(pos, pos);
    });
  }

  function insert(text: string) {
    const node = field.current;
    const start = node?.selectionStart ?? value.length;
    const end = node?.selectionEnd ?? value.length;
    place(value.slice(0, start) + text + value.slice(end), start + text.length);
  }

  function backspace() {
    const node = field.current;
    const start = node?.selectionStart ?? value.length;
    const end = node?.selectionEnd ?? value.length;
    if (start !== end) {
      place(value.slice(0, start) + value.slice(end), start);
      return;
    }
    if (start === 0) return;
    place(value.slice(0, start - 1) + value.slice(end), start - 1);
  }

  function phoneticKey(event: KeyboardEvent): string | null {
    if (event.ctrlKey || event.metaKey || event.nativeEvent.isComposing) return null;
    if (event.altKey) {
      if (event.code === "KeyE") return event.shiftKey ? "Ё" : "ё";
      return null;
    }
    return phoneticFromCode(event.code, event.shiftKey);
  }

  function onKeyDown(event: KeyboardEvent) {
    if (event.key === "Enter" && !event.shiftKey && onSubmit) {
      event.preventDefault();
      onSubmit();
      return;
    }
    if (!live) return;
    const next = phoneticKey(event);
    if (!next) return;
    event.preventDefault();
    insert(next);
  }

  const common = {
    value,
    "aria-label": label,
    autoCapitalize: "off" as const,
    autoCorrect: "off" as const,
    spellCheck: false,
    onChange: (event: { target: { value: string } }) =>
      onChange(live ? transliterate(event.target.value, true) : event.target.value),
    onKeyDown,
    onBlur: () => {
      if (live) onChange(transliterate(value, false));
    },
  };

  return (
    <div className="ru-field">
      {multiline ? (
        <textarea {...common} ref={field as Ref<HTMLTextAreaElement>} rows={3} />
      ) : (
        <input {...common} ref={field as Ref<HTMLInputElement>} type="text" enterKeyHint="done" />
      )}
      <div className="ru-tools">
        <button type="button" className={keyboard ? "on" : ""} aria-pressed={keyboard} onClick={() => setKeyboard((v) => !v)}>
          Cyrillic keys
        </button>
        <button type="button" className={live ? "on" : ""} aria-pressed={live} onClick={() => setLive((v) => !v)}>
          Phonetic typing
        </button>
      </div>
      {live && <p className="hint">{TRANSLIT_HINT}</p>}
      {keyboard && (
        <div className="keypad" aria-label="Phonetic Cyrillic keyboard">
          <div className="key-row key-row-top">
            <button type="button" onClick={() => insert(KEY_TOP[0].cyr)}>
              <span className="key-cyr">{KEY_TOP[0].cyr}</span>
              <span className="key-lat">{KEY_TOP[0].hint}</span>
            </button>
            <span className="key-gap" />
            {KEY_TOP.slice(1).map((key) => (
              <button type="button" key={key.cyr} onClick={() => insert(key.cyr)}>
                <span className="key-cyr">{key.cyr}</span>
                <span className="key-lat">{key.hint}</span>
              </button>
            ))}
          </div>
          {KEY_ROWS.map((row) => (
            <div className="key-row" key={row[0].cyr}>
              {row.map((key) => (
                <button type="button" key={key.cyr} onClick={() => insert(keyCap(key.code) ?? key.cyr)}>
                  <span className="key-cyr">{key.cyr}</span>
                  <span className="key-lat">{key.hint}</span>
                </button>
              ))}
            </div>
          ))}
          <div className="key-row">
            <button type="button" className="wide" onClick={() => insert(" ")}>
              space
            </button>
            <button type="button" onClick={backspace} aria-label="Delete">
              ⌫
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export function NestedData({ value }: { value: unknown }) {
  return <div className="nested">{renderValue(value)}</div>;
}

function isSimple(value: unknown): boolean {
  return (
    typeof value === "string" ||
    typeof value === "number" ||
    (Array.isArray(value) && value.every((item) => typeof item === "string" || typeof item === "number"))
  );
}

function showSimple(value: unknown): ReactNode {
  if (Array.isArray(value)) return value.join(" · ");
  return String(value);
}

function renderValue(value: unknown): ReactNode {
  if (value == null || value === "") return <p className="hint">—</p>;
  if (typeof value === "string" || typeof value === "number") return <p>{String(value)}</p>;
  if (Array.isArray(value)) {
    if (value.every((item) => typeof item === "string" || typeof item === "number")) {
      return <p>{value.join(" · ")}</p>;
    }
    return (
      <>
        {value.map((item, index) => (
          <div key={index}>{renderValue(item)}</div>
        ))}
      </>
    );
  }
  if (typeof value === "object") {
    const entries = Object.entries(value as Record<string, unknown>);
    if (entries.every(([, cell]) => isSimple(cell))) {
      return (
        <div className="table-wrap">
          <table>
            <tbody>
              {entries.map(([key, cell]) => (
                <tr key={key}>
                  <th>{key.replace(/_/g, " ")}</th>
                  <td>{showSimple(cell)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    }
    return (
      <>
        {entries.map(([key, cell]) => (
          <section key={key} className="subblock">
            <h4>{key.replace(/_/g, " ")}</h4>
            {renderValue(cell)}
          </section>
        ))}
      </>
    );
  }
  return null;
}

export function useTitle(title: string) {
  useEffect(() => {
    document.title = title ? `${title} · Начало` : "Начало · chapters 1–7";
  }, [title]);
}
