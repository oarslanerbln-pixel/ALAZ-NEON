import { describe, expect, it } from "vitest";
import {
  COUNT_CLOSEST_BONUS,
  COUNT_GUESS_MS,
  COUNT_MAX_GUESS,
  COUNT_ROUNDS,
  COUNT_SHOW_MS,
  applyCountRound,
  countMultiplier,
  countRange,
  countRoundKey,
  isLightCount,
  lightLayout,
  newCountState,
  openCountRound,
  parseCountGuess,
  pickCount,
  resolveCount,
  scoreGuess,
} from "./count";
import { rankByScore } from "./standings";

describe("ışık sayısı", () => {
  it("turlar ilerledikçe çoğalır, hep tahmin aralığında kalır", () => {
    for (let round = 0; round < COUNT_ROUNDS; round++) {
      const [low, high] = countRange(round);
      expect(pickCount(round, () => 0)).toBe(low);
      expect(pickCount(round, () => 0.999999)).toBe(high);
      expect(high).toBeLessThanOrEqual(COUNT_MAX_GUESS);
      if (round > 0) expect(low).toBeGreaterThan(countRange(round - 1)[0]);
    }
    expect(countRange(99)).toEqual(countRange(COUNT_ROUNDS - 1));
    expect(isLightCount(12)).toBe(true);
    expect(isLightCount(0)).toBe(false);
    expect(isLightCount(12.5)).toBe(false);
    expect(isLightCount("12")).toBe(false);
  });

  it("yerleşim tohumdan türer, ışıklar üst üste binmez ve sahnede kalır", () => {
    for (const count of [7, 30, 64]) {
      const lights = lightLayout(1234 + count, count);
      expect(lights).toHaveLength(count);
      expect(lightLayout(1234 + count, count)).toEqual(lights);
      for (const l of lights) expect(l.x > 0 && l.x < 1 && l.y > 0 && l.y < 1).toBe(true);
      let nearest = Infinity;
      lights.forEach((a, i) =>
        lights.forEach((b, j) => {
          if (i < j) nearest = Math.min(nearest, Math.hypot((a.x - b.x) * 2, a.y - b.y));
        }),
      );
      expect(nearest).toBeGreaterThan(0.045);
    }
    expect(lightLayout(1, 12)).not.toEqual(lightLayout(2, 12));
  });
});

describe("tahmin ve puan", () => {
  it("geçersiz tahmin sayılmaz", () => {
    expect(parseCountGuess({ type: "count_guess", value: 23 })).toBe(23);
    expect(parseCountGuess({ type: "count_guess", value: 0 })).toBeNull();
    expect(parseCountGuess({ type: "count_guess", value: 100 })).toBeNull();
    expect(parseCountGuess({ type: "count_guess", value: 7.5 })).toBeNull();
    expect(parseCountGuess({ type: "count_guess", value: "7" })).toBeNull();
    expect(parseCountGuess({ type: "slice_pick", value: 7 })).toBeNull();
    expect(parseCountGuess(null)).toBeNull();
  });

  it("yaklaştıkça puan artar; tam isabet ikramiyeli, yarı yarıya şaşan sıfır", () => {
    expect(scoreGuess(20, 20)).toBe(150);
    expect(scoreGuess(19, 20)).toBe(90);
    expect(scoreGuess(25, 20)).toBe(50);
    expect(scoreGuess(30, 20)).toBe(0);
    expect(scoreGuess(60, 20)).toBe(0);
    expect(scoreGuess(21, 20)).toBe(scoreGuess(19, 20));
  });

  it("en yakın tahmin(ler) ikramiye alır; son tur çift puan", () => {
    const reveal = resolveCount(20, 7, { a: 18, b: 22, c: 40 });
    expect(reveal.closest).toEqual(["a", "b"]);
    expect(reveal.gains).toEqual({ a: 80 + COUNT_CLOSEST_BONUS, b: 80 + COUNT_CLOSEST_BONUS });
    expect(resolveCount(20, 7, { a: 20 }, 2).gains).toEqual({ a: (150 + COUNT_CLOSEST_BONUS) * 2 });
    expect(resolveCount(20, 7, {}).closest).toEqual([]);
    expect(countMultiplier(COUNT_ROUNDS - 1, COUNT_ROUNDS)).toBe(2);
    expect(countMultiplier(0, COUNT_ROUNDS)).toBe(1);
  });

  it("puanlar turdan tura birikir; yeni tur eski açılışı siler", () => {
    let state = openCountRound(newCountState(9), 0, 1000);
    expect(state.show_ends_at).toBe(1000 + COUNT_SHOW_MS);
    expect(state.guess_ends_at).toBe(1000 + COUNT_SHOW_MS + COUNT_GUESS_MS);
    expect(countRoundKey(state)).toBe("count-9-0");
    state = applyCountRound(state, 10, 5, { a: 10, b: 12 });
    expect(state.scores).toEqual({ a: 180, b: 60 });
    expect(state.reveal?.count).toBe(10);
    state = openCountRound(state, 1, 5000);
    expect(state.reveal).toBeNull();
    state = applyCountRound(state, 16, 6, { b: 16 });
    expect(state.scores).toEqual({ a: 180, b: 240 });
    expect(rankByScore(state.scores, ["a", "b", "c"])).toEqual([
      { id: "b", score: 240, rank: 1 },
      { id: "a", score: 180, rank: 2 },
      { id: "c", score: 0, rank: 3 },
    ]);
  });
});
