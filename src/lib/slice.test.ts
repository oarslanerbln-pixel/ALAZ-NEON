import { describe, expect, it } from "vitest";
import {
  SLICE_DESSERTS,
  SLICE_PICK_MS,
  SLICE_PLATE_OUTCOME_MS,
  SLICE_PLATE_REVEAL_MS,
  SLICE_ROUNDS,
  applySliceRound,
  dealPlates,
  newSliceState,
  openSliceRound,
  parseSlicePick,
  platesFor,
  reachersByPlate,
  resolveSlice,
  sliceOutcome,
  sliceResultDelayMs,
  sliceRevealLines,
  sliceRevealMs,
  sliceRevealStep,
  sliceRevealTimes,
  sliceRoundKey,
  sliceScoresAt,
  sliceStandings,
} from "./slice";

const lcg = (seed: number) => () => (seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296;

describe("vitrin", () => {
  it("tabak sayısı oyuncudan az ama en az 3, en çok 9", () => {
    expect([2, 3, 4, 5, 6, 8, 10, 12, 20, 40].map(platesFor)).toEqual([3, 3, 4, 4, 5, 6, 7, 9, 9, 9]);
    for (let n = 4; n <= 40; n++) expect(platesFor(n)).toBeLessThanOrEqual(n);
  });

  it("tatlılar farklı, puanlar 10'dan onar artar; son tur çift puan", () => {
    const plates = dealPlates(8, 0, SLICE_ROUNDS, lcg(3));
    expect(plates.map((p) => p.points)).toEqual([10, 20, 30, 40, 50, 60]);
    expect(new Set(plates.map((p) => p.dessert)).size).toBe(6);
    for (const p of plates) expect(p.dessert >= 0 && p.dessert < SLICE_DESSERTS).toBe(true);
    expect(dealPlates(8, SLICE_ROUNDS - 1, SLICE_ROUNDS, lcg(3)).map((p) => p.points)).toEqual([20, 40, 60, 80, 100, 120]);
    expect(dealPlates(8, 0, SLICE_ROUNDS, lcg(4)).map((p) => p.dessert)).not.toEqual(plates.map((p) => p.dessert));
  });

  it("yeni tur vitrini kurar, eski açılışı siler", () => {
    const first = applySliceRound(openSliceRound(newSliceState(5), 0, 4, 1000, lcg(1)), { a: 0 });
    expect(first.reveal).not.toBeNull();
    const second = openSliceRound(first, 1, 4, 9000, lcg(2));
    expect(second.round).toBe(1);
    expect(second.reveal).toBeNull();
    expect(second.pick_ends_at).toBe(9000 + SLICE_PICK_MS);
    expect(second.scores).toEqual({ a: 10 });
    expect(sliceRoundKey(second)).toBe("slice-5-1");
  });
});

describe("seçim ve sonuç", () => {
  const plates = [
    { dessert: 0, points: 10 },
    { dessert: 3, points: 20 },
    { dessert: 5, points: 30 },
  ];

  it("geçersiz seçim sayılmaz", () => {
    expect(parseSlicePick({ type: "slice_pick", plate: 2 }, 3)).toBe(2);
    expect(parseSlicePick({ type: "slice_pick", plate: 3 }, 3)).toBeNull();
    expect(parseSlicePick({ type: "slice_pick", plate: -1 }, 3)).toBeNull();
    expect(parseSlicePick({ type: "slice_pick", plate: 1.5 }, 3)).toBeNull();
    expect(parseSlicePick({ type: "slice_pick", plate: "1" }, 3)).toBeNull();
    expect(parseSlicePick({ type: "tray_vote", plate: 1 }, 3)).toBeNull();
    expect(parseSlicePick(null, 3)).toBeNull();
  });

  it("tek başına uzanan alır; çarpışanlar ve seçmeyenler alamaz", () => {
    const picks = { ali: 2, veli: 2, ayse: 1, can: 0 };
    expect(reachersByPlate(3, picks)).toEqual([["can"], ["ayse"], ["ali", "veli"]]);
    const reveal = resolveSlice(plates, picks);
    expect(reveal.gains).toEqual({ can: 10, ayse: 20 });
    expect(reveal.picks).toEqual(picks);
  });

  it("puanlar turdan tura birikir", () => {
    let state = { ...newSliceState(1), plates };
    state = applySliceRound(state, { a: 2, b: 1 });
    state = applySliceRound(state, { a: 0, b: 0, c: 2 });
    expect(state.scores).toEqual({ a: 30, b: 20, c: 30 });
    expect(state.reveal?.gains).toEqual({ c: 30 });
  });

  it("sıralama: eşit puan aynı sıra, puansız oyuncu sonda", () => {
    expect(sliceStandings({ a: 30, b: 20, c: 30 }, ["a", "b", "c", "d"])).toEqual([
      { id: "a", score: 30, rank: 1 },
      { id: "c", score: 30, rank: 1 },
      { id: "b", score: 20, rank: 3 },
      { id: "d", score: 0, rank: 4 },
    ]);
  });

  it("açılış süresi tabak sayısıyla uzar", () => {
    expect(sliceRevealMs(6)).toBeGreaterThan(sliceRevealMs(3));
  });
});

describe("açılış koreografisi", () => {
  it("tabaklar sırayla spot ışığına girer, sonuç biraz sonra görünür", () => {
    expect(sliceRevealStep(-1, 3)).toEqual({ focus: null, resolved: 0 });
    expect(sliceRevealStep(0, 3)).toEqual({ focus: 0, resolved: 0 });
    expect(sliceRevealStep(SLICE_PLATE_OUTCOME_MS, 3)).toEqual({ focus: 0, resolved: 1 });
    expect(sliceRevealStep(SLICE_PLATE_REVEAL_MS, 3)).toEqual({ focus: 1, resolved: 1 });
    expect(sliceRevealStep(2 * SLICE_PLATE_REVEAL_MS + SLICE_PLATE_OUTCOME_MS, 3)).toEqual({ focus: 2, resolved: 3 });
    expect(sliceRevealStep(3 * SLICE_PLATE_REVEAL_MS, 3)).toEqual({ focus: null, resolved: 3 });
  });

  it("adım anları artan sıradadır ve açılış süresine sığar", () => {
    const times = sliceRevealTimes(4);
    expect(times).toHaveLength(9);
    expect([...times].sort((a, b) => a - b)).toEqual(times);
    expect(times.at(-1)).toBeLessThan(sliceRevealMs(4));
    expect(sliceRevealStep(times.at(-1)!, 4)).toEqual({ focus: null, resolved: 4 });
    expect(SLICE_PLATE_OUTCOME_MS).toBeLessThan(SLICE_PLATE_REVEAL_MS);
  });

  it("telefon sonucu TV'de tabağı açıklanınca gösterir", () => {
    expect(sliceRevealStep(sliceResultDelayMs(2) - 1, 4).resolved).toBe(2);
    expect(sliceRevealStep(sliceResultDelayMs(2), 4).resolved).toBe(3);
  });

  it("tablo açıklanmamış tabağın puanını göstermez", () => {
    const plates = [
      { dessert: 0, points: 10 },
      { dessert: 1, points: 20 },
      { dessert: 2, points: 30 },
    ];
    const state = applySliceRound({ ...newSliceState(1), plates, scores: { a: 5, b: 5 } }, { a: 0, b: 2, c: 1, d: 1 });
    expect(state.scores).toEqual({ a: 15, b: 35 });
    expect(sliceScoresAt(state, 0)).toEqual({ a: 5, b: 5 });
    expect(sliceScoresAt(state, 1)).toEqual({ a: 15, b: 5 });
    expect(sliceScoresAt(state, 3)).toEqual(state.scores);
    expect(sliceScoresAt({ scores: { a: 5 }, reveal: null }, 0)).toEqual({ a: 5 });
  });

  it("sonuç: kimse, tek kişi, çarpışma", () => {
    expect([0, 1, 2, 5].map(sliceOutcome)).toEqual(["none", "solo", "clash", "clash"]);
  });

  it("garson ilk çarpışmada konuşur; afiyet repliği onunla üst üste binmez", () => {
    expect(sliceRevealLines(3, {})).toEqual([]);
    expect(sliceRevealLines(3, { a: 1 })).toEqual([{ plate: 1, line: "afiyet" }]);
    expect(sliceRevealLines(3, { a: 1, b: 1, c: 2 })).toEqual([{ plate: 1, line: "carpisti" }]);
    expect(sliceRevealLines(3, { a: 0, b: 1, c: 1 })).toEqual([{ plate: 1, line: "carpisti" }]);
    expect(sliceRevealLines(4, { a: 0, b: 2, c: 2, d: 3, e: 3 })).toEqual([
      { plate: 0, line: "afiyet" },
      { plate: 2, line: "carpisti" },
    ]);
  });
});
