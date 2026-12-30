import { describe, expect, it } from "vitest";
import {
  ODD_BASE_POINTS,
  ODD_CLOSE_GRACE_MS,
  ODD_FINAL_MULTIPLIER,
  ODD_KINDS,
  ODD_MIN_MS,
  ODD_ROUNDS,
  ODD_ROUND_MS,
  ODD_SPEED_BONUS,
  applyOddRound,
  cellAngle,
  isOddSecret,
  newOddState,
  oddCellLabel,
  oddCloseAt,
  oddColumnLabel,
  oddGainAt,
  oddLayout,
  oddMultiplier,
  oddOutcome,
  oddPicks,
  ODD_REVEAL_MS,
  oddPointsLandAt,
  oddResultAt,
  oddRoundKey,
  oddScoresBefore,
  oddWrongCount,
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

describe("ekran yardımcıları", () => {
  it("koordinat: sütun harfi + satır numarası; her turun ızgarasında tekil", () => {
    expect(oddColumnLabel(0)).toBe("A");
    expect(oddColumnLabel(6)).toBe("G");
    expect(oddCellLabel(0, 4)).toBe("A1");
    expect(oddCellLabel(3, 4)).toBe("D1");
    expect(oddCellLabel(4, 4)).toBe("A2");
    expect(oddCellLabel(16, 7)).toBe("C3");
    expect(oddCellLabel(34, 7)).toBe("G5");
    for (let round = 0; round < ODD_ROUNDS; round++) {
      const { rows, cols } = oddLayout(round);
      const labels = Array.from({ length: rows * cols }, (_, cell) => oddCellLabel(cell, cols));
      expect(new Set(labels).size).toBe(rows * cols);
    }
  });

  it("tur süre + payla kapanır; herkes dokunduysa en erken asgari sürede", () => {
    const opened = 50_000;
    const endsAt = opened + ODD_ROUND_MS;
    expect(oddCloseAt(endsAt, false)).toBe(endsAt + ODD_CLOSE_GRACE_MS);
    expect(oddCloseAt(endsAt, true)).toBe(opened + ODD_MIN_MS);
    expect(oddCloseAt(endsAt, true)).toBeLessThan(oddCloseAt(endsAt, false));
  });

  it("cevaplardan dokunuşlar: sıra korunur, geçersiz olan atılır", () => {
    const answers = [
      { playerId: "b", data: { type: "odd_pick", cell: 5 } },
      { playerId: "x", data: { type: "odd_pick", cell: 99 } },
      { playerId: "y", data: "bozuk" },
      { playerId: "a", data: { type: "odd_pick", cell: 0 } },
    ];
    expect(oddPicks(answers, 12)).toEqual([
      { id: "b", cell: 5 },
      { id: "a", cell: 0 },
    ]);
    expect(oddPicks([], 12)).toEqual([]);
  });

  it("sıra puanı listesi gerçek dağıtımla aynıdır", () => {
    const secret = { cell: 1, base: 0 };
    const picks = ["a", "b", "c", "d", "e", "f"].map((id) => ({ id, cell: 1 }));
    for (const multiplier of [1, ODD_FINAL_MULTIPLIER]) {
      const reveal = resolveOdd(secret, picks, multiplier);
      reveal.finders.forEach((id, place) => expect(oddGainAt(place, multiplier)).toBe(reveal.gains[id]));
    }
    expect(oddGainAt(0)).toBe(ODD_BASE_POINTS + ODD_SPEED_BONUS[0]);
    expect(oddGainAt(1)).toBe(ODD_BASE_POINTS + ODD_SPEED_BONUS[1]);
    expect(oddGainAt(0)).toBeGreaterThan(oddGainAt(1));
    expect(oddGainAt(99)).toBe(ODD_BASE_POINTS + ODD_SPEED_BONUS[ODD_SPEED_BONUS.length - 1]);
    expect(oddGainAt(-1)).toBe(oddGainAt(0));
  });

  it("oyuncunun sonucu: kaçıncı buldu, yanlış hücre ya da cevapsız", () => {
    const reveal = resolveOdd({ cell: 5, base: 0 }, [
      { id: "a", cell: 5 },
      { id: "b", cell: 4 },
      { id: "c", cell: 5 },
    ]);
    expect(oddOutcome(reveal, "a")).toEqual({ kind: "found", place: 1, gain: 200 });
    expect(oddOutcome(reveal, "c")).toEqual({ kind: "found", place: 2, gain: 170 });
    expect(oddOutcome(reveal, "b")).toEqual({ kind: "wrong", cell: 4 });
    expect(oddOutcome(reveal, "z")).toEqual({ kind: "none" });
    expect(oddWrongCount(reveal)).toBe(1);
    expect(oddWrongCount(resolveOdd({ cell: 5, base: 0 }, []))).toBe(0);
    expect(oddWrongCount(resolveOdd({ cell: 5, base: 0 }, [{ id: "a", cell: 1 }, { id: "b", cell: 2 }]))).toBe(2);
  });

  it("açılış sırası 2,5 saniyeyi geçmez (0,6 sn puan sayımı dahil), bulan arttıkça uzar", () => {
    expect(oddPointsLandAt(0)).toBeLessThan(oddPointsLandAt(3));
    expect(oddPointsLandAt(30)).toBe(oddPointsLandAt(6));
    expect(oddPointsLandAt(30) + 600).toBeLessThanOrEqual(2500);
    // Telefon TV'den sonra söyler, yine de okunacak süre kalır.
    for (const finders of [0, 1, 6, 30]) {
      expect(oddResultAt(finders)).toBeGreaterThan(oddPointsLandAt(finders));
      expect(ODD_REVEAL_MS - oddResultAt(finders)).toBeGreaterThanOrEqual(3_500);
    }
  });

  it("açılıştan önceki puanlar: bu turun kazancı düşülür", () => {
    const reveal = resolveOdd({ cell: 5, base: 0 }, [{ id: "a", cell: 5 }, { id: "b", cell: 1 }]);
    expect(oddScoresBefore({ scores: { a: 500, b: 170 }, reveal })).toEqual({ a: 300, b: 170 });
    expect(oddScoresBefore({ scores: { a: 500 }, reveal: null })).toEqual({ a: 500 });
  });
});
