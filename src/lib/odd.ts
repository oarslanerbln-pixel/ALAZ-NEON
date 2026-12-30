/**
 * FARKLI OLAN — TV'de aynı şekillerden oluşan bir ızgara belirir; yalnız biri
 * başka yöne bakar. Onu ilk bulan en çok puanı alır.
 *
 * Saf mantık. Farklı şeklin yeri tur açılırken host'ta `secureRandom` ile
 * seçilir ve açılışa kadar yalnız `rooms/{id}/secret/odd` içinde durur (bkz.
 * `lib/roundSecret`): TV onu oradan çizer, oda belgesinde olsaydı telefondan
 * okunurdu. Telefonda boş bir ızgara vardır; oyuncu TV'de gördüğü yerin
 * karşılığına dokunur. Cevaplar `answers`'ta, ilk dokunuş kesindir.
 */

export const ODD_ROUNDS = 6;
export const ODD_ROUND_MS = 14_000;
/** Herkes cevapladıysa tur erken kapanır, ama bu süreden önce değil. */
export const ODD_MIN_MS = 2_500;
export const ODD_REVEAL_MS = 6_000;
export const ODD_BASE_POINTS = 100;
/** Doğru bulanlara sırayla hız ikramiyesi; dördüncüden sonrası sonuncuyu alır. */
export const ODD_SPEED_BONUS: readonly number[] = [100, 70, 50, 20];
export const ODD_FINAL_MULTIPLIER = 2;

/** Şekil türleri: hepsi yönü olan, tek renkle çizilen basit şekiller. */
export const ODD_KINDS = ["ring", "arrow", "drop"] as const;
export type OddKind = (typeof ODD_KINDS)[number];

export interface OddLayout {
  rows: number;
  cols: number;
  /** Farklı şeklin ötekilere göre dönüşü (derece): küçüldükçe zorlaşır. */
  delta: number;
  kind: OddKind;
}

/** Turlar ilerledikçe ızgara büyür, fark küçülür. */
const LAYOUTS: readonly OddLayout[] = [
  { rows: 3, cols: 4, delta: 180, kind: "arrow" },
  { rows: 3, cols: 5, delta: 90, kind: "ring" },
  { rows: 4, cols: 5, delta: 90, kind: "drop" },
  { rows: 4, cols: 6, delta: 45, kind: "arrow" },
  { rows: 4, cols: 7, delta: 45, kind: "ring" },
  { rows: 5, cols: 7, delta: 30, kind: "drop" },
];

export const oddLayout = (round: number): OddLayout => LAYOUTS[Math.max(0, Math.min(LAYOUTS.length - 1, round))];

export interface OddSecret {
  /** Farklı şeklin hücresi (soldan sağa, yukarıdan aşağı, 0 tabanlı). */
  cell: number;
  /** Ötekilerin baktığı yön (derece). */
  base: number;
}

/** Turun gizlisi. `random` [0, 1) verir; host'ta `secureRandom`. */
export function pickOdd(round: number, random: () => number): OddSecret {
  const { rows, cols } = oddLayout(round);
  return { cell: Math.floor(random() * rows * cols), base: Math.floor(random() * 8) * 45 };
}

export const isOddSecret = (value: unknown, round: number): value is OddSecret => {
  if (typeof value !== "object" || value === null) return false;
  const { cell, base } = value as { cell?: unknown; base?: unknown };
  const { rows, cols } = oddLayout(round);
  return Number.isInteger(cell) && (cell as number) >= 0 && (cell as number) < rows * cols && typeof base === "number";
};

/** Hücrenin dönüş açısı: farklı olan `delta` kadar sapar. */
export const cellAngle = (secret: OddSecret, layout: OddLayout, cell: number): number =>
  (secret.base + (cell === secret.cell ? layout.delta : 0)) % 360;

export interface OddReveal {
  cell: number;
  base: number;
  /** Oyuncu → dokunduğu hücre (dokunmayan yok). */
  picks: Record<string, number>;
  /** Doğru bulanlar, en hızlıdan yavaşa. */
  finders: string[];
  /** Oyuncu → bu turda kazandığı puan (0 dahil değil). */
  gains: Record<string, number>;
}

export interface OddState {
  game_id: number;
  /** 0 tabanlı tur. */
  round: number;
  rounds: number;
  ends_at: number;
  scores: Record<string, number>;
  /** Yalnız `odd_reveal` ve sonrasında dolu. */
  reveal: OddReveal | null;
}

export const newOddState = (gameId: number): OddState => ({
  game_id: gameId,
  round: 0,
  rounds: ODD_ROUNDS,
  ends_at: 0,
  scores: {},
  reveal: null,
});

export const oddMultiplier = (round: number, rounds: number): number =>
  round === rounds - 1 ? ODD_FINAL_MULTIPLIER : 1;

export const openOddRound = (state: OddState, round: number, now: number): OddState => ({
  ...state,
  round,
  ends_at: now + ODD_ROUND_MS,
  reveal: null,
});

export const oddRoundKey = (state: Pick<OddState, "game_id" | "round">): string =>
  `odd-${state.game_id}-${state.round}`;

/** `answers` kaydındaki dokunuş; geçersizse null. */
export function parseOddPick(data: unknown, cells: number): number | null {
  if (typeof data !== "object" || data === null) return null;
  const { type, cell } = data as { type?: unknown; cell?: unknown };
  if (type !== "odd_pick" || typeof cell !== "number" || !Number.isInteger(cell)) return null;
  return cell >= 0 && cell < cells ? cell : null;
}

/**
 * Turun sonucu. `picks` cevapların geliş sırasıyla verilir (sunucu saatine göre
 * sıralı): hız ikramiyesi bu sıraya göre dağıtılır.
 */
