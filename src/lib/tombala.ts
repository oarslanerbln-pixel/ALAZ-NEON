/**
 * HENGAME TOMBALA: herkesin kendi kartı var, TV torbadan taş çeker.
 * Bir sıra dolunca 1. çinko, iki sıra 2. çinko, kartın tamamı tombala.
 *
 * Saf: Firestore'a dokunmaz. Torbanın sırası oda belgesine YAZILMAZ (herkese
 * açık); yeri `rooms/{id}/secret/tombala` (bkz. lib/tombalaSecret,
 * docs/guvenlik.md). Kart gizli değildir: oyun ve oyuncu kimliğinden türer,
 * TV ve telefon aynı kartı hesaplar, bu yüzden hiçbir yere yazılmaz ve
 * telefon "bende şu sayı vardı" diyemez.
 */

export const TOMBALA_MAX = 90;
export const TOMBALA_ROWS = 3;
export const TOMBALA_COLS = 9;
/** Her sırada bu kadar sayı var; kartta toplam 15. */
export const TOMBALA_ROW_SIZE = 5;

/** Aşamalar: 0 = 1. çinko, 1 = 2. çinko, 2 = tombala. */
export const TOMBALA_STAGES = 3;
export type TombalaStage = 0 | 1 | 2;
/** Aşamayı kazanana verilen oyun puanı. Aynı çekilişte bilen herkes tam alır. */
export const TOMBALA_STAGE_POINTS = [150, 250, 500] as const;
/** Oyun bitince kartta kapanan her sayı: kazanamayanlar da sıralansın. */
export const TOMBALA_COVER_POINTS = 10;

/** İki taş arasındaki süre (ms); ayar penceresinden seçilir. */
export const TOMBALA_PACES = { calm: 7000, normal: 5500, fast: 4000 } as const;
export type TombalaPace = keyof typeof TOMBALA_PACES;
export const DEFAULT_TOMBALA_PACE: TombalaPace = "normal";
/** İlk geçerli "çinko!"dan sonra aynı taşta bilen diğerleri için beklenen süre. */
export const TOMBALA_CLAIM_GRACE_MS = 1500;
/** Kazananın kutlandığı ara (ms). */
export const TOMBALA_WIN_MS = 6000;

/** 3 sıra × 9 sütun; boş hücre 0. Sütun c, c. onluğun sayılarını taşır. */
export type TombalaCard = number[][];

export interface TombalaState {
  game_id: number;
  /** Çekilen taşlar, çekiliş sırasıyla. */
  drawn: number[];
  /** Şu an aranan aşama. */
  stage: TombalaStage;
  /** Aşama başına kazananlar (oyuncu kimlikleri); kazanılmamış aşama boş dizi. */
  winners: string[][];
  pace_ms: number;
  /** Sıradaki taşın çekileceği an (host saati, ms): süre çubuğu için. */
  next_draw_at: number;
  /** Oyun bitince yazılır: oyuncu → oyun puanı. */
  scores: Record<string, number>;
}

export function paceMs(pace: unknown): number {
  return TOMBALA_PACES[typeof pace === "string" && pace in TOMBALA_PACES ? (pace as TombalaPace) : DEFAULT_TOMBALA_PACE];
}

export function newTombalaState(gameId: number, pace: unknown): TombalaState {
  return { game_id: gameId, drawn: [], stage: 0, winners: [[], [], []], pace_ms: paceMs(pace), next_draw_at: 0, scores: {} };
}

