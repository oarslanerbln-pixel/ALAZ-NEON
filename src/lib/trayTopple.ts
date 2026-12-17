/**
 * Devrilme gösterisinin hareketi (SON BARDAK, yalnız TV). Saf: tuvale ve saate
 * dokunmaz. Uzunluklar sahne pikseli (1920×1080), süreler saniye.
 */

/** Son bardak iner ve tepsi sarsılır; sonra devrilme başlar. */
const START = 0.9;
/** Tepsinin düz duruma döndüğü an; akış (TOPPLE_TOTAL_MS) bundan biraz uzundur. */
const LEVEL_AGAIN = 6.4;

/** Bardakların yere vurduğu an: ses ve sahne sarsıntısı. */
export const TOPPLE_CRASH_MS = 2900;
/** Sonuç yazısı: dökülme görüldükten sonra. */
export const TOPPLE_RESULT_MS = 3600;
/** Gösterimin tamamı; oyun akışı bunu bekler. */
export const TOPPLE_TOTAL_MS = 7200;

const TILT_KEYS: readonly (readonly [number, number])[] = [
  [START, 0],
  [1.15, -7],
  [1.45, 8],
  [2.0, 24],
  [2.4, 32],
  // Tam bir karede durur: iki karenin harmanı beklerken çift görünürdü.
  [2.7, 30],
  [4.6, 30],
  [LEVEL_AGAIN, 0],
];

/** Devrilme eğimi (derece); önce kısa bir karşı yalpa, sonunda yine düz. */
export function toppleTilt(t: number): number {
  if (t <= START || t >= LEVEL_AGAIN) return 0;
  const next = TILT_KEYS.findIndex(([at]) => at > t);
  const [t0, a0] = TILT_KEYS[next - 1];
  const [t1, a1] = TILT_KEYS[next];
  const k = (t - t0) / (t1 - t0);
  return a0 + (a1 - a0) * k * k * (3 - 2 * k);
}

/** Tepsinin kenarı: bardak buradan sonra boşluktadır. */
const RIM = { x: 290, y: 95 } as const;
const GRAVITY = 3400;
const FRICTION = 0.3;

export interface ToppleGlass {
  /** Tepsideyken tepsiye göre, düşerken sahnede taban noktası. */
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** Tepsinin eğimine eklenen kendi dönüşü (derece). */
  spin: number;
  vspin: number;
  falling: boolean;
  /** Yere vurdu: bir kez kırılır, artık çizilmez. */
  broken: boolean;
}

export function restingGlass(x: number, y: number): ToppleGlass {
  return { x, y, vx: 0, vy: 0, spin: 0, vspin: 0, falling: false, broken: false };
}

/**
 * Bardağı `dt` kadar ilerletir: eğim sürtünmeyi yenince kayar, kenardan
 * çıkınca döne döne düşer, `floor`'da kırılır.
 */
export function stepGlass(g: ToppleGlass, tilt: number, pivot: readonly [number, number], floor: number, dt: number): ToppleGlass {
  if (g.broken) return g;
  if (g.falling) {
    const vy = g.vy + GRAVITY * dt;
    const y = g.y + vy * dt;
    return { ...g, x: g.x + g.vx * dt, y, vy, spin: g.spin + g.vspin * dt, broken: y >= floor };
  }
  const a = (tilt * Math.PI) / 180;
  const pull = Math.sin(a) - FRICTION * Math.cos(a) * (g.vx >= 0 ? 1 : -1);
  const vx = Math.max(0, g.vx + GRAVITY * pull * dt);
  const x = g.x + vx * dt;
  const edge = pivot[0] + RIM.x * Math.sqrt(Math.max(0.1, 1 - ((g.y - pivot[1]) / RIM.y) ** 2));
  if (x < edge) return { ...g, x, vx, spin: Math.min(10, g.spin + vx * dt * 0.05) };
  // Kenardan çıktı: yer ve hız tepsiden sahneye döner.
  const dx = x - pivot[0];
  const dy = g.y - pivot[1];
  return {
    ...g,
    x: pivot[0] + dx * Math.cos(a) - dy * Math.sin(a),
    y: pivot[1] + dx * Math.sin(a) + dy * Math.cos(a),
    vx: vx * Math.cos(a) * 0.55,
    vy: vx * Math.sin(a),
    spin: g.spin + tilt,
    vspin: 160 + vx * 0.2,
    falling: true,
  };
}
