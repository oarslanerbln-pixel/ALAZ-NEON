import { useEffect, useState } from "react";

import { finalSecondsLeft, nextFinalTickMs } from "../lib/finalSeconds";

/**
 * Sürenin son saniyelerinde kalan tam saniye (3, 2, 1); onun dışında null.
 * Yalnızca saniye değişirken uyanır; süre bitince zamanlayıcı kalmaz.
 */
export function useFinalSeconds(endsAt: number | null, window = 3): number | null {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (endsAt === null) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const schedule = () => {
      const wait = nextFinalTickMs(endsAt, Date.now(), window);
      if (wait === null) return;
      // Birkaç ms pay: zamanlayıcı erken uyanırsa aynı saniyeyi iki kez göstermesin.
      timer = setTimeout(() => {
        setNow(Date.now());
        schedule();
      }, wait + 8);
    };
    schedule();
    return () => clearTimeout(timer);
  }, [endsAt, window]);

  return endsAt === null ? null : finalSecondsLeft(endsAt, now, window);
}
