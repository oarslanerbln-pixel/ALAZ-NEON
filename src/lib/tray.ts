import type { RaceTeamId } from "./race";
import { secureRandom } from "./secureRandom";

/**
 * SON BARDAK — tepsiyi deviren kaybeder (docs/son-bardak.md).
 *
 * Takımlar sırayla tepsiye hafif ya da ağır bir bardak koyar; ağır bardak çok
 * puan, çok risk. Tepsinin gizli bir taşıma sınırı vardır: aşan takım o elde
 * topladığını kaybeder, diğerleri kendi puanını cebe koyar.
 *
 * Saf: Firestore'a dokunmaz. Sınır oda belgesine YAZILMAZ (herkese açık);
 * yeri `rooms/{id}/secret` (bkz. docs/guvenlik.md).
 */

export const TRAY_CHOICES = ["light", "heavy", "pass"] as const;
export type TrayChoice = (typeof TRAY_CHOICES)[number];

export const TRAY_WEIGHT: Record<TrayChoice, number> = { light: 1, heavy: 3, pass: 0 };
/**
 * Ağır bardak üç kat ağır ama iki kat puan: üç kat olunca "hep ağır" oynamak
 * en iyi stratejiydi (benzetim: docs/son-bardak.md).
 */
export const TRAY_POINTS: Record<TrayChoice, number> = { light: 10, heavy: 20, pass: 0 };
/** Tepsinin gizli sınırı bu aralıkta eşit olasılıkla seçilir (ikisi de dahil). */
export const TRAY_LIMIT_MIN = 8;
export const TRAY_LIMIT_MAX = 20;
/** El başına takımın pas hakkı. */
export const TRAY_PASSES = 1;
/**
 * İddia: sırası olmayan takım "şimdi devrilir" der. Tutarsa kazanır, tutmazsa
 * öder. 20.000 oyunluk denemede erken basan kaybetti, gösterilen risk %50'yi
 * geçince basan az da olsa kazandı.
 */
export const TRAY_BET_WIN = 15;
export const TRAY_BET_COST = 5;

/** El sayısı takım sayısının katı: her takım eşit sayıda başlar, sıra avantajı kalmaz. */
export function trayHands(teamCount: number): number {
  return teamCount * Math.max(1, Math.round(4 / Math.max(1, teamCount)));
}

export interface TrayHand {
  /** Tepsideki toplam ağırlık. */
  load: number;
  /** Takım sırası; ilk takım her el kayar. */
  order: readonly string[];
  turn: number;
  /** Bu elde toplanan, henüz cebe girmemiş puan. */
  pot: Readonly<Record<string, number>>;
  passesUsed: Readonly<Record<string, number>>;
  /** Deviren takım; el sürüyorsa null. */
  toppledBy: string | null;
}

/** Tepside duran bardağın türü; ekrandaki dizilim buna göre çizilir. */
export type TrayGlass = Exclude<TrayChoice, "pass">;

/**
 * Oda belgesindeki oyun durumu (`rooms/{id}.tray`). Herkes okur; gizli sınır
 * burada YOK.
 */
export interface TrayState {
  game_id: number;
  teams: RaceTeamId[];
  members: Record<string, RaceTeamId>;
  /** 0'dan başlayan el numarası ve toplam el. */
  hand: number;
  hands: number;
  play: TrayHand;
  /** Önceki ellerden cebe giren puan. */
  banked: Record<string, number>;
  /** El içindeki hamle sayacı; oy anahtarının parçası. */
  move: number;
  /** `bets`: bu hamlede iddiaya giren takımlar. */
  last: { team: RaceTeamId; choice: TrayChoice; bets?: RaceTeamId[] } | null;
  glasses: TrayGlass[];
  vote_ends_at: number;
  winners: RaceTeamId[];
}

/** Bir takımın karar süresi. */
export const TRAY_VOTE_MS = 12_000;

/** @param atLeast tepsinin zaten taşıdığı yük (TV yenilenip sınır kaybolduysa). */
export function drawTrayLimit(random: () => number = secureRandom, atLeast = 0): number {
  const min = Math.min(TRAY_LIMIT_MAX, Math.max(TRAY_LIMIT_MIN, atLeast));
  return min + Math.floor(random() * (TRAY_LIMIT_MAX - min + 1));
}

export function newTrayHand(teams: readonly string[], hand: number): TrayHand {
  const first = teams.length ? hand % teams.length : 0;
  const zero = Object.fromEntries(teams.map((t) => [t, 0]));
  return {
    load: 0,
    order: [...teams.slice(first), ...teams.slice(0, first)],
    turn: 0,
    pot: zero,
    passesUsed: zero,
    toppledBy: null,
  };
}

export function teamOnTurn(hand: TrayHand): string {
  return hand.order[hand.turn % hand.order.length];
}

export function canPass(hand: TrayHand): boolean {
  return hand.passesUsed[teamOnTurn(hand)] < TRAY_PASSES;
}

/**
 * Bardağı koyunca devrilme olasılığı (0–1), salonun bildiği kadarıyla: sınır
 * aralığı herkese açık, tepsi `load` ağırlığı taşıdıysa sınır en az odur.
 * TV'deki sallanma bunu gösterir; gizli sınırı ele vermez.
 */
export function toppleRisk(load: number, choice: TrayChoice): number {
  const weight = TRAY_WEIGHT[choice];
  if (weight === 0) return 0;
  const lowest = Math.max(TRAY_LIMIT_MIN, load);
  const possible = TRAY_LIMIT_MAX - lowest + 1;
  if (possible <= 0) return 1;
  return Math.min(1, Math.max(0, load + weight - lowest) / possible);
}

