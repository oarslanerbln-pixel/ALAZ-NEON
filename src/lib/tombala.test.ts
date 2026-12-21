import { describe, expect, it } from "vitest";
import {
  TOMBALA_COLS,
  TOMBALA_COVER_POINTS,
  TOMBALA_MAX,
  TOMBALA_STAGE_POINTS,
  applyDraw,
  awardStage,
  cardNumbers,
  closestPlayers,
  columnRange,
  isTombalaBag,
  isTombalaClaim,
  missingForStage,
  newTombalaState,
  nextNumber,
  paceMs,
  shuffleBag,
  stageReached,
  tombalaCard,
  tombalaOver,
  tombalaRoundKey,
  tombalaScores,
  tombalaSeed,
  validClaimants,
} from "./tombala";

const lcg = (seed: number) => () => (seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296;

describe("tombalaCard", () => {
  it("geleneksel kart: her sırada 5, her sütunda 1–3 sayı, sütunlar kendi onluğunda ve artan", () => {
    for (let i = 0; i < 500; i++) {
      const card = tombalaCard(`oyun-${i}:oyuncu`);
      expect(card).toHaveLength(3);
      for (const row of card) expect(row.filter((n) => n > 0)).toHaveLength(5);
      const numbers = cardNumbers(card);
      expect(new Set(numbers).size).toBe(15);
      for (let col = 0; col < TOMBALA_COLS; col++) {
        const column = card.map((row) => row[col]).filter((n) => n > 0);
        const [low, high] = columnRange(col);
        expect(column.length).toBeGreaterThanOrEqual(1);
        expect(column.length).toBeLessThanOrEqual(3);
        for (const n of column) expect(n >= low && n <= high).toBe(true);
        expect(column).toEqual([...column].sort((a, b) => a - b));
      }
    }
  });

  it("aynı tohum aynı kartı, başka oyuncu başka kartı verir", () => {
    expect(tombalaCard(tombalaSeed(7, "a"))).toEqual(tombalaCard(tombalaSeed(7, "a")));
    expect(tombalaCard(tombalaSeed(7, "a"))).not.toEqual(tombalaCard(tombalaSeed(7, "b")));
    expect(tombalaCard(tombalaSeed(7, "a"))).not.toEqual(tombalaCard(tombalaSeed(8, "a")));
  });

  it("90 sayının hepsi kartlarda çıkar (80–90 sütunu dahil)", () => {
    const seen = new Set<number>();
    for (let i = 0; i < 400; i++) for (const n of cardNumbers(tombalaCard(`k${i}`))) seen.add(n);
    expect(seen.size).toBe(TOMBALA_MAX);
  });
});

describe("aşamalar", () => {
  const card = tombalaCard("sabit");
  const rows = card.map((row) => row.filter((n) => n > 0));

  it("bir sıra 1. çinko, iki sıra 2. çinko, hepsi tombala", () => {
    expect(stageReached(card, [], 0)).toBe(false);
    expect(missingForStage(card, [], 0)).toBe(5);
    expect(missingForStage(card, [], 2)).toBe(15);
    expect(missingForStage(card, rows[1].slice(0, 4), 0)).toBe(1);
    expect(stageReached(card, rows[1], 0)).toBe(true);
    expect(stageReached(card, rows[1], 1)).toBe(false);
    expect(missingForStage(card, [...rows[1], ...rows[2].slice(0, 3)], 1)).toBe(2);
    expect(stageReached(card, [...rows[0], ...rows[2]], 1)).toBe(true);
    expect(stageReached(card, [...rows[0], ...rows[2]], 2)).toBe(false);
    expect(stageReached(card, rows.flat(), 2)).toBe(true);
  });

  it("yalnız kartı gerçekten dolan bildirim geçerli; telefonun sözüne güvenilmez", () => {
    const row = tombalaCard(tombalaSeed(1, "ali")).map((r) => r.filter((n) => n > 0))[0];
    const state = { game_id: 1, drawn: row, stage: 0 as const };
    expect(validClaimants(state, ["ali", "ali", "veli"])).toEqual(["ali"]);
    expect(validClaimants({ ...state, stage: 1 }, ["ali"])).toEqual([]);
    expect(isTombalaClaim({ type: "tombala_claim" })).toBe(true);
    expect(isTombalaClaim({ type: "tray_vote" })).toBe(false);
    expect(isTombalaClaim(null)).toBe(false);
  });

  it("aşama kazanılınca sıradakine geçilir; tombala oyunu bitirir", () => {
    let state = newTombalaState(3, "fast");
    expect(state.pace_ms).toBe(4000);
    expect(paceMs("yok")).toBe(5500);
    state = applyDraw(state, 42, 1000);
    expect(state.drawn).toEqual([42]);
    expect(state.next_draw_at).toBe(5000);
    expect(tombalaRoundKey(state)).toBe("tombala-3-0");
    state = awardStage(state, ["a", "b"]);
    expect(state.winners).toEqual([["a", "b"], [], []]);
    expect(state.stage).toBe(1);
    expect(tombalaOver(state)).toBe(false);
    state = awardStage(awardStage(state, ["c"]), ["a"]);
    expect(state.winners).toEqual([["a", "b"], ["c"], ["a"]]);
    expect(state.stage).toBe(2);
    expect(tombalaOver(state)).toBe(true);
    expect(tombalaOver({ drawn: Array(90).fill(1), winners: [[], [], []] })).toBe(true);
  });
});

describe("torba", () => {
  it("1–90'ın tam bir karışımı; sıradaki taş çekilmemiş ilk taş", () => {
    const bag = shuffleBag(lcg(5));
    expect(isTombalaBag(bag)).toBe(true);
    expect(bag).not.toEqual([...bag].sort((a, b) => a - b));
    expect(nextNumber(bag, [])).toBe(bag[0]);
    expect(nextNumber(bag, bag.slice(0, 10))).toBe(bag[10]);
    expect(nextNumber(bag, [bag[0], bag[2]])).toBe(bag[1]);
    expect(nextNumber(bag, bag)).toBeNull();
    expect(isTombalaBag(bag.slice(1))).toBe(false);
    expect(isTombalaBag([...bag.slice(1), bag[1]])).toBe(false);
    expect(isTombalaBag("90")).toBe(false);
  });

  it("her oyun tombalayla biter: bütün taşlar çekilince her kart dolar", () => {
    const bag = shuffleBag(lcg(9));
    expect(stageReached(tombalaCard("x"), bag, 2)).toBe(true);
  });
});

describe("puan ve gerilim", () => {
  it("puan: kazanılan aşamalar + kapanan her sayı", () => {
    const rows = tombalaCard(tombalaSeed(2, "a")).map((r) => r.filter((n) => n > 0));
    const state = { game_id: 2, drawn: rows[0], winners: [["a"], [], []] };
    const scores = tombalaScores(state, ["a", "b"]);
    expect(scores.a).toBe(TOMBALA_STAGE_POINTS[0] + 5 * TOMBALA_COVER_POINTS);
    const coveredB = cardNumbers(tombalaCard(tombalaSeed(2, "b"))).filter((n) => rows[0].includes(n)).length;
    expect(scores.b).toBe(coveredB * TOMBALA_COVER_POINTS);
  });

  it("en yakın oyuncular eksik taş sayısına göre sıralanır", () => {
    const rows = tombalaCard(tombalaSeed(4, "a")).map((r) => r.filter((n) => n > 0));
    const state = { game_id: 4, drawn: rows[0].slice(0, 4), stage: 0 as const };
    const chasers = closestPlayers(state, ["b", "a", "c"], 2);
    expect(chasers).toHaveLength(2);
    expect(chasers[0]).toEqual({ id: "a", missing: 1 });
    expect(chasers[1].missing).toBeGreaterThanOrEqual(1);
  });
});
