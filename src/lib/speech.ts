import { useEffect, useState } from "react";

export function speechSupported(): boolean {
  return typeof window !== "undefined" && "speechSynthesis" in window;
}

export function russianVoice(): SpeechSynthesisVoice | undefined {
  if (!speechSupported()) return undefined;
  return window.speechSynthesis.getVoices().find((voice) => voice.lang.toLowerCase().startsWith("ru"));
}

/** Speak Russian. Returns false only when the browser has no speech API. */
export function speakRussian(text: string): boolean {
  if (!speechSupported() || !text.trim()) return false;
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = "ru-RU";
  utterance.rate = 0.92;
  const voice = russianVoice();
  if (voice) utterance.voice = voice;
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(utterance);
  return true;
}

let hasRussian: boolean | null = null;
let watching = false;
const subscribers = new Set<() => void>();

function watchVoices() {
  if (watching || !speechSupported()) return;
  watching = true;
  const check = () => {
    const voices = window.speechSynthesis.getVoices();
    if (voices.length === 0) return;
    hasRussian = voices.some((voice) => voice.lang.toLowerCase().startsWith("ru"));
    subscribers.forEach((notify) => notify());
  };
  window.speechSynthesis.addEventListener("voiceschanged", check);
  check();
}

/** One shared listener, so a long vocab list doesn't register a listener per row. */
export function useSpeechStatus(): { supported: boolean; hasRussianVoice: boolean | null } {
  const supported = speechSupported();
  const [hasRussianVoice, setHasRussianVoice] = useState<boolean | null>(supported ? hasRussian : false);

  useEffect(() => {
    if (!supported) return;
    watchVoices();
    const notify = () => setHasRussianVoice(hasRussian);
    subscribers.add(notify);
    notify();
    return () => {
      subscribers.delete(notify);
    };
  }, [supported]);

  return { supported, hasRussianVoice };
}
