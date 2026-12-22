import { useEffect, useRef } from "react";

import { drawGlow } from "../neon/neonArt";
import { toneColor } from "./stageLayout";

const WIDTH = 360;
const HEIGHT = 150;
/** Kupanın ışıkları: x, y (tuval oranı), çekirdek yarıçapı (px), renk sırası. */
const LIGHTS: readonly (readonly [number, number, number, number])[] = [
  [0.16, 0.62, 13, 1],
  [0.33, 0.36, 16, 2],
  [0.5, 0.6, 21, 0],
  [0.67, 0.36, 16, 3],
  [0.84, 0.62, 13, 1],
];

/** Şampiyonun adının üstünde yanan küçük ışık kümesi (bir kez çizilir). */
export function LightCluster() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const ctx = ref.current?.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, WIDTH, HEIGHT);
    for (const [x, y, radius, tone] of LIGHTS) drawGlow(ctx, x * WIDTH, y * HEIGHT, radius, toneColor(tone));
  }, []);
  return <canvas ref={ref} width={WIDTH} height={HEIGHT} aria-hidden data-testid="count-trophy" className="pointer-events-none -mb-4" style={{ width: WIDTH, height: HEIGHT }} />;
}
