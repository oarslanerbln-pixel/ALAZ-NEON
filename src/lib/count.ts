/**
 * KAÇ IŞIK? — TV'de birkaç saniyeliğine ışıklar yanar, herkes kaç tane olduğunu
 * tahmin eder; en yakın tahmin en çok puanı alır.
 *
 * Saf mantık. Işık sayısı tur açılırken host'ta `secureRandom` ile seçilir ve
 * açılışa kadar yalnız `rooms/{id}/secret/count` içinde durur (bkz.
 * `lib/roundSecret`); oda belgesine ancak sonuçla birlikte yazılır. Tahminler
 * `answers`'ta: sahibi ve host okur.
 */

export const COUNT_ROUNDS = 6;
/** Işıkların göründüğü süre. */
export const COUNT_SHOW_MS = 4_500;
/** Işıklar söndükten sonra tahmin için kalan süre. */
export const COUNT_GUESS_MS = 12_000;
/** Herkes tahmin etse de ışıklar sönmeden tur kapanmaz. */
export const COUNT_AFTER_ALL_MS = 800;
/** Açılış: tahminler dizilir, ışıklar tek tek sayılır, puanlar verilir. */
export const COUNT_REVEAL_MS = 9_000;
export const COUNT_MAX_GUESS = 99;
export const COUNT_FULL_POINTS = 100;
export const COUNT_EXACT_BONUS = 50;
export const COUNT_CLOSEST_BONUS = 30;
export const COUNT_FINAL_MULTIPLIER = 2;

/** Turlar ilerledikçe ışık çoğalır: ilk tur sayılabilir, son tur ancak kestirilir. */
const RANGES: readonly (readonly [number, number])[] = [
  [7, 12],
  [11, 18],
  [16, 26],
  [22, 36],
  [30, 48],
  [40, 64],
];

export interface CountReveal {
  count: number;
  /** Işıkların yerleşim tohumu: açılışta TV aynı ışıkları yeniden yakar. */
  seed: number;
  /** Oyuncu → tahmini (tahmin etmeyen yok). */
  guesses: Record<string, number>;
  /** Oyuncu → bu turda kazandığı puan (0 dahil değil). */
  gains: Record<string, number>;
  /** En yakın tahmin(ler)in sahipleri. */
  closest: string[];
}

export interface CountState {
  game_id: number;
  /** 0 tabanlı tur. */
  round: number;
  rounds: number;
  show_ends_at: number;
  guess_ends_at: number;
  scores: Record<string, number>;
  /** Yalnız `count_reveal` ve sonrasında dolu. */
  reveal: CountReveal | null;
}

export const newCountState = (gameId: number): CountState => ({
  game_id: gameId,
  round: 0,
  rounds: COUNT_ROUNDS,
  show_ends_at: 0,
  guess_ends_at: 0,
  scores: {},
  reveal: null,
});

export const countRange = (round: number): readonly [number, number] =>
  RANGES[Math.max(0, Math.min(RANGES.length - 1, round))];

/** Turun ışık sayısı. `random` [0, 1) verir; host'ta `secureRandom`. */
export function pickCount(round: number, random: () => number): number {
  const [low, high] = countRange(round);
  return low + Math.floor(random() * (high - low + 1));
}

export const isLightCount = (value: unknown): value is number =>
  typeof value === "number" && Number.isInteger(value) && value >= 1 && value <= COUNT_MAX_GUESS;

export const countMultiplier = (round: number, rounds: number): number =>
  round === rounds - 1 ? COUNT_FINAL_MULTIPLIER : 1;

export function openCountRound(state: CountState, round: number, now: number): CountState {
  const show = now + COUNT_SHOW_MS;
  return { ...state, round, show_ends_at: show, guess_ends_at: show + COUNT_GUESS_MS, reveal: null };
}

export const countRoundKey = (state: Pick<CountState, "game_id" | "round">): string =>
  `count-${state.game_id}-${state.round}`;

