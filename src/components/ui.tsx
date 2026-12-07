import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode, type Ref } from "react";
import { noteTone } from "../lib/answers";
import { speakRussian, useSpeechStatus } from "../lib/speech";
import { TRANSLIT_HINT, transliterate } from "../lib/translit";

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

const KEY_ROWS = [
  ["й", "ц", "у", "к", "е", "н", "г", "ш", "щ", "з", "х", "ъ"],
  ["ф", "ы", "в", "а", "п", "р", "о", "л", "д", "ж", "э"],
  ["я", "ч", "с", "м", "и", "т", "ь", "б", "ю", "ё"],
];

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

  function onKeyDown(event: KeyboardEvent) {
    if (event.key === "Enter" && !event.shiftKey && onSubmit) {
      event.preventDefault();
      onSubmit();
    }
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
          Latin helper
        </button>
      </div>
      {live && <p className="hint">{TRANSLIT_HINT}</p>}
      {keyboard && (
        <div className="keypad" aria-label="Cyrillic keyboard">
          {KEY_ROWS.map((row) => (
            <div className="key-row" key={row[0]}>
              {row.map((key) => (
                <button type="button" key={key} onClick={() => insert(key)}>
                  {key}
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