/** Pas hakkı bitmişse pas hafif bardak sayılır. */
export function effectiveChoice(hand: TrayHand, choice: TrayChoice): TrayChoice {
  return choice === "pass" && !canPass(hand) ? "light" : choice;
}

/** Sıradaki takımın seçimini uygular. */
export function playTray(hand: TrayHand, choice: TrayChoice, limit: number): TrayHand {
  if (hand.toppledBy !== null) return hand;
  const team = teamOnTurn(hand);
  const placed = effectiveChoice(hand, choice);
  if (placed === "pass") {
    return { ...hand, turn: hand.turn + 1, passesUsed: { ...hand.passesUsed, [team]: hand.passesUsed[team] + 1 } };
  }
  const weight = TRAY_WEIGHT[placed];
  const load = hand.load + weight;
  if (load > limit) return { ...hand, load, toppledBy: team, pot: { ...hand.pot, [team]: 0 } };
  return { ...hand, load, turn: hand.turn + 1, pot: { ...hand.pot, [team]: hand.pot[team] + TRAY_POINTS[placed] } };
}

/** En çok oyu alan seçim; eşitlikte daha güvenlisi, hiç oy yoksa hafif bardak. */
export function tallyTrayVote(votes: readonly TrayChoice[]): TrayChoice {
  const safest: readonly TrayChoice[] = ["light", "heavy", "pass"];
  const count = (c: TrayChoice) => votes.filter((v) => v === c).length;
  return safest.reduce((best, c) => (count(c) > count(best) ? c : best), "light");
}

/** Telefondan gelen oy (kurcalanmış olabilir): geçerli seçim ya da `null`. */
export function parseTrayVote(data: Record<string, unknown> | null | undefined): TrayChoice | null {
  if (!data || data.type !== "tray_vote") return null;
  return TRAY_CHOICES.find((c) => c === data.choice) ?? null;
}

/** Telefondan gelen "devrilir" iddiası mı. */
export function isTrayBet(data: Record<string, unknown> | null | undefined): boolean {
  return data?.type === "tray_bet";
}

/** Takım bu hamlede iddiaya girebilir mi: sırası değil, tepsi devrilebilir, kaybedecek puanı var. */
export function canBet(state: Pick<TrayState, "play" | "banked">, team: string): boolean {
  return teamOnTurn(state.play) !== team && toppleRisk(state.play.load, "heavy") > 0 && trayTotal(state, team) >= TRAY_BET_COST;
}

/** Odadaki üyelerinin yarısından çoğu "devrilir" diyen takımlar iddiaya girer. */
export function trayBets(
  state: Pick<TrayState, "teams" | "members" | "play" | "banked">,
  bettors: readonly string[],
  present: readonly string[],
): RaceTeamId[] {
  return state.teams.filter((team) => {
    const here = present.filter((id) => state.members[id] === team);
    return canBet(state, team) && here.filter((id) => bettors.includes(id)).length * 2 > here.length;
  });
}

/** Oyların `answers` anahtarı: oyun, el ve hamle başına tek oy kümesi. */
export function trayRoundKey(state: Pick<TrayState, "game_id" | "hand" | "move">): string {
  return `tray-${state.game_id}-${state.hand}-${state.move}`;
}

/** Takımın göstereceği puan: cepteki + bu elde toplanan. */
export function trayTotal(state: Pick<TrayState, "banked" | "play">, team: string): number {
  return (state.banked[team] ?? 0) + (state.play.pot[team] ?? 0);
}

/** Elin toplanan puanı cebe girer (devirenin payı zaten sıfır). */
export function bankHand(state: Pick<TrayState, "teams" | "banked" | "play">): Record<string, number> {
  return Object.fromEntries(state.teams.map((t) => [t, trayTotal(state, t)]));
}

/** Sıradaki takımın hamlesini ve iddiaları oda durumuna işler. */
export function applyTrayMove(state: TrayState, choice: TrayChoice, limit: number, bets: readonly RaceTeamId[] = []): TrayState {
  const team = teamOnTurn(state.play) as RaceTeamId;
  const placed = effectiveChoice(state.play, choice);
  const play = playTray(state.play, placed, limit);
  const banked = { ...state.banked };
  const pot = { ...play.pot };
  for (const bettor of bets) {
    if (play.toppledBy) banked[bettor] = (banked[bettor] ?? 0) + TRAY_BET_WIN;
    else {
      // Önce cepten ödenir; cep yetmezse eldeki puandan.
      const fromBank = Math.min(TRAY_BET_COST, banked[bettor] ?? 0);
      banked[bettor] = (banked[bettor] ?? 0) - fromBank;
      pot[bettor] = Math.max(0, (pot[bettor] ?? 0) - (TRAY_BET_COST - fromBank));
    }
  }
  return {
    ...state,
    play: { ...play, pot },
    banked,
    last: { team, choice: placed, bets: [...bets] },
    glasses: placed === "pass" ? state.glasses : [...state.glasses, placed],
  };
}

export interface TrayStanding {
  team: RaceTeamId;
  points: number;
  rank: number;
}

/** Puana göre sıralama; eşit puan aynı sıra. */
export function trayStandings(points: Readonly<Record<string, number>>, teams: readonly RaceTeamId[]): TrayStanding[] {
  const rows = teams.map((team) => ({ team, points: points[team] ?? 0 })).sort((a, b) => b.points - a.points);
  return rows.map((row) => ({ ...row, rank: 1 + rows.filter((other) => other.points > row.points).length }));
}

/** En çok puan; eşitlikte ortak galibiyet, kimse puan almadıysa kazanan yok. */
export function trayWinners(points: Readonly<Record<string, number>>, teams: readonly RaceTeamId[]): RaceTeamId[] {
  return trayStandings(points, teams)
    .filter((s) => s.rank === 1 && s.points > 0)
    .map((s) => s.team);
}
