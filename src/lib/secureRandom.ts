/**
 * [0, 1) aralığında kriptografik rastgele sayı — `Math.random` ile aynı imza.
 *
 * Kod (oda, ödül), zar ve kura gibi SONUCU ETKİLEYEN her rastgelelik bunu
 * kullanır: `Math.random` tarayıcıda birkaç çıktıdan sonrası hesaplanabilen bir
 * üreteçtir. Konfeti, ses gibi süsler `Math.random` ile kalabilir.
 */
export function secureRandom(): number {
  return crypto.getRandomValues(new Uint32Array(1))[0] / 2 ** 32;
}