export function resolveOdd(
  secret: OddSecret,
  picks: readonly { id: string; cell: number }[],
  multiplier = 1,
): OddReveal {
  const seen = new Set<string>();
  const cells: Record<string, number> = {};
  const finders: string[] = [];
  for (const { id, cell } of picks) {
    if (seen.has(id)) continue; // İlk dokunuş kesindir.
    seen.add(id);
    cells[id] = cell;
    if (cell === secret.cell) finders.push(id);
  }
  const gains: Record<string, number> = {};
  finders.forEach((id, rank) => {
    const bonus = ODD_SPEED_BONUS[Math.min(rank, ODD_SPEED_BONUS.length - 1)];
    gains[id] = (ODD_BASE_POINTS + bonus) * multiplier;
  });
  return { cell: secret.cell, base: secret.base, picks: cells, finders, gains };
}

export function applyOddRound(
  state: OddState,
  secret: OddSecret,
  picks: readonly { id: string; cell: number }[],
): OddState {
  const reveal = resolveOdd(secret, picks, oddMultiplier(state.round, state.rounds));
  const scores = { ...state.scores };
  for (const [id, points] of Object.entries(reveal.gains)) scores[id] = (scores[id] ?? 0) + points;
  return { ...state, scores, reveal };
}

/** Süre dolduktan sonra yoldaki dokunuşlar için tanınan pay. */
export const ODD_CLOSE_GRACE_MS = 600;

/**
 * TV'de açılışın sırası (ms, açılış anından): önce halka ve sönen ötekiler,
 * sonra hüküm damgası, sonra bulanlar tek tek, en son puanlar tabloya iner.
 */
export const ODD_STAMP_AT_MS = 500;
export const ODD_FINDERS_AT_MS = 900;
export const ODD_FINDER_STEP_MS = 120;
/** Panoda adıyla görünen bulan sayısı; fazlası "+N" olur. */
export const ODD_VISIBLE_FINDERS = 6;
export const oddPointsLandAt = (finders: number): number =>
  ODD_FINDERS_AT_MS + Math.min(finders, ODD_VISIBLE_FINDERS) * ODD_FINDER_STEP_MS + 200;
/** Telefon sonucu TV'den önce söylemez: puanlar tabloya indikten hemen sonra gösterir. */
export const oddResultAt = (finders: number): number => oddPointsLandAt(finders) + 200;

/** Açılıştan önceki puanlar: tablo, bulanlar listelenene kadar eski hâlini gösterir. */
export const oddScoresBefore = (state: Pick<OddState, "scores" | "reveal">): Record<string, number> =>
  Object.fromEntries(Object.entries(state.scores).map(([id, score]) => [id, score - (state.reveal?.gains[id] ?? 0)]));

/** Turun kapanacağı an: herkes dokunduysa en erken `ODD_MIN_MS`, yoksa süre + pay. */
export const oddCloseAt = (endsAt: number, everyone: boolean): number =>
  everyone ? endsAt - ODD_ROUND_MS + ODD_MIN_MS : endsAt + ODD_CLOSE_GRACE_MS;

/** Sütun harfi (A, B, C …) ve hücrenin koordinatı ("C3"): TV ile telefon aynı adı kullanır. */
export const oddColumnLabel = (col: number): string => String.fromCharCode(65 + col);
export const oddCellLabel = (cell: number, cols: number): string =>
  `${oddColumnLabel(cell % cols)}${Math.floor(cell / cols) + 1}`;

/** Geliş sırasındaki cevaplardan geçerli dokunuşlar (sıra korunur). */
export function oddPicks(
  answers: readonly { playerId: string; data: unknown }[],
  cells: number,
): { id: string; cell: number }[] {
  const picks: { id: string; cell: number }[] = [];
  for (const { playerId, data } of answers) {
    const cell = parseOddPick(data, cells);
    if (cell !== null) picks.push({ id: playerId, cell });
  }
  return picks;
}

/** Sıradaki (0 tabanlı) bulanın alacağı puan: TV'deki "kaçıncı ne alır" listesi için. */
export const oddGainAt = (place: number, multiplier = 1): number =>
  (ODD_BASE_POINTS + ODD_SPEED_BONUS[Math.max(0, Math.min(place, ODD_SPEED_BONUS.length - 1))]) * multiplier;

/** Yanlış hücreye dokunanların sayısı. */
export const oddWrongCount = (reveal: Pick<OddReveal, "picks" | "finders">): number =>
  Object.keys(reveal.picks).length - reveal.finders.length;

export type OddOutcome =
  /** `place` 1 tabanlı: kaçıncı buldu. */
  | { kind: "found"; place: number; gain: number }
  | { kind: "wrong"; cell: number }
  | { kind: "none" };

/** Oyuncunun turdaki sonucu (telefon ekranı için). */
export function oddOutcome(reveal: OddReveal, playerId: string): OddOutcome {
  const place = reveal.finders.indexOf(playerId);
  if (place >= 0) return { kind: "found", place: place + 1, gain: reveal.gains[playerId] ?? 0 };
  const cell = reveal.picks[playerId];
  return cell === undefined ? { kind: "none" } : { kind: "wrong", cell };
}

/**
 * Sunucunun replikleri (`public/fark/ses/<replik>.<dil>.mp3`; metinleri
 * `odd.voice.*` çevirilerinde, ses dosyasıyla birebir aynı).
 */
export const ODD_LINES = ["acilis", "son-tur", "kazanan"] as const;
export type OddLine = (typeof ODD_LINES)[number];
export const oddVoiceUrl = (line: OddLine, locale: string) => `/fark/ses/${line}.${locale}.mp3`;
