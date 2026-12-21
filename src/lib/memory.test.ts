import { describe, expect, it } from "vitest";
import {
  MEMORY_FIRST_LENGTH,
  MEMORY_LEAD_MS,
  MEMORY_OFF_MS,
  MEMORY_ON_MS,
  MEMORY_PADS,
  MEMORY_ROUNDS,
  applyMemoryRound,
  correctPrefix,
  inputMs,
  isMemorySequence,
  makeSequence,
  memoryRoundKey,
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
