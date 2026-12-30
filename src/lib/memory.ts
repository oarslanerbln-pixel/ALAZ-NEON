/**
 * AKLINDA TUT — TV'de dört ışık sırayla yanar; herkes aynı sırayı telefonunda
 * ezberden tekrarlar. Dizi her tur bir ışık uzar.
 *
 * Saf mantık. Dizi tur açılırken host'ta `secureRandom` ile üretilir ve
 * açılışa kadar yalnız `rooms/{id}/secret/memory` içinde durur (bkz.
 * `lib/roundSecret`): oda belgesinde olsaydı telefondan okunurdu. Cevaplar
 * `answers`'ta; telefon tek seferde bütün diziyi gönderir.
 */

export const MEMORY_PADS = 4;
/** Işıkların notaları (sol majör akoru: sol, si, re, ince sol). */
export const MEMORY_TONES_HZ: readonly number[] = [392, 494, 587, 784];
export const MEMORY_ROUNDS = 6;
/** İlk turun dizi boyu; her tur bir uzar. */
export const MEMORY_FIRST_LENGTH = 3;
/** Gösterim başlamadan önceki "hazır ol" payı. */
export const MEMORY_LEAD_MS = 1_800;
/** Bir ışığın yanık kaldığı ve ardından sönük kaldığı süre. */
export const MEMORY_ON_MS = 520;
export const MEMORY_OFF_MS = 230;
/** Cevap süresi: sabit pay + ışık başına ek. */
export const MEMORY_INPUT_BASE_MS = 6_000;
export const MEMORY_INPUT_PER_PAD_MS = 1_200;
export const MEMORY_AFTER_ALL_MS = 600;
export const MEMORY_REVEAL_MS = 7_500;
export const MEMORY_PAD_POINTS = 10;
export const MEMORY_PERFECT_BONUS = 50;
export const MEMORY_FINAL_MULTIPLIER = 2;

export interface MemoryReveal {
  sequence: number[];
  /** Oyuncu → baştan kaç ışığı doğru sıraladı (cevap vermeyen yok). */
  correct: Record<string, number>;
  /** Oyuncu → bu turda kazandığı puan (0 dahil değil). */
  gains: Record<string, number>;
}

export interface MemoryState {
  game_id: number;
  /** 0 tabanlı tur. */
  round: number;
  rounds: number;
  /** Bu turun dizi boyu (dizinin kendisi gizli). */
  length: number;
  /** Gösterim biter, telefonlar açılır. */
  show_ends_at: number;
  input_ends_at: number;
  scores: Record<string, number>;
  /** Yalnız `memory_reveal` ve sonrasında dolu. */
  reveal: MemoryReveal | null;
}

export const newMemoryState = (gameId: number): MemoryState => ({
  game_id: gameId,
  round: 0,
  rounds: MEMORY_ROUNDS,
  length: MEMORY_FIRST_LENGTH,
  show_ends_at: 0,
  input_ends_at: 0,
  scores: {},
  reveal: null,
});

export const sequenceLength = (round: number): number => MEMORY_FIRST_LENGTH + round;

/** Dizinin TV'de oynatılma süresi (hazırlık payı dahil). */
export const showMs = (length: number): number => MEMORY_LEAD_MS + length * (MEMORY_ON_MS + MEMORY_OFF_MS);

export const inputMs = (length: number): number => MEMORY_INPUT_BASE_MS + length * MEMORY_INPUT_PER_PAD_MS;

/** Gösterimin `elapsed` anında yanan ışık; arada ve dışında null. */
export function padAt(sequence: readonly number[], elapsed: number): { index: number; pad: number } | null {
  const t = elapsed - MEMORY_LEAD_MS;
  if (t < 0) return null;
  const step = MEMORY_ON_MS + MEMORY_OFF_MS;
  const index = Math.floor(t / step);
  if (index >= sequence.length || t - index * step >= MEMORY_ON_MS) return null;
  return { index, pad: sequence[index] };
}

/** Rastgele dizi; aynı ışık üç kez üst üste gelmez. `random` [0, 1) verir. */
export function makeSequence(length: number, random: () => number): number[] {
  const sequence: number[] = [];
  while (sequence.length < length) {
    const n = sequence.length;
    let pad = Math.floor(random() * MEMORY_PADS);
    // Üçüncü tekrar yerine komşu ışıklardan biri: döngü hiçbir sayı üretecinde takılmaz.
    if (n >= 2 && sequence[n - 1] === pad && sequence[n - 2] === pad) {
      pad = (pad + 1 + Math.floor(random() * (MEMORY_PADS - 1))) % MEMORY_PADS;
    }
    sequence.push(pad);
  }
  return sequence;
}

