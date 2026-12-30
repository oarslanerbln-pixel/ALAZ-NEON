import { describe, expect, it } from "vitest";
import {
  COUNT_AFTER_ALL_MS,
  COUNT_CLOSEST_BONUS,
  COUNT_COUNTUP_MS,
  COUNT_GRACE_MS,
  COUNT_GUESS_MS,
  COUNT_LAND_MS,
  COUNT_POINTS_MS,
  COUNT_LEAD_MS,
  COUNT_LEAD_VOICE_MS,
  COUNT_MAX_GUESS,
  COUNT_RESULT_DELAY_MS,
  COUNT_REVEAL_MS,
  COUNT_ROUNDS,
  COUNT_SHOW_MS,
  applyCountRound,
  countChips,
  countCloseAt,
  countGuessOf,
  countLeadMs,
  countMultiplier,
  countOutcome,
  countPhaseAt,
  countRange,
  countRoundKey,
  countScoresBefore,
  isLightCount,
  lightLayout,
  lightRadius,
  lightTones,
  litCount,
  newCountState,
  openCountRound,
  openCountRoundAt,
  parseCountGuess,
  pickCount,
  pressCountKey,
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

describe("ekran zamanlaması", () => {
  it("ışıklar hazırlık süresinden sonra yanar; ilk ve son turda replik payı var", () => {
    expect(countLeadMs(0, COUNT_ROUNDS)).toBe(COUNT_LEAD_VOICE_MS);
    expect(countLeadMs(2, COUNT_ROUNDS)).toBe(COUNT_LEAD_MS);
    expect(countLeadMs(COUNT_ROUNDS - 1, COUNT_ROUNDS)).toBe(COUNT_LEAD_VOICE_MS);
    const state = openCountRoundAt(newCountState(3), 2, 10_000);
    expect(state.round).toBe(2);
    expect(state.show_ends_at).toBe(10_000 + COUNT_LEAD_MS + COUNT_SHOW_MS);
    expect(state.guess_ends_at).toBe(state.show_ends_at + COUNT_GUESS_MS);
  });

  it("evre TV saatinden çıkar: hazırlık, ışıklar, tahmin", () => {
    const end = 50_000;
    expect(countPhaseAt(end, end - COUNT_SHOW_MS - 1)).toBe("ready");
    expect(countPhaseAt(end, end - COUNT_SHOW_MS)).toBe("show");
    expect(countPhaseAt(end, end - 1)).toBe("show");
    expect(countPhaseAt(end, end)).toBe("guess");
    expect(countPhaseAt(end, end + 60_000)).toBe("guess");
  });

  it("tur süre dolunca ya da herkes tahmin edince kapanır, ışıklar sönmeden asla", () => {
    const state = { show_ends_at: 10_000, guess_ends_at: 22_000 };
    expect(countCloseAt(state, null)).toBe(22_000 + COUNT_GRACE_MS);
    expect(countCloseAt(state, 15_000)).toBe(15_000 + COUNT_AFTER_ALL_MS);
    // Işıklar yanarken herkes cevap vermiş görünse de (TV yenilendi) sönmesi beklenir.
    expect(countCloseAt(state, 4_000)).toBe(10_000 + COUNT_AFTER_ALL_MS);
    // Son anda tamamlanan tur süre sınırını aşmaz.
    expect(countCloseAt(state, 22_500)).toBe(22_000 + COUNT_GRACE_MS);
  });

  it("açılış süresi sayımı ve tahmin kartlarını taşır; telefon TV'den sonra söyler", () => {
    expect(COUNT_POINTS_MS).toBeGreaterThan(COUNT_LAND_MS);
    expect(COUNT_RESULT_DELAY_MS).toBeGreaterThan(COUNT_POINTS_MS);
    // Oyuncu kendi sonucunu okuyacak kadar görür.
    expect(COUNT_REVEAL_MS - COUNT_RESULT_DELAY_MS).toBeGreaterThanOrEqual(3_500);
    expect(COUNT_REVEAL_MS - COUNT_LAND_MS).toBeGreaterThanOrEqual(4_000);
  });

  it("sayım: ışıklar sırayla yanar, sayı yanan ışık kadardır", () => {
    expect(litCount(40, -5, COUNT_COUNTUP_MS)).toBe(0);
    expect(litCount(40, 0, COUNT_COUNTUP_MS)).toBe(0);
    expect(litCount(40, COUNT_COUNTUP_MS / 2, COUNT_COUNTUP_MS)).toBe(20);
    expect(litCount(40, COUNT_COUNTUP_MS, COUNT_COUNTUP_MS)).toBe(40);
    expect(litCount(40, COUNT_COUNTUP_MS * 3, COUNT_COUNTUP_MS)).toBe(40);
    expect(litCount(40, 10, 0)).toBe(40);
    let previous = 0;
    for (let t = 0; t <= COUNT_COUNTUP_MS; t += 16) {
      const lit = litCount(7, t, COUNT_COUNTUP_MS);
      expect(lit).toBeGreaterThanOrEqual(previous);
      expect(lit - previous).toBeLessThanOrEqual(1);
      previous = lit;
    }
  });
});

describe("ışıkların görünümü", () => {
  it("renkler tohumdan türer ve karışıktır", () => {
    const tones = lightTones(77, 40, 4);
    expect(tones).toHaveLength(40);
    expect(lightTones(77, 40, 4)).toEqual(tones);
    expect(lightTones(78, 40, 4)).not.toEqual(tones);
    for (const tone of tones) expect(Number.isInteger(tone) && tone >= 0 && tone < 4).toBe(true);
    expect(new Set(tones).size).toBe(4);
  });

  it("çekirdekler birbirine değmez; az ışık büyük, çok ışık küçük çizilir", () => {
    const aspect = 1300 / 696;
    let smallest = Infinity;
    for (let round = 0; round < COUNT_ROUNDS; round++) {
      for (const count of countRange(round)) {
        for (let seed = 1; seed <= 40; seed++) {
          const lights = lightLayout(seed * 7919, count, aspect);
          const radius = lightRadius(lights, aspect);
          smallest = Math.min(smallest, radius);
          expect(radius).toBeLessThanOrEqual(0.05);
          // Çekirdekler arasında kalan en dar boşluk (sahne boyunun oranı).
          let clearance = Infinity;
          lights.forEach((a, i) =>
            lights.forEach((b, j) => {
              if (i < j) clearance = Math.min(clearance, Math.hypot((a.x - b.x) * aspect, a.y - b.y) - (a.size + b.size) * radius);
            }),
          );
          expect(clearance).toBeGreaterThan(0);
        }
      }
    }
    // En kalabalık sahnede bile ışık 1080p'de seçilir (çekirdek çapı ≥ 24 px).
    expect(smallest * 696 * 0.7 * 2).toBeGreaterThanOrEqual(24);
    expect(lightRadius(lightLayout(5, 7, aspect), aspect)).toBeGreaterThan(lightRadius(lightLayout(5, 64, aspect), aspect));
    expect(lightRadius(lightLayout(5, 1, aspect), aspect)).toBe(0.05);
  });
});

describe("açılış", () => {
  const reveal = resolveCount(20, 7, { a: 26, b: 20, c: 19, d: 21, e: 45 });

  it("tablo, sayı yerine oturana kadar turdan önceki puanı gösterir", () => {
    const state = applyCountRound({ ...openCountRound(newCountState(1), 1, 0), scores: { a: 40, c: 10 } }, 20, 7, { a: 20, b: 19, c: 60 });
    expect(state.scores).toEqual({ a: 220, b: 90, c: 10 });
    expect(countScoresBefore(state)).toEqual({ a: 40, b: 0, c: 10 });
    expect(countScoresBefore({ scores: { a: 5 }, reveal: null })).toEqual({ a: 5 });
  });

  it("oyuncunun sonucu: tam isabet, en yakın, yakın, uzak, tahminsiz", () => {
    expect(countOutcome(reveal, "b")).toBe("exact");
    expect(countOutcome(reveal, "c")).toBe("near");
    expect(countOutcome(reveal, "a")).toBe("near");
    expect(countOutcome(reveal, "e")).toBe("far");
    expect(countOutcome(reveal, "z")).toBe("none");
    const noExact = resolveCount(20, 7, { a: 23, b: 40 });
    expect(countOutcome(noExact, "a")).toBe("closest");
    expect(countOutcome(noExact, "b")).toBe("far");
    // Tek başına ama çok uzak: en yakın odur, ikramiyeyi alır.
    expect(countOutcome(resolveCount(20, 7, { a: 60 }), "a")).toBe("closest");
  });

  it("tahmin kartları en yakından uzağa, eşitlikte odaya giriş sırasıyla", () => {
    const { chips, more } = countChips(reveal, ["e", "d", "c", "b", "a"]);
    expect(chips.map((c) => c.id)).toEqual(["b", "d", "c", "a", "e"]);
    expect(chips[0]).toEqual({ id: "b", guess: 20, error: 0, gain: 180, closest: true, exact: true });
    expect(chips[1]).toEqual({ id: "d", guess: 21, error: 1, gain: 90, closest: false, exact: false });
    expect(chips[4]).toEqual({ id: "e", guess: 45, error: 25, gain: 0, closest: false, exact: false });
    expect(more).toBe(0);
  });

  it("kalabalıkta kartlar sınırlanır; odadan çıkanın tahmini sona eklenir", () => {
    const guesses = Object.fromEntries(Array.from({ length: 11 }, (_, i) => [`p${i}`, 20 + i]));
    const crowd = countChips(resolveCount(20, 7, guesses), Object.keys(guesses));
    // Sekiz göz: yedi kart ve "+4".
    expect(crowd.chips.map((c) => c.guess)).toEqual([20, 21, 22, 23, 24, 25, 26]);
    expect(crowd.more).toBe(4);
    const full = countChips(resolveCount(20, 7, Object.fromEntries(Object.entries(guesses).slice(0, 8))), Object.keys(guesses));
    expect(full.chips).toHaveLength(8);
    expect(full.more).toBe(0);
    const gone = countChips(resolveCount(20, 7, { a: 22, x: 22 }), ["a"]);
    expect(gone.chips.map((c) => c.id)).toEqual(["a", "x"]);
    expect(countChips(resolveCount(20, 7, {}), ["a"])).toEqual({ chips: [], more: 0 });
  });
});

describe("telefon tuş takımı", () => {
  it("en çok iki hane, başta sıfır yok, silme son haneyi alır", () => {
    expect(pressCountKey("", "0")).toBe("");
    expect(pressCountKey("", "4")).toBe("4");
    expect(pressCountKey("4", "0")).toBe("40");
    expect(pressCountKey("40", "7")).toBe("40");
    expect(pressCountKey("40", "del")).toBe("4");
    expect(pressCountKey("", "del")).toBe("");
    expect(pressCountKey("4", "x")).toBe("4");
    expect(pressCountKey("4", "12")).toBe("4");
  });

  it("gönderilebilir tahmin 1 ile en büyük tahmin arasındadır", () => {
    expect(countGuessOf("")).toBeNull();
    expect(countGuessOf("0")).toBeNull();
    expect(countGuessOf("7")).toBe(7);
    expect(countGuessOf(String(COUNT_MAX_GUESS))).toBe(COUNT_MAX_GUESS);
    expect(countGuessOf("100")).toBeNull();
    expect(countGuessOf("1a")).toBeNull();
    expect(parseCountGuess({ type: "count_guess", value: countGuessOf("23") })).toBe(23);
  });
});
