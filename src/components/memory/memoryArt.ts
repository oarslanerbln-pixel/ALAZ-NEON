import { NEON, NEON_TONES, type NeonTone } from "../neon/neonArt";

/**
 * AKLINDA TUT'un dört neon tabelası. Her tabelanın hem şekli hem tonu ayrı:
 * renkleri ayırt edemeyen misafir şekle ve sıraya bakar. Sıra sabittir; TV'de
 * soldan sağa, telefonda sol üst, sağ üst, sol alt, sağ alt.
 *
 * Yollar 100×100'lük kutuya çizilir (`viewBox="0 0 100 100"`).
 */
export type MemoryPad = 0 | 1 | 2 | 3;

export interface MemorySign {
  pad: MemoryPad;
  tone: NeonTone;
  color: string;
  path: string;
}

/** Beş köşeli yıldız: dış ve iç yarıçap arasında gidip gelen on köşe. */
function starPath(cx: number, cy: number, outer: number, inner: number): string {
  const points: string[] = [];
  for (let i = 0; i < 10; i++) {
    const radius = i % 2 === 0 ? outer : inner;
    const angle = -Math.PI / 2 + (i * Math.PI) / 5;
    points.push(`${(cx + radius * Math.cos(angle)).toFixed(1)} ${(cy + radius * Math.sin(angle)).toFixed(1)}`);
  }
  return `M${points.join(" L")} Z`;
}

const PATHS: readonly string[] = [
  // Hilal: iki yay, uçları sağ üste bakar.
  "M70 10 A42 42 0 1 0 90 66 A32 32 0 1 1 70 10 Z",
  starPath(50, 52, 46, 19.5),
  // Kalp.
  "M50 90 C18 66 6 48 6 31 C6 17 17 8 29 8 C38 8 46 13 50 22 C54 13 62 8 71 8 C83 8 94 17 94 31 C94 48 82 66 50 90 Z",
  // Şimşek.
  "M58 4 L16 56 L43 56 L35 96 L84 42 L55 42 Z",
];

export const MEMORY_SIGNS: readonly MemorySign[] = PATHS.map((path, index) => {
  const tone = NEON_TONES[index];
  return { pad: index as MemoryPad, tone, color: NEON[tone], path };
});

/** Geçersiz ışık numarası ilk tabelaya düşer (oda verisi bozuksa ekran kırılmasın). */
export const memorySign = (pad: number): MemorySign => MEMORY_SIGNS[pad] ?? MEMORY_SIGNS[0];
