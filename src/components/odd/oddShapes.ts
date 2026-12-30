import type { OddKind } from "../../lib/odd";
import { drawGlow } from "../neon/neonArt";

/**
 * FARKLI OLAN'ın şekilleri: 100 birimlik, merkezi (0, 0) olan kutuda tek
 * çizgilik neon tüpler. Hiçbirinin dönme simetrisi yok, yani her açı farkı
 * (180°, 90°, 45°, 30°) gözle ayırt edilebilir.
 *
 * `glow` aynı çizginin üstünden alınmış noktalardır: parıltı bu noktalara
 * önceden çizilmiş ışık damgası basılarak tek seferde üretilir (bkz. neonArt).
 */
type Point = readonly [number, number];

export interface OddShapeArt {
  path: string;
  glow: readonly Point[];
}

const n = (value: number) => Math.round(value * 100) / 100;
const onCircle = (cx: number, cy: number, r: number, deg: number): Point => {
  const rad = (deg * Math.PI) / 180;
  return [n(cx + r * Math.cos(rad)), n(cy + r * Math.sin(rad))];
};
/** `from` → `to` yayı üzerinde eşit aralıklı noktalar (uçlar dahil). */
const arc = (cx: number, cy: number, r: number, from: number, to: number, steps: number): Point[] =>
  Array.from({ length: steps + 1 }, (_, i) => onCircle(cx, cy, r, from + ((to - from) * i) / steps));
/** Doğru parçası üzerinde eşit aralıklı noktalar (son nokta hariç). */
const line = (a: Point, b: Point, steps: number): Point[] =>
  Array.from({ length: steps }, (_, i) => [n(a[0] + ((b[0] - a[0]) * i) / steps), n(a[1] + ((b[1] - a[1]) * i) / steps)] as const);

/** Halka: sağa açılan bir C. */
function ring(): OddShapeArt {
  const r = 27;
  const [start, end] = [onCircle(0, 0, r, 42), onCircle(0, 0, r, 318)];
  return {
    path: `M ${start[0]} ${start[1]} A ${r} ${r} 0 1 1 ${end[0]} ${end[1]}`,
    glow: arc(0, 0, r, 42, 318, 16),
  };
}

/** Ok: sağı gösteren köşeli ayraç. */
function arrow(): OddShapeArt {
  const [top, tip, bottom]: Point[] = [
    [-13, -27],
    [15, 0],
    [-13, 27],
  ];
  return {
    path: `M ${top[0]} ${top[1]} L ${tip[0]} ${tip[1]} L ${bottom[0]} ${bottom[1]}`,
    glow: [...line(top, tip, 5), ...line(tip, bottom, 5), bottom],
  };
}

/** Damla: ucu yukarıda, gövdesi aşağıda. */
function drop(): OddShapeArt {
  const r = 21;
  const cy = 9;
  const tip: Point = [0, -33];
  // Uçtan çembere teğetler: merkezden bakınca dikeyle 60° yapar.
  const [right, left] = [onCircle(0, cy, r, -30), onCircle(0, cy, r, 210)];
  return {
    path: `M ${tip[0]} ${tip[1]} L ${right[0]} ${right[1]} A ${r} ${r} 0 1 1 ${left[0]} ${left[1]} Z`,
    glow: [...line(tip, right, 4), ...arc(0, cy, r, -30, 210, 12), ...line(left, tip, 4).slice(1)],
  };
}

export const ODD_SHAPES: Record<OddKind, OddShapeArt> = { ring: ring(), arrow: arrow(), drop: drop() };

/** Tüpün kalınlığı ve çekirdeği (100 birimlik kutuda). */
export const ODD_STROKE = 8.5;
export const ODD_CORE_STROKE = 2.6;
/** Şeklin hücre içindeki payı. */
export const ODD_GLYPH_SHARE = 0.9;

/**
 * Şeklin parıltısını tuvale basar: merkezi (cx, cy), kenarı `size` olan kutuda,
 * `angle` derece döndürülmüş. Kare başına değil, sahne değişince bir kez çağrılır.
 */
export function drawOddGlow(
  ctx: CanvasRenderingContext2D,
  kind: OddKind,
  cx: number,
  cy: number,
  size: number,
  angle: number,
  color: string,
  power: number,
): void {
  const rad = (angle * Math.PI) / 180;
  const [cos, sin] = [Math.cos(rad), Math.sin(rad)];
  const scale = size / 100;
  for (const [x, y] of ODD_SHAPES[kind].glow) {
    drawGlow(ctx, cx + (x * cos - y * sin) * scale, cy + (x * sin + y * cos) * scale, size * 0.05, color, power);
  }
}

/** TV ızgarasının ölçüleri (1920×1080 tuvalde piksel). */
export const ODD_GRID = { maxWidth: 936, maxHeight: 696, labelWidth: 56, labelHeight: 56 } as const;
/** Izgaranın sağındaki panonun genişliği; ikisi birlikte tur şeridi kadar (1300) yer tutar. */
export const ODD_PANEL_WIDTH = 340;

/** Hücre aralığı: ızgara sahneye sığacak en büyük kare. */
export const oddGridPitch = (rows: number, cols: number): number =>
  Math.floor(Math.min((ODD_GRID.maxWidth - ODD_GRID.labelWidth) / cols, (ODD_GRID.maxHeight - ODD_GRID.labelHeight) / rows));
