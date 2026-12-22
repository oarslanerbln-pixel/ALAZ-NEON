import { useEffect, useState } from "react";

import { nextPadEdge, padAt, playedCount } from "../../lib/memory";

export interface MemoryPlayback {
  /** O an yanan ışık; arada ve gösterim dışında null. */
  lit: { index: number; pad: number } | null;
  /** Yanmaya başlamış ışık sayısı (ilerleme noktaları için). */
  played: number;
}

const IDLE: MemoryPlayback = { lit: null, played: 0 };

/**
 * Dizinin TV'deki gösterimi. Saatten sürülür (`startAt` = gösterimin başladığı
 * an): TV gösterim ortasında yenilense de doğru ışıktan devam eder. Sayaç yalnız
 * yanma/sönme anlarında uyanır; kare döngüsü yok.
 */
export function useMemoryPlayback(sequence: readonly number[] | null, startAt: number, active: boolean): MemoryPlayback {
  const [state, setState] = useState<{ startAt: number; playback: MemoryPlayback }>({ startAt: 0, playback: IDLE });

  useEffect(() => {
    if (!active || !sequence) return;
    let timer: ReturnType<typeof setTimeout>;
    const tick = () => {
      const elapsed = Date.now() - startAt;
      setState({ startAt, playback: { lit: padAt(sequence, elapsed), played: playedCount(sequence.length, elapsed) } });
      const wait = nextPadEdge(sequence.length, elapsed);
      // +4 ms: sayaç kenardan bir an önce uyanırsa aynı duruma takılmasın.
      if (wait !== null) timer = setTimeout(tick, wait + 4);
    };
    timer = setTimeout(tick, 0);
    return () => clearTimeout(timer);
  }, [sequence, startAt, active]);

  return active && sequence && state.startAt === startAt ? state.playback : IDLE;
}