/** `answers` kaydındaki tahmin; geçersizse null. */
export function parseCountGuess(data: unknown): number | null {
  if (typeof data !== "object" || data === null) return null;
  const { type, value } = data as { type?: unknown; value?: unknown };
  if (type !== "count_guess" || typeof value !== "number" || !Number.isInteger(value)) return null;
  return value >= 1 && value <= COUNT_MAX_GUESS ? value : null;
}

/** Tek tahminin puanı: tam isabet ikramiyeli, yarı yarıya şaşan sıfır alır. */
export function scoreGuess(guess: number, count: number): number {
  const error = Math.abs(guess - count);
  if (error === 0) return COUNT_FULL_POINTS + COUNT_EXACT_BONUS;
  return Math.max(0, Math.round(COUNT_FULL_POINTS * (1 - error / (count * 0.5))));
}

export function resolveCount(
  count: number,
  seed: number,
  guesses: Readonly<Record<string, number>>,
  multiplier = 1,
): CountReveal {
  const ids = Object.keys(guesses);
  const best = Math.min(...ids.map((id) => Math.abs(guesses[id] - count)));
  const closest = ids.filter((id) => Math.abs(guesses[id] - count) === best);
  const gains: Record<string, number> = {};
  for (const id of ids) {
    const points = (scoreGuess(guesses[id], count) + (closest.includes(id) ? COUNT_CLOSEST_BONUS : 0)) * multiplier;
    if (points > 0) gains[id] = points;
  }
  return { count, seed, guesses: { ...guesses }, gains, closest };
}

export function applyCountRound(
  state: CountState,
  count: number,
  seed: number,
  guesses: Readonly<Record<string, number>>,
): CountState {
  const reveal = resolveCount(count, seed, guesses, countMultiplier(state.round, state.rounds));
  const scores = { ...state.scores };
  for (const [id, points] of Object.entries(reveal.gains)) scores[id] = (scores[id] ?? 0) + points;
  return { ...state, scores, reveal };
}

export interface Light {
  /** 0–1: sahnenin eni ve boyu içindeki yer. */
  x: number;
  y: number;
  /** 0.7–1.3: boyut çarpanı. */
  size: number;
  /** Süzülme: faz ve hız (ışık yerinde hafifçe gezinir, başka ışığın üstüne binmez). */
  phase: number;
  speed: number;
}

function seeded(seed: number): () => number {
  let a = seed >>> 0 || 1;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Işıkların yerleşimi: tohumdan türer, üst üste binmez (sayılabilir kalsın).
 * `aspect` sahnenin en/boy oranı; uzaklık ona göre ölçülür.
 */
export function lightLayout(seed: number, count: number, aspect = 2): Light[] {
  const random = seeded(seed);
  const lights: Light[] = [];
  // Alan doldukça aralık daralır ama hiç sıfıra inmez.
  let gap = Math.min(0.16, 0.9 / Math.sqrt(count));
  let misses = 0;
  while (lights.length < count) {
    const x = 0.04 + random() * 0.92;
    const y = 0.06 + random() * 0.88;
    const clash = lights.some((l) => Math.hypot((l.x - x) * aspect, l.y - y) < gap);
    if (clash) {
      if (++misses > 60) {
        gap *= 0.9;
        misses = 0;
      }
      continue;
    }
    misses = 0;
    lights.push({ x, y, size: 0.7 + random() * 0.6, phase: random() * Math.PI * 2, speed: 0.5 + random() });
  }
  return lights;
}

/**
 * Sunucunun replikleri (`public/isik/ses/<replik>.<dil>.mp3`; metinleri
 * `count.voice.*` çevirilerinde, ses dosyasıyla birebir aynı).
 */
export const COUNT_LINES = ["acilis", "tam", "son-tur", "kazanan"] as const;
export type CountLine = (typeof COUNT_LINES)[number];
export const countVoiceUrl = (line: CountLine, locale: string) => `/isik/ses/${line}.${locale}.mp3`;
