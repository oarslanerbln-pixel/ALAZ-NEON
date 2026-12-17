import { describe, expect, it } from "vitest";

import { restingGlass, stepGlass, toppleTilt, TOPPLE_CRASH_MS, TOPPLE_RESULT_MS, TOPPLE_TOTAL_MS } from "../trayTopple";

const PIVOT = [955, 954] as const;
const DT = 1 / 60;

/** Bardağı gösteri boyunca yürütür; kırıldığı anı (sn) döner. */
function brokenAt(x: number, y: number): number {
  let g = restingGlass(x, y);
  for (let t = 0; t < TOPPLE_TOTAL_MS / 1000; t += DT) {
    g = stepGlass(g, toppleTilt(t), PIVOT, 1080, DT);
    if (g.broken) return t;
  }
  return Infinity;
}

describe("devrilme gösterisi", () => {
  it("düz başlar, düz biter ve çizilmiş eğimlerin dışına çıkmaz", () => {
    expect(toppleTilt(0)).toBe(0);
    expect(toppleTilt(TOPPLE_TOTAL_MS / 1000)).toBe(0);
    let last = 0;
    for (let t = 0; t < 7.2; t += DT) {
      const tilt = toppleTilt(t);
      expect(tilt).toBeGreaterThanOrEqual(-8);
      expect(tilt).toBeLessThanOrEqual(32);
      expect(Math.abs(tilt - last), "eğim sıçramaz").toBeLessThan(2);
      last = tilt;
    }
  });

  it("düz tepside bardak kıpırdamaz", () => {
    expect(stepGlass(restingGlass(900, 940), 8, PIVOT, 1080, DT)).toMatchObject({ x: 900, falling: false, broken: false });
  });

  it("tepsinin neresinde olursa olsun her bardak sonuç yazısından önce kırılır", () => {
    for (const [x, y] of [[954, 971], [746, 971], [1162, 975], [959, 905], [950, 1013], [831, 1008], [789, 936]]) {
      expect(brokenAt(x, y), `${x},${y}`).toBeLessThanOrEqual(TOPPLE_RESULT_MS / 1000);
    }
    // İlk bardak, çarpma sesinden çok önce ya da sonra kırılmaz.
    expect(Math.abs(brokenAt(954, 971) * 1000 - TOPPLE_CRASH_MS)).toBeLessThan(400);
  });
});
