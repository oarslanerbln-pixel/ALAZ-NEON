import { describe, expect, it } from "vitest";

import { rankByScore, rankClimbs } from "./standings";

describe("puan sıralaması", () => {
  it("eşit puan aynı sırayı paylaşır", () => {
    const table = rankByScore({ a: 50, b: 50, c: 10 }, ["a", "b", "c"]);
    expect(table.map((row) => row.rank)).toEqual([1, 1, 3]);
  });

  it("bu turda yükselenleri basamak sayısıyla verir", () => {
    // Önce: a 100, b 80, c 0 → sonra c 150 ile birinciliğe çıkar.
    const table = rankByScore({ a: 100, b: 80, c: 150 }, ["a", "b", "c"]);
    expect(rankClimbs(table, { c: 150 })).toEqual({ c: 2 });
  });

  it("yerinde kalan ve düşen için kayıt açmaz", () => {
    const table = rankByScore({ a: 200, b: 90 }, ["a", "b"]);
    expect(rankClimbs(table, { a: 100, b: 10 })).toEqual({});
  });

  it("kazanç yoksa kimse yükselmez", () => {
    const table = rankByScore({ a: 30, b: 20 }, ["a", "b"]);
    expect(rankClimbs(table, {})).toEqual({});
  });
});
