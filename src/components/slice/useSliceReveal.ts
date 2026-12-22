import { useEffect, useState } from "react";

import { sliceRevealStep, sliceRevealTimes, type SliceRevealStep } from "../../lib/slice";

const IDLE: SliceRevealStep = { focus: null, resolved: 0 };

/**
 * Açılışın o anki adımı. Odaya yalnız sonuç yazılır; tabakların tek tek
 * açılması TV'nin kendi saatiyle oynar. TV açılış ortasında yenilenirse
 * koreografi baştan başlar (sıradaki tur zamanlayıcısı da öyle).
 */
export function useSliceReveal(key: string, active: boolean, plateCount: number): SliceRevealStep {
  const [state, setState] = useState({ key: "", step: IDLE });
  useEffect(() => {
    if (!active) return;
    const timers = sliceRevealTimes(plateCount).map((at) =>
      setTimeout(() => setState({ key, step: sliceRevealStep(at, plateCount) }), at),
    );
    return () => timers.forEach(clearTimeout);
  }, [key, active, plateCount]);
  return active && state.key === key ? state.step : IDLE;
}
