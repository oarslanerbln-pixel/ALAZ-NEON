/**
 * Sürenin son saniyeleri: "3 · 2 · 1" gerilimi. Saf hesap; saati çağıran verir.
 */

/** Son `window` saniyede kalan tam saniye (3, 2, 1); onun dışında null. */
export function finalSecondsLeft(endsAt: number, now: number, window = 3): number | null {
  const ms = endsAt - now;
  if (ms <= 0) return null;
  const seconds = Math.ceil(ms / 1000);
  return seconds <= window ? seconds : null;
}

/** Gösterilen saniyenin değişeceği ana kalan süre (ms); süre bittiyse null. */
export function nextFinalTickMs(endsAt: number, now: number, window = 3): number | null {
  const ms = endsAt - now;
  if (ms <= 0) return null;
  const windowMs = window * 1000;
  if (ms > windowMs) return ms - windowMs;
  return ms - (Math.ceil(ms / 1000) - 1) * 1000;
}
