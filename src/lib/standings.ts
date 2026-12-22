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
