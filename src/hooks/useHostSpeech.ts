import { useEffect, useRef, useState } from "react";

import { SoundManager } from "../lib/audio";

interface SpeechOptions<L extends string> {
  /** Repliğin ses dosyası. */
  url: (line: L) => string;
  /** Balonun ekranda kaldığı süre (varsayılan 4200 ms). */
  bubbleMs?: (line: L) => number;
  /** Repliğin başlamadan önceki beklemesi (varsayılan 250 ms). */
  delayMs?: (line: L) => number;
}

/**
 * TV'deki sunucunun sesi: `momentKey` + replik çifti bir kez çalar, aynı anda
 * tek replik; konuşurken müzik kısılır. Dönen değer balonda gösterilecek
 * repliktir, süre dolunca null olur.
 */
export function useHostSpeech<L extends string>(line: L | null, momentKey: string, options: SpeechOptions<L>): { key: string; line: L } | null {
  const lineKey = line ? `${momentKey}-${line}` : "";
  const [speech, setSpeech] = useState<{ key: string; line: L } | null>(null);
  const [silentKey, setSilentKey] = useState("");
  if (line && speech?.key !== lineKey) setSpeech({ key: lineKey, line });

  const latest = useRef(options);
  useEffect(() => {
    latest.current = options;
  });

  useEffect(() => {
    if (!speech) return;
    const audio = SoundManager.getInstance();
    const { url, bubbleMs, delayMs } = latest.current;
    const src = url(speech.line);
    const start = setTimeout(() => {
      audio.setMusicDuck(0.35);
      audio.playSFX(src, 0.95);
    }, delayMs?.(speech.line) ?? 250);
    const stop = setTimeout(() => {
      setSilentKey(speech.key);
      audio.setMusicDuck(1);
    }, bubbleMs?.(speech.line) ?? 4200);
    return () => {
      clearTimeout(start);
      clearTimeout(stop);
      audio.stopSound(src);
      audio.setMusicDuck(1);
    };
  }, [speech]);

  return speech && silentKey !== speech.key ? speech : null;
}
