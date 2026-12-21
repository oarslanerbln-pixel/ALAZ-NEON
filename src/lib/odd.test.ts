import { describe, expect, it } from "vitest";
import {
  ODD_KINDS,
  ODD_ROUNDS,
  ODD_ROUND_MS,
  applyOddRound,
  cellAngle,
  isOddSecret,
  newOddState,
  oddLayout,
  oddMultiplier,
  oddRoundKey,
  openOddRound,
  parseOddPick,
  pickOdd,
  resolveOdd,
} from "./odd";

describe("ızgara", () => {
  it("turlar ilerledikçe büyür, fark küçülür; telefona sığar", () => {
    for (let round = 0; round < ODD_ROUNDS; round++) {
      const { rows, cols, delta, kind } = oddLayout(round);
      expect(ODD_KINDS).toContain(kind);
      expect(cols).toBeLessThanOrEqual(7);
      expect(delta % 360).not.toBe(0);
      if (round > 0) {
        const prev = oddLayout(round - 1);
        expect(rows * cols).toBeGreaterThan(prev.rows * prev.cols);
        expect(delta).toBeLessThanOrEqual(prev.delta);
      }
    }
    expect(oddLayout(99)).toEqual(oddLayout(ODD_ROUNDS - 1));
  });

  it("farklı şekil ızgaranın içinde bir hücrededir ve ötekilerden başka yöne bakar", () => {
    for (let round = 0; round < ODD_ROUNDS; round++) {
      const layout = oddLayout(round);
      for (const r of [0, 0.37, 0.999999]) {
        const secret = pickOdd(round, () => r);
        expect(isOddSecret(secret, round)).toBe(true);
        const other = (secret.cell + 1) % (layout.rows * layout.cols);
        expect(cellAngle(secret, layout, secret.cell)).not.toBe(cellAngle(secret, layout, other));
        expect(cellAngle(secret, layout, other)).toBe(secret.base % 360);
      }
    }
    expect(isOddSecret({ cell: 12, base: 0 }, 0)).toBe(false);
    expect(isOddSecret({ cell: 1.5, base: 0 }, 0)).toBe(false);
    expect(isOddSecret(null, 0)).toBe(false);
  });
});

describe("dokunuş ve puan", () => {
  it("geçersiz dokunuş sayılmaz", () => {
    expect(parseOddPick({ type: "odd_pick", cell: 11 }, 12)).toBe(11);
    expect(parseOddPick({ type: "odd_pick", cell: 12 }, 12)).toBeNull();
    expect(parseOddPick({ type: "odd_pick", cell: -1 }, 12)).toBeNull();
    expect(parseOddPick({ type: "odd_pick", cell: 2.5 }, 12)).toBeNull();
    expect(parseOddPick({ type: "odd_pick", cell: "2" }, 12)).toBeNull();
    expect(parseOddPick({ type: "count_guess", cell: 2 }, 12)).toBeNull();
    expect(parseOddPick(null, 12)).toBeNull();
  });

  it("doğru bulanlar geliş sırasına göre ikramiye alır; yanlış ve ikinci dokunuş sayılmaz", () => {
    const secret = { cell: 5, base: 90 };
    const reveal = resolveOdd(secret, [
      { id: "a", cell: 4 },
      { id: "b", cell: 5 },
      { id: "a", cell: 5 },
      { id: "c", cell: 5 },
      { id: "d", cell: 5 },
      { id: "e", cell: 5 },
      { id: "f", cell: 5 },
    ]);
    expect(reveal.finders).toEqual(["b", "c", "d", "e", "f"]);
    expect(reveal.picks.a).toBe(4);
    expect(reveal.gains).toEqual({ b: 200, c: 170, d: 150, e: 120, f: 120 });
    expect(resolveOdd(secret, []).finders).toEqual([]);
  });

  it("puanlar birikir; son tur çift puan", () => {
    let state = openOddRound(newOddState(3), 0, 1000);
    expect(state.ends_at).toBe(1000 + ODD_ROUND_MS);
    expect(oddRoundKey(state)).toBe("odd-3-0");
    state = applyOddRound(state, { cell: 2, base: 0 }, [{ id: "a", cell: 2 }, { id: "b", cell: 1 }]);
    expect(state.scores).toEqual({ a: 200 });
    state = openOddRound(state, ODD_ROUNDS - 1, 5000);
    expect(state.reveal).toBeNull();
    expect(oddMultiplier(state.round, state.rounds)).toBe(2);
    state = applyOddRound(state, { cell: 0, base: 45 }, [{ id: "b", cell: 0 }, { id: "a", cell: 0 }]);
    expect(state.scores).toEqual({ a: 200 + 340, b: 400 });
  });
});