export const isMemorySequence = (value: unknown, length: number): value is number[] =>
  Array.isArray(value) &&
  value.length === length &&
  value.every((pad) => Number.isInteger(pad) && pad >= 0 && pad < MEMORY_PADS);

export const memoryMultiplier = (round: number, rounds: number): number =>
  round === rounds - 1 ? MEMORY_FINAL_MULTIPLIER : 1;

export function openMemoryRound(state: MemoryState, round: number, now: number): MemoryState {
  const length = sequenceLength(round);
  const show = now + showMs(length);
  return { ...state, round, length, show_ends_at: show, input_ends_at: show + inputMs(length), reveal: null };
}

export const memoryRoundKey = (state: Pick<MemoryState, "game_id" | "round">): string =>
  `memory-${state.game_id}-${state.round}`;

/** `answers` kaydındaki dizi (dizi boyundan uzun olamaz); geçersizse null. */
/**
 * `answers` kaydına yazılan dizi: rakam dizgisi ("0312"). Cevap zarfı yalnız düz
 * değer taşır (bkz. lib/answerWrites), dizi yazılamaz.
 */
export const encodeMemoryAnswer = (seq: readonly number[]): { type: string; seq: string } => ({
  type: "memory_seq",
  seq: seq.join(""),
});

/** `answers` kaydındaki dizi; geçersizse null. Yarım dizi geçerlidir (süre yetmedi). */
export function parseMemoryAnswer(data: unknown, length: number): number[] | null {
  if (typeof data !== "object" || data === null) return null;
  const { type, seq } = data as { type?: unknown; seq?: unknown };
  if (type !== "memory_seq" || typeof seq !== "string" || seq.length > length || !/^\d*$/.test(seq)) return null;
  const pads = [...seq].map(Number);
  return pads.every((pad) => Number.isInteger(pad) && pad >= 0 && pad < MEMORY_PADS) ? pads : null;
}

/** Baştan itibaren doğru sıralanan ışık sayısı; ilk hatada durur. */
export function correctPrefix(sequence: readonly number[], answer: readonly number[]): number {
  let n = 0;
  while (n < sequence.length && n < answer.length && sequence[n] === answer[n]) n += 1;
  return n;
}

export const scoreMemory = (correct: number, length: number): number =>
  correct * MEMORY_PAD_POINTS + (correct === length ? MEMORY_PERFECT_BONUS : 0);

export function resolveMemory(
  sequence: readonly number[],
  answers: Readonly<Record<string, readonly number[]>>,
  multiplier = 1,
): MemoryReveal {
  const correct: Record<string, number> = {};
  const gains: Record<string, number> = {};
  for (const [id, answer] of Object.entries(answers)) {
    correct[id] = correctPrefix(sequence, answer);
    const points = scoreMemory(correct[id], sequence.length) * multiplier;
    if (points > 0) gains[id] = points;
  }
  return { sequence: [...sequence], correct, gains };
}

export function applyMemoryRound(
  state: MemoryState,
  sequence: readonly number[],
  answers: Readonly<Record<string, readonly number[]>>,
): MemoryState {
  const reveal = resolveMemory(sequence, answers, memoryMultiplier(state.round, state.rounds));
  const scores = { ...state.scores };
  for (const [id, points] of Object.entries(reveal.gains)) scores[id] = (scores[id] ?? 0) + points;
  return { ...state, scores, reveal };
}

/**
 * Sunucunun replikleri (`public/akil/ses/<replik>.<dil>.mp3`; metinleri
 * `memory.voice.*` çevirilerinde, ses dosyasıyla birebir aynı).
 */
export const MEMORY_LINES = ["acilis", "kusursuz", "son-tur", "kazanan"] as const;
export type MemoryLine = (typeof MEMORY_LINES)[number];
export const memoryVoiceUrl = (line: MemoryLine, locale: string) => `/akil/ses/${line}.${locale}.mp3`;

// ── Ekranların zamanlaması ve görünümü (TV + telefon) ──

/** Süre dolduktan sonra telefonların yarım dizisini bekleme payı. */
export const MEMORY_CLOSE_GRACE_MS = 1_200;
/** Telefon yarım diziyi süre bitmeden bu kadar önce kendiliğinden yollar. */
export const MEMORY_PARTIAL_SEND_MS = 400;
/** Açılışta önce doğru dizi görünür; oyuncu satırları (ve tablo) bundan sonra gelir. */
export const MEMORY_ROWS_DELAY_MS = 1_600;
/** Telefon kendi sonucunu TV satırları gösterdikten sonra söyler. */
export const MEMORY_RESULT_DELAY_MS = 2_200;