// Kartı üreten tohumlu üreteç: aynı tohum her cihazda aynı kartı verir.
// Sonucu belirleyen çekiliş bununla DEĞİL, host'ta secureRandom ile yapılır.
function seeded(seed: string): () => number {
  let h = 1779033703 ^ seed.length;
  for (let i = 0; i < seed.length; i++) {
    h = Math.imul(h ^ seed.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  let a = h >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffled<T>(items: readonly T[], random: () => number): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** Sütunun sayı aralığı: 1–9, 10–19, …, 70–79, 80–90. */
export function columnRange(col: number): [number, number] {
  if (col === 0) return [1, 9];
  if (col === TOMBALA_COLS - 1) return [80, TOMBALA_MAX];
  return [col * 10, col * 10 + 9];
}

/** Oyuncunun kartının tohumu. */
export const tombalaSeed = (gameId: number, playerId: string) => `${gameId}:${playerId}`;

/**
 * Geleneksel tombala kartı: her sırada 5 sayı, her sütunda en az 1 en çok 3
 * sayı, sütun içinde yukarıdan aşağı artan.
 */
export function tombalaCard(seed: string): TombalaCard {
  const random = seeded(seed);
  // Sütun başına kaç sayı: önce birer, kalan 6'sı rastgele (en çok 3).
  const counts = Array<number>(TOMBALA_COLS).fill(1);
  for (let extra = TOMBALA_ROWS * TOMBALA_ROW_SIZE - TOMBALA_COLS; extra > 0; ) {
    const col = Math.floor(random() * TOMBALA_COLS);
    if (counts[col] < TOMBALA_ROWS) {
      counts[col]++;
      extra--;
    }
  }
  // Sıralara dağıt: kalabalık sütun önce, her seferinde en çok yeri kalan
  // sıralara. Böylece her sıra tam 5 sayıyla biter.
  const need = Array<number>(TOMBALA_ROWS).fill(TOMBALA_ROW_SIZE);
  const rowsOf: number[][] = Array.from({ length: TOMBALA_COLS }, () => []);
  const order = shuffled([...Array(TOMBALA_COLS).keys()], random).sort((a, b) => counts[b] - counts[a]);
  for (const col of order) {
    const rows = shuffled([...Array(TOMBALA_ROWS).keys()], random)
      .sort((a, b) => need[b] - need[a])
      .slice(0, counts[col]);
    for (const row of rows) need[row]--;
    rowsOf[col] = rows.sort((a, b) => a - b);
  }
  const card: TombalaCard = Array.from({ length: TOMBALA_ROWS }, () => Array<number>(TOMBALA_COLS).fill(0));
  for (let col = 0; col < TOMBALA_COLS; col++) {
    const [low, high] = columnRange(col);
    const pool = shuffled(
      Array.from({ length: high - low + 1 }, (_, i) => low + i),
      random,
    );
    const numbers = pool.slice(0, counts[col]).sort((a, b) => a - b);
    rowsOf[col].forEach((row, i) => {
      card[row][col] = numbers[i];
    });
  }
  return card;
}

/** Karttaki 15 sayı. */
export function cardNumbers(card: TombalaCard): number[] {
  return card.flat().filter((n) => n > 0);
}

/** Her sırada henüz çekilmemiş kaç sayı kaldı. */
export function rowsMissing(card: TombalaCard, drawn: readonly number[]): number[] {
  const seen = new Set(drawn);
  return card.map((row) => row.filter((n) => n > 0 && !seen.has(n)).length);
}

/** Aşamaya kaç taş kaldı (0 = aşama tamam): en yakın `stage + 1` sıranın eksiği. */
export function missingForStage(card: TombalaCard, drawn: readonly number[], stage: TombalaStage): number {
  return rowsMissing(card, drawn)
    .sort((a, b) => a - b)
    .slice(0, stage + 1)
    .reduce((sum, n) => sum + n, 0);
}

export function stageReached(card: TombalaCard, drawn: readonly number[], stage: TombalaStage): boolean {
  return missingForStage(card, drawn, stage) === 0;
}

/** Torba: 1–90, karışık. `random` host'ta `secureRandom` olmalı. */
export function shuffleBag(random: () => number): number[] {
  return shuffled(
    Array.from({ length: TOMBALA_MAX }, (_, i) => i + 1),
    random,
  );
}

/** Kayıtlı torba geçerli mi (1–90'ın tam bir sıralaması). */
export function isTombalaBag(value: unknown): value is number[] {
  return (
    Array.isArray(value) &&
    value.length === TOMBALA_MAX &&
    new Set(value).size === TOMBALA_MAX &&
    value.every((n) => Number.isInteger(n) && n >= 1 && n <= TOMBALA_MAX)
  );
}

/**
 * Sıradaki taş. Torba kayıtla uyuşmuyorsa (yenileme, bozuk kayıt) çekilmemiş
 * en küçük sıradaki taşı verir; torba bittiyse null.
 */
export function nextNumber(bag: readonly number[], drawn: readonly number[]): number | null {
  const seen = new Set(drawn);
  return bag.find((n) => !seen.has(n)) ?? null;
}

/** Cevapları ayıran anahtar: aşama başına bir "çinko!" hakkı. */
export function tombalaRoundKey(state: Pick<TombalaState, "game_id" | "stage">): string {
  return `tombala-${state.game_id}-${state.stage}`;
}

/** Telefonun gönderdiği "çinko!" / "tombala!" bildirimi. */
export const TOMBALA_CLAIM = { type: "tombala_claim" } as const;
export function isTombalaClaim(data: unknown): boolean {
  return typeof data === "object" && data !== null && (data as { type?: unknown }).type === TOMBALA_CLAIM.type;
}

/**
 * Bildirenlerden gerçekten aşamayı tamamlamış olanlar. Kartı host kendi
 * hesaplar; telefonun söylediğine güvenilmez.
 */
export function validClaimants(state: Pick<TombalaState, "game_id" | "drawn" | "stage">, claimantIds: readonly string[]): string[] {
  return [...new Set(claimantIds)].filter((id) => stageReached(tombalaCard(tombalaSeed(state.game_id, id)), state.drawn, state.stage));
}

export function applyDraw(state: TombalaState, number: number, now: number): TombalaState {
  return { ...state, drawn: [...state.drawn, number], next_draw_at: now + state.pace_ms };
}

/** Aşama kazanıldı: kazananlar yazılır, sıradaki aşamaya geçilir (tombala sondur). */
export function awardStage(state: TombalaState, winnerIds: readonly string[]): TombalaState {
  const winners = state.winners.map((ids, stage) => (stage === state.stage ? [...winnerIds] : ids));
  const stage = Math.min(state.stage + 1, TOMBALA_STAGES - 1) as TombalaStage;
  return { ...state, winners, stage };
}

/** Oyun bitti mi: tombala kazanıldı ya da torba boşaldı. */
export function tombalaOver(state: Pick<TombalaState, "drawn" | "winners">): boolean {
  return state.winners[TOMBALA_STAGES - 1].length > 0 || state.drawn.length >= TOMBALA_MAX;
}

/** Oyun puanı: kazanılan aşamalar + kartta kapanan her sayı. */
export function tombalaScores(state: Pick<TombalaState, "game_id" | "drawn" | "winners">, playerIds: readonly string[]): Record<string, number> {
  const seen = new Set(state.drawn);
  return Object.fromEntries(
    playerIds.map((id) => {
      const covered = cardNumbers(tombalaCard(tombalaSeed(state.game_id, id))).filter((n) => seen.has(n)).length;
      const stages = state.winners.reduce((sum, ids, stage) => sum + (ids.includes(id) ? TOMBALA_STAGE_POINTS[stage] : 0), 0);
      return [id, stages + covered * TOMBALA_COVER_POINTS];
    }),
  );
}

export interface TombalaChaser {
  id: string;
  missing: number;
}

/** Aranan aşamaya en yakın oyuncular (TV'de "1 taşı kaldı!" gerilimi). */
export function closestPlayers(state: Pick<TombalaState, "game_id" | "drawn" | "stage">, playerIds: readonly string[], limit = 3): TombalaChaser[] {
  return playerIds
    .map((id) => ({ id, missing: missingForStage(tombalaCard(tombalaSeed(state.game_id, id)), state.drawn, state.stage) }))
    .sort((a, b) => a.missing - b.missing || a.id.localeCompare(b.id))
    .slice(0, limit);
}

/**
 * Spikerin replikleri (`public/tombala/ses/<replik>.<dil>.mp3`; metinleri
 * `tombala.voice.*` çevirilerinde, ses dosyasıyla birebir aynı). Sayılar ayrı:
 * `numberVoiceUrl`.
 */
export const TOMBALA_LINES = ["acilis", "cinko-1", "cinko-2", "tombala"] as const;
export type TombalaLine = (typeof TOMBALA_LINES)[number];
/** Aşama kazanılınca söylenen replik. */
export const STAGE_LINE: readonly TombalaLine[] = ["cinko-1", "cinko-2", "tombala"];
export const tombalaVoiceUrl = (line: TombalaLine, locale: string) => `/tombala/ses/${line}.${locale}.mp3`;
/** Çekilen sayının okunuşu. */
export const numberVoiceUrl = (n: number, locale: string) => `/tombala/ses/${n}.${locale}.mp3`;
