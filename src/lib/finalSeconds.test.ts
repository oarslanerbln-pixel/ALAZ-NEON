import { describe, expect, it } from "vitest";

import { finalSecondsLeft, nextFinalTickMs } from "./finalSeconds";

describe("son saniyeler", () => {
  it("yalnızca son üç saniyede sayı verir", () => {
    expect(finalSecondsLeft(10_000, 0)).toBeNull();
    expect(finalSecondsLeft(10_000, 6_999)).toBeNull();
    expect(finalSecondsLeft(10_000, 7_000)).toBe(3);
    expect(finalSecondsLeft(10_000, 8_500)).toBe(2);
    expect(finalSecondsLeft(10_000, 9_999)).toBe(1);
  });

  it("süre bitince susar", () => {
    expect(finalSecondsLeft(10_000, 10_000)).toBeNull();
    expect(finalSecondsLeft(10_000, 12_000)).toBeNull();
  });

  it("pencere genişletilebilir", () => {
    expect(finalSecondsLeft(10_000, 5_200, 5)).toBe(5);
  });

  it("bir sonraki değişim anını verir", () => {
    // Pencereye girmeden önce: pencerenin başına kadar bekle.
    expect(nextFinalTickMs(10_000, 0)).toBe(7_000);
    // Pencerenin içinde: saniye sınırına kadar.
    expect(nextFinalTickMs(10_000, 7_000)).toBe(1_000);
    expect(nextFinalTickMs(10_000, 8_400)).toBe(600);
    expect(nextFinalTickMs(10_000, 9_700)).toBe(300);
    expect(nextFinalTickMs(10_000, 10_000)).toBeNull();
  });
});
