import { describe, expect, it } from "vitest";
import {
  MEMORY_FIRST_LENGTH,
  MEMORY_LEAD_MS,
  MEMORY_OFF_MS,
  MEMORY_ON_MS,
  MEMORY_PADS,
  MEMORY_ROUNDS,
  anyPerfect,
  applyMemoryRound,
  correctPrefix,
  inputMs,
  isMemorySequence,
  makeSequence,
  memoryAnswers,
  memoryPhoneClock,
  memoryRevealRows,
  memoryVerdict,
  memoryRoundKey,
  memoryScoresBefore,
  nextPadEdge,
  playedCount,
  newMemoryState,
  openMemoryRound,
  padAt,
  encodeMemoryAnswer,
  parseMemoryAnswer,
  resolveMemory,
  scoreMemory,
  sequenceLength,
  showMs,
} from "./memory";

const lcg = (seed: number) => () => (seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296;

describe("dizi", () => {
  it("her tur bir ışık uzar", () => {
    expect(sequenceLength(0)).toBe(MEMORY_FIRST_LENGTH);
    expect(sequenceLength(MEMORY_ROUNDS - 1)).toBe(MEMORY_FIRST_LENGTH + MEMORY_ROUNDS - 1);
  });

  it("geçerli ışıklardan oluşur, aynı ışık üç kez üst üste gelmez", () => {
    for (let seed = 1; seed < 200; seed++) {
      const sequence = makeSequence(8, lcg(seed));
      expect(isMemorySequence(sequence, 8)).toBe(true);
      for (let i = 2; i < sequence.length; i++) {
        expect(sequence[i] === sequence[i - 1] && sequence[i] === sequence[i - 2]).toBe(false);
      }
    }
    // Hep aynı sayıyı veren üreteçte bile takılmaz, üçleme yapmaz.
    expect(makeSequence(6, () => 0)).toEqual([0, 0, 1, 0, 0, 1]);
    expect(isMemorySequence([0, 1, MEMORY_PADS], 3)).toBe(false);
    expect(isMemorySequence([0, 1], 3)).toBe(false);
    expect(isMemorySequence("012", 3)).toBe(false);
  });

  it("gösterimde hangi anda hangi ışığın yandığı bellidir", () => {
    const sequence = [2, 0, 3];
    const step = MEMORY_ON_MS + MEMORY_OFF_MS;
    expect(padAt(sequence, 0)).toBeNull();
    expect(padAt(sequence, MEMORY_LEAD_MS)).toEqual({ index: 0, pad: 2 });
    expect(padAt(sequence, MEMORY_LEAD_MS + MEMORY_ON_MS)).toBeNull();
    expect(padAt(sequence, MEMORY_LEAD_MS + step + 10)).toEqual({ index: 1, pad: 0 });
    expect(padAt(sequence, MEMORY_LEAD_MS + 2 * step + 10)).toEqual({ index: 2, pad: 3 });
    expect(padAt(sequence, showMs(3))).toBeNull();
  });

  it("tur açılınca telefonlar gösterim bitince açılır", () => {
    const state = openMemoryRound(newMemoryState(4), 2, 1000);
    expect(state.length).toBe(5);
    expect(state.show_ends_at).toBe(1000 + showMs(5));
    expect(state.input_ends_at).toBe(state.show_ends_at + inputMs(5));
    expect(memoryRoundKey(state)).toBe("memory-4-2");
  });
});

describe("cevap ve puan", () => {
  it("geçersiz cevap sayılmaz; eksik dizi geçerlidir", () => {
    expect(parseMemoryAnswer(encodeMemoryAnswer([0, 1, 2]), 3)).toEqual([0, 1, 2]);
    expect(parseMemoryAnswer({ type: "memory_seq", seq: "0" }, 3)).toEqual([0]);
    expect(parseMemoryAnswer({ type: "memory_seq", seq: "" }, 3)).toEqual([]);
    expect(parseMemoryAnswer({ type: "memory_seq", seq: "0123" }, 3)).toBeNull();
    expect(parseMemoryAnswer({ type: "memory_seq", seq: "04" }, 3)).toBeNull();
    expect(parseMemoryAnswer({ type: "memory_seq", seq: "0a" }, 3)).toBeNull();
    expect(parseMemoryAnswer({ type: "memory_seq", seq: "0 1" }, 3)).toBeNull();
    expect(parseMemoryAnswer({ type: "memory_seq", seq: [0, 1, 2] }, 3)).toBeNull();
    expect(parseMemoryAnswer({ type: "count_guess", seq: "0" }, 3)).toBeNull();
    expect(parseMemoryAnswer(null, 3)).toBeNull();
  });

  it("ilk hataya kadar doğru sayılır; hatasız dizi ikramiyeli", () => {
    expect(correctPrefix([1, 2, 3], [1, 2, 3])).toBe(3);
    expect(correctPrefix([1, 2, 3], [1, 0, 3])).toBe(1);
    expect(correctPrefix([1, 2, 3], [1, 2])).toBe(2);
    expect(correctPrefix([1, 2, 3], [])).toBe(0);
    expect(scoreMemory(3, 3)).toBe(80);
    expect(scoreMemory(2, 3)).toBe(20);
    expect(scoreMemory(0, 3)).toBe(0);
  });

  it("puanlar birikir; son tur çift puan", () => {
    const reveal = resolveMemory([1, 2, 3], { a: [1, 2, 3], b: [1, 3], c: [0] });
    expect(reveal.correct).toEqual({ a: 3, b: 1, c: 0 });
    expect(reveal.gains).toEqual({ a: 80, b: 10 });
    let state = applyMemoryRound(openMemoryRound(newMemoryState(1), 0, 0), [1, 2, 3], { a: [1, 2, 3], b: [1] });
    expect(state.scores).toEqual({ a: 80, b: 10 });
    state = openMemoryRound(state, MEMORY_ROUNDS - 1, 0);
    expect(state.reveal).toBeNull();
    state = applyMemoryRound(state, [0, 1, 2, 3, 0, 1, 2, 3], { b: [0, 1, 2, 3, 0, 1, 2, 3] });
    expect(state.scores).toEqual({ a: 80, b: 10 + (80 + 50) * 2 });
  });
});

describe("ekran yardımcıları", () => {
  const step = MEMORY_ON_MS + MEMORY_OFF_MS;

  it("ilerleme noktaları yanmaya başlayan ışıkları sayar", () => {
    expect(playedCount(3, 0)).toBe(0);
    expect(playedCount(3, MEMORY_LEAD_MS - 1)).toBe(0);
    expect(playedCount(3, MEMORY_LEAD_MS)).toBe(1);
    expect(playedCount(3, MEMORY_LEAD_MS + MEMORY_ON_MS + 5)).toBe(1);
    expect(playedCount(3, MEMORY_LEAD_MS + step)).toBe(2);
    expect(playedCount(3, showMs(3) + 10_000)).toBe(3);
  });

  it("sıradaki yanma/sönme anı saatten hesaplanır; saniyede üçten az yanıp sönme", () => {
    expect(nextPadEdge(3, 0)).toBe(MEMORY_LEAD_MS);
    expect(nextPadEdge(3, MEMORY_LEAD_MS)).toBe(MEMORY_ON_MS);
    expect(nextPadEdge(3, MEMORY_LEAD_MS + 100)).toBe(MEMORY_ON_MS - 100);
    expect(nextPadEdge(3, MEMORY_LEAD_MS + MEMORY_ON_MS)).toBe(MEMORY_OFF_MS);
    expect(nextPadEdge(3, MEMORY_LEAD_MS + 2 * step + 10)).toBe(MEMORY_ON_MS - 10);
    // Son ışık söndükten sonra bekleyen kenar yok.
    expect(nextPadEdge(3, MEMORY_LEAD_MS + 2 * step + MEMORY_ON_MS)).toBeNull();
    expect(nextPadEdge(3, showMs(3) + 1)).toBeNull();
    expect(1000 / step).toBeLessThan(3);

    // Kenarları izleyen sayaç her ışığı tam bir kez, doğru sırada yakar.
    const sequence = [2, 0, 3, 3, 1];
    const seen: number[] = [];
    let elapsed = 0;
    for (let guard = 0; guard < 100; guard++) {
      const lit = padAt(sequence, elapsed);
      if (lit && seen.length === lit.index) seen.push(lit.pad);
      const wait = nextPadEdge(sequence.length, elapsed);
      if (wait === null) break;
      expect(wait).toBeGreaterThan(0);
      elapsed += wait;
    }
    expect(seen).toEqual(sequence);
    expect(padAt(sequence, elapsed)).toBeNull();
  });

  it("telefon süreyi kendi saatiyle sayar; tur ortasında açılınca host'un anına güvenir", () => {
    const state = openMemoryRound(newMemoryState(1), 0, 50_000);
    // Canlı: telefonun saati TV'den 30 sn geri olsa da tam süre işler.
    expect(memoryPhoneClock(state, 20_000, true)).toEqual({
      showEndsAt: 20_000 + showMs(3),
      inputEndsAt: 20_000 + showMs(3) + inputMs(3),
    });
    // Yenileme: gösterim bitmiş, cevap süresinin ortası.
    const late = state.show_ends_at + 2_000;
    expect(memoryPhoneClock(state, late, false)).toEqual({ showEndsAt: late, inputEndsAt: state.input_ends_at });
    // Saat ileri kaymış olsa bile tam süreden uzun bekletmez, geçmişe de düşmez.
    const skewed = { ...state, show_ends_at: 999_999, input_ends_at: 999_999 };
    expect(memoryPhoneClock(skewed, 1_000, false)).toEqual({ showEndsAt: 1_000 + showMs(3), inputEndsAt: 1_000 + showMs(3) + inputMs(3) });
    expect(memoryPhoneClock({ ...state, show_ends_at: 1, input_ends_at: 2 }, 1_000, false)).toEqual({ showEndsAt: 1_000, inputEndsAt: 1_000 });
  });

  it("cevaplar oyuncu başına ilk geçerli kayıttan okunur", () => {
    const answers = [
      { playerId: "a", data: encodeMemoryAnswer([0, 1, 2]) },
      { playerId: "b", data: { type: "memory_seq", seq: "09" } },
      { playerId: "b", data: encodeMemoryAnswer([3]) },
      { playerId: "a", data: encodeMemoryAnswer([3, 3, 3]) },
      { playerId: "c", data: "012" },
    ];
    expect(memoryAnswers(answers, 3)).toEqual({ a: [0, 1, 2], b: [3] });
    expect(memoryAnswers([], 3)).toEqual({});
  });

  it("açılış satırları: en çok bilen üstte, cevapsız sonda; tablo satırlardan önce eski puanı gösterir", () => {
    const state = applyMemoryRound(
      { ...openMemoryRound(newMemoryState(1), 0, 0), scores: { a: 40, d: 5 } },
      [1, 2, 3],
      { a: [1, 0], b: [1, 2, 3], c: [0] },
    );
    expect(state.scores).toEqual({ a: 50, b: 80, d: 5 });
    expect(memoryScoresBefore(state)).toEqual({ a: 40, b: 0, d: 5 });
    expect(memoryScoresBefore({ scores: { a: 1 }, reveal: null })).toEqual({ a: 1 });
    expect(memoryRevealRows(state.reveal!, ["d", "c", "a", "b", "e"])).toEqual([
      { id: "b", correct: 3, gain: 80, perfect: true },
      { id: "a", correct: 1, gain: 10, perfect: false },
      { id: "c", correct: 0, gain: 0, perfect: false },
      { id: "d", correct: null, gain: 0, perfect: false },
      { id: "e", correct: null, gain: 0, perfect: false },
    ]);
    expect(anyPerfect(state.reveal!)).toBe(true);
    expect(anyPerfect(resolveMemory([1, 2, 3], { a: [1, 2] }))).toBe(false);
    expect(anyPerfect(resolveMemory([1, 2, 3], {}))).toBe(false);
  });

  it("açılışın hükmü: hatasız, en iyi yarım dizi ya da hiç doğru yok", () => {
    const verdict = (answers: Record<string, number[]>) => memoryVerdict(memoryRevealRows(resolveMemory([1, 2, 3], answers), ["a", "b"]));
    expect(verdict({ a: [1, 0], b: [1, 2, 3] })).toEqual({ kind: "perfect", correct: 3 });
    expect(verdict({ a: [1, 0], b: [1, 2] })).toEqual({ kind: "best", correct: 2 });
    expect(verdict({ a: [0] })).toEqual({ kind: "none", correct: 0 });
    expect(verdict({})).toEqual({ kind: "none", correct: 0 });
  });
});
