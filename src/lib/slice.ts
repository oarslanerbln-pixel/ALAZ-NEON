/**
 * SON DİLİM: vitrinde her tatlıdan tek dilim kaldı. Herkes gizlice birine
 * uzanır; bir tatlıya tek kişi uzandıysa puanını alır, iki ya da daha çok
 * kişi uzandıysa kimse alamaz.
 *
 * Saf: Firestore'a dokunmaz. Seçimler `answers`'ta durur (yalnız sahibi ve
 * host okur); açılışa kadar oda belgesine yazılmaz. Vitrini host kurar,
 * karıştırma `secureRandom` ile yapılır.
 */

/** Görseli olan tatlı sayısı (`public/dilim/tatli-<n>.webp`, 0'dan başlar). */
export const SLICE_DESSERTS = 9;
export const SLICE_ROUNDS = 6;
/** Seçim süresi (ms). */
export const SLICE_PICK_MS = 15_000;
/** Herkes seçse bile vitrin en az bu kadar açık kalır. */
export const SLICE_MIN_PICK_MS = 3_000;
/** Bir tabağın açılış süresi (ms): TV tabakları ucuzdan pahalıya tek tek açar. */
export const SLICE_PLATE_REVEAL_MS = 1_700;
/** Açılış bittikten sonra puan tablosunun ekranda kaldığı süre. */
export const SLICE_AFTER_REVEAL_MS = 4_000;
export const SLICE_MIN_PLATES = 3;
/** Son tur çift puan. */
export const SLICE_FINAL_MULTIPLIER = 2;

export interface SlicePlate {
  /** Tatlı görseli (0…SLICE_DESSERTS-1). */
  dessert: number;
  points: number;
}

export interface SliceReveal {
  /** Oyuncu → uzandığı tabağın sırası. Seçmeyen burada yok. */
  picks: Record<string, number>;
  /** Oyuncu → bu turda kazandığı puan (yalnız tek başına uzananlar). */
  gains: Record<string, number>;
}

export interface SliceState {
  game_id: number;
  /** 0'dan başlar. */
  round: number;
  rounds: number;
  plates: SlicePlate[];
  /** Seçimin kapanacağı an (host saati, ms). */
  pick_ends_at: number;
  /** Oyuncu → toplam puan. */
  scores: Record<string, number>;
  /** Yalnız açılışta dolu. */
  reveal: SliceReveal | null;
}

/**
 * Vitrindeki tabak sayısı: oyuncudan az, ama kimse aç kalmasın diye çok da az
 * değil. 2–3 oyuncu 3, 4–5 oyuncu 4, 8 oyuncu 6, 12 ve üstü 9 tabak.
 */
export function platesFor(playerCount: number): number {
  return Math.max(SLICE_MIN_PLATES, Math.min(SLICE_DESSERTS, Math.ceil(playerCount * 0.6) + 1));
}

function shuffled<T>(items: readonly T[], random: () => number): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export const isFinalSliceRound = (round: number, rounds: number) => round === rounds - 1;

/**
 * Turun vitrini: rastgele tatlılar, puanlar 10'dan başlayıp onar artar; son
 * turda iki katı. Tabaklar ucuzdan pahalıya sıralı döner. `random` host'ta
 * `secureRandom` olmalı.
 */
export function dealPlates(playerCount: number, round: number, rounds: number, random: () => number): SlicePlate[] {
  const count = platesFor(playerCount);
  const factor = isFinalSliceRound(round, rounds) ? SLICE_FINAL_MULTIPLIER : 1;
  return shuffled([...Array(SLICE_DESSERTS).keys()], random)
    .slice(0, count)
    .map((dessert, i) => ({ dessert, points: (i + 1) * 10 * factor }));
}

export function newSliceState(gameId: number): SliceState {
  return { game_id: gameId, round: 0, rounds: SLICE_ROUNDS, plates: [], pick_ends_at: 0, scores: {}, reveal: null };
}

/** Yeni turu açar: vitrin kurulur, önceki açılış silinir. */
export function openSliceRound(state: SliceState, round: number, playerCount: number, now: number, random: () => number): SliceState {
  return { ...state, round, plates: dealPlates(playerCount, round, state.rounds, random), pick_ends_at: now + SLICE_PICK_MS, reveal: null };
}

/** Cevapları ayıran anahtar: tur başına tek seçim. */
export function sliceRoundKey(state: Pick<SliceState, "game_id" | "round">): string {
  return `slice-${state.game_id}-${state.round}`;
}

/** Telefonun gönderdiği seçim; geçersizse null. */
export function parseSlicePick(data: unknown, plateCount: number): number | null {
  if (typeof data !== "object" || data === null) return null;
  const { type, plate } = data as { type?: unknown; plate?: unknown };
  if (type !== "slice_pick" || typeof plate !== "number" || !Number.isInteger(plate)) return null;
  return plate >= 0 && plate < plateCount ? plate : null;
}

/** Tabak başına uzananlar (kimlik sırasıyla, kararlı). */
export function reachersByPlate(plateCount: number, picks: Readonly<Record<string, number>>): string[][] {
  const byPlate: string[][] = Array.from({ length: plateCount }, () => []);
  for (const id of Object.keys(picks).sort()) byPlate[picks[id]]?.push(id);
  return byPlate;
}

/** Turun sonucu: yalnız tek başına uzanan, tabağın puanını alır. */
export function resolveSlice(plates: readonly SlicePlate[], picks: Readonly<Record<string, number>>): SliceReveal {
  const gains: Record<string, number> = {};
  reachersByPlate(plates.length, picks).forEach((ids, plate) => {
    if (ids.length === 1) gains[ids[0]] = plates[plate].points;
  });
  return { picks: { ...picks }, gains };
}

/** Seçimleri açar ve puanları işler. */
export function applySliceRound(state: SliceState, picks: Readonly<Record<string, number>>): SliceState {
  const reveal = resolveSlice(state.plates, picks);
  const scores = { ...state.scores };
  for (const [id, gain] of Object.entries(reveal.gains)) scores[id] = (scores[id] ?? 0) + gain;
  return { ...state, reveal, scores };
}

/** Açılışın TV'de süreceği süre: her tabak sırayla, sonunda tablo. */
export function sliceRevealMs(plateCount: number): number {
  return plateCount * SLICE_PLATE_REVEAL_MS + SLICE_AFTER_REVEAL_MS;
}

export interface SliceStanding {
  id: string;
  score: number;
  rank: number;
}

/** Sıralama: puanı eşit olanlar aynı sırayı paylaşır. */
export function sliceStandings(scores: Readonly<Record<string, number>>, playerIds: readonly string[]): SliceStanding[] {
  const rows = playerIds.map((id) => ({ id, score: scores[id] ?? 0 })).sort((a, b) => b.score - a.score || a.id.localeCompare(b.id));
  return rows.map((row) => ({ ...row, rank: 1 + rows.findIndex((other) => other.score === row.score) }));
}

/**
 * Garsonun replikleri (`public/dilim/ses/<replik>.<dil>.mp3`; metinleri
 * `slice.voice.*` çevirilerinde, ses dosyasıyla birebir aynı).
 */
export const SLICE_LINES = ["acilis", "carpisti", "afiyet", "son-tur", "kazanan"] as const;
export type SliceLine = (typeof SLICE_LINES)[number];
export const sliceVoiceUrl = (line: SliceLine, locale: string) => `/dilim/ses/${line}.${locale}.mp3`;
/** Tatlının görseli. */
export const dessertImage = (dessert: number) => `/dilim/tatli-${dessert}.webp`;