/** Gösterimin `elapsed` anına kadar yanmaya başlamış ışık sayısı (hangileri olduğu değil). */
export function playedCount(length: number, elapsed: number): number {
  const t = elapsed - MEMORY_LEAD_MS;
  if (t < 0) return 0;
  return Math.min(length, Math.floor(t / (MEMORY_ON_MS + MEMORY_OFF_MS)) + 1);
}

/** Bir sonraki yanma/sönme anına kalan süre (ms); gösterim bittiyse null. */
export function nextPadEdge(length: number, elapsed: number): number | null {
  const t = elapsed - MEMORY_LEAD_MS;
  if (t < 0) return -t;
  const step = MEMORY_ON_MS + MEMORY_OFF_MS;
  const index = Math.floor(t / step);
  if (index >= length) return null;
  const within = t - index * step;
  if (within < MEMORY_ON_MS) return MEMORY_ON_MS - within;
  return index + 1 < length ? step - within : null;
}

/**
 * Turun telefondaki saatleri — telefonun KENDİ saatiyle (bkz. lib/countdown).
 * Turun açıldığını canlı gördüyse (`live`) süreler o andan sayılır; sayfa tur
 * ortasında açıldıysa host'un yazdığı anlara güvenilir ama tam süreyi aşamaz.
 */
export function memoryPhoneClock(
  state: Pick<MemoryState, "length" | "show_ends_at" | "input_ends_at">,
  seenAt: number,
  live: boolean,
): { showEndsAt: number; inputEndsAt: number } {
  const show = seenAt + showMs(state.length);
  const input = show + inputMs(state.length);
  if (live) return { showEndsAt: show, inputEndsAt: input };
  return {
    showEndsAt: Math.min(show, Math.max(seenAt, state.show_ends_at)),
    inputEndsAt: Math.min(input, Math.max(seenAt, state.input_ends_at)),
  };
}

/** Turun cevapları: oyuncu → dizi. Geçersiz kayıt yok sayılır, oyuncu başına ilk geçerli cevap. */
export function memoryAnswers(
  answers: readonly { playerId: string; data: unknown }[],
  length: number,
): Record<string, number[]> {
  const byPlayer: Record<string, number[]> = {};
  for (const answer of answers) {
    if (answer.playerId in byPlayer) continue;
    const seq = parseMemoryAnswer(answer.data, length);
    if (seq) byPlayer[answer.playerId] = seq;
  }
  return byPlayer;
}

/** Açılıştaki turun puanları eklenmeden önceki tablo (satırlar görünene kadar TV bunu gösterir). */
export function memoryScoresBefore(state: Pick<MemoryState, "scores" | "reveal">): Record<string, number> {
  if (!state.reveal) return state.scores;
  const scores = { ...state.scores };
  for (const [id, points] of Object.entries(state.reveal.gains)) scores[id] = (scores[id] ?? 0) - points;
  return scores;
}

export interface MemoryRevealRow {
  id: string;
  /** Baştan doğru sıralanan ışık; cevap vermediyse null. */
  correct: number | null;
  gain: number;
  perfect: boolean;
}

/**
 * Açılış satırları: en çok doğru bilen üstte, cevap vermeyenler sonda; eşitlikte
 * `playerIds` sırası korunur.
 */
export function memoryRevealRows(reveal: MemoryReveal, playerIds: readonly string[]): MemoryRevealRow[] {
  const length = reveal.sequence.length;
  const rows = playerIds.map((id): MemoryRevealRow => {
    const correct = id in reveal.correct ? reveal.correct[id] : null;
    return { id, correct, gain: reveal.gains[id] ?? 0, perfect: correct === length && length > 0 };
  });
  const weight = (row: MemoryRevealRow) => (row.correct === null ? -1 : row.correct);
  return rows
    .map((row, index) => ({ row, index }))
    .sort((a, b) => weight(b.row) - weight(a.row) || a.index - b.index)
    .map(({ row }) => row);
}

/** Açılışın hükmü: hatasız tekrarlayan var, en iyi yarım dizi ya da hiç doğru yok. */
export type MemoryVerdict = { kind: "perfect" | "best" | "none"; correct: number };

export function memoryVerdict(rows: readonly MemoryRevealRow[]): MemoryVerdict {
  const correct = Math.max(0, ...rows.map((row) => row.correct ?? 0));
  if (rows.some((row) => row.perfect)) return { kind: "perfect", correct };
  return { kind: correct > 0 ? "best" : "none", correct };
}

/** Bu açılışta diziyi hatasız tekrarlayan var mı? */
export const anyPerfect = (reveal: MemoryReveal): boolean =>
  reveal.sequence.length > 0 && Object.values(reveal.correct).some((n) => n === reveal.sequence.length);
