/** Puan sıralaması: eşit puan aynı sırayı paylaşır (1, 1, 3 …). */
export interface Standing {
  id: string;
  score: number;
  rank: number;
}

export function rankByScore(scores: Readonly<Record<string, number>>, ids: readonly string[]): Standing[] {
  const sorted = ids.map((id) => ({ id, score: scores[id] ?? 0 })).sort((a, b) => b.score - a.score);
  let rank = 0;
  return sorted.map((entry, index) => {
    if (index === 0 || entry.score !== sorted[index - 1].score) rank = index + 1;
    return { ...entry, rank };
  });
}

/**
 * Bu turun kazancıyla kaç sıra yükselindi (yalnızca yükselenler; 2 → iki basamak).
 * Önceki sıra, puanlardan kazanç düşülerek hesaplanır: ayrı bir "eski tablo" tutulmaz.
 */
export function rankClimbs(standings: readonly Standing[], gains: Readonly<Record<string, number>>): Record<string, number> {
  const before = (row: Standing) => row.score - (gains[row.id] ?? 0);
  const climbs: Record<string, number> = {};
  for (const row of standings) {
    const mine = before(row);
    const previousRank = 1 + standings.filter((other) => before(other) > mine).length;
    if (previousRank > row.rank) climbs[row.id] = previousRank - row.rank;
  }
  return climbs;
}
