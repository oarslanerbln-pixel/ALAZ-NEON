import { useEffect, useState } from "react";

import { COUNT_LAND_MS, COUNT_POINTS_MS, COUNT_SHOW_MS, countPhaseAt, type CountPhase } from "../../lib/count";

/**
 * `count_play` içindeki evre, TV'nin kendi saatiyle: sınırlar (ışıklar yandı,
 * söndü) geçilince yeniden hesaplanır. Tur ortasında yenilenen TV kaldığı
 * evreden başlar.
 */
export function useCountPhase(roundKey: string, showEndsAt: number, active: boolean): CountPhase {
  const [seen, setSeen] = useState(() => ({ key: roundKey, phase: countPhaseAt(showEndsAt, Date.now()) }));
  useEffect(() => {
    if (!active || !roundKey) return;
    const sync = () => setSeen({ key: roundKey, phase: countPhaseAt(showEndsAt, Date.now()) });
    const now = Date.now();
    const timers = [now, showEndsAt - COUNT_SHOW_MS, showEndsAt].filter((at) => at >= now).map((at) => setTimeout(sync, at - now + 4));
    return () => timers.forEach(clearTimeout);
  }, [roundKey, showEndsAt, active]);
  // Yeni tur her zaman hazırlıkla başlar; saat eşitlenene kadar eski turun evresi gösterilmez.
  return seen.key === roundKey ? seen.phase : "ready";
}

export interface CountRevealClock {
  /** Açılışın bu ekranda başladığı an; henüz başlamadıysa 0. */
  startAt: number;
  /** Sayı yerine oturdu: mühür ve tahminler artık görünebilir. */
  landed: boolean;
  /** Tahminler dizildi: puanlar tabloya iner. */
  scored: boolean;
}

const IDLE: CountRevealClock = { startAt: 0, landed: false, scored: false };

/**
 * Açılışın saati. Odaya yalnız sonuç yazılır; sayım TV'nin kendi saatiyle
 * oynar. TV açılış ortasında yenilenirse sayım baştan başlar (sıradaki tur
 * zamanlayıcısı da öyle).
 */
export function useCountReveal(roundKey: string, active: boolean): CountRevealClock {
  const [state, setState] = useState({ key: "", ...IDLE });
  useEffect(() => {
    if (!active || !roundKey) return;
    const startAt = Date.now();
    const begin = setTimeout(() => setState({ key: roundKey, startAt, landed: false, scored: false }), 0);
    const land = setTimeout(() => setState({ key: roundKey, startAt, landed: true, scored: false }), COUNT_LAND_MS);
    const score = setTimeout(() => setState({ key: roundKey, startAt, landed: true, scored: true }), COUNT_POINTS_MS);
    return () => {
      clearTimeout(begin);
      clearTimeout(land);
      clearTimeout(score);
    };
  }, [roundKey, active]);
  return active && state.key === roundKey ? state : IDLE;
}
