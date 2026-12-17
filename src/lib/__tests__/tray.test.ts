import { describe, expect, it } from "vitest";

import type { RaceTeamId } from "../race";
import {
  TRAY_BET_COST,
  TRAY_BET_WIN,
  TRAY_LIMIT_MAX,
  TRAY_LIMIT_MIN,
  applyTrayMove,
  bankHand,
  canBet,
  canPass,
  drawTrayLimit,
  newTrayHand,
  parseTrayVote,
  playTray,
  tallyTrayVote,
  teamOnTurn,
  toppleRisk,
  trayBets,
  trayHands,
  trayRoundKey,
  trayStandings,
  trayTotal,
  trayWinners,
  type TrayChoice,
  type TrayState,
} from "../tray";

const play = (choices: TrayChoice[], limit: number, teams = ["a", "b"], hand = 0) =>
  choices.reduce((h, c) => playTray(h, c, limit), newTrayHand(teams, hand));

describe("SON BARDAK", () => {
  it("sınır aralığın iki ucunu da kapsar", () => {
    expect(drawTrayLimit(() => 0)).toBe(TRAY_LIMIT_MIN);
    expect(drawTrayLimit(() => 0.999999)).toBe(TRAY_LIMIT_MAX);
  });

  it("sıra döner, ağır bardak iki kat puan; başlayan takım her el kayar", () => {
    const h = play(["light", "heavy"], 20);
    expect(h.pot).toEqual({ a: 10, b: 20 });
    expect(h.load).toBe(4);
    expect(teamOnTurn(h)).toBe("a");
    expect(teamOnTurn(newTrayHand(["a", "b", "c"], 4))).toBe("b");
  });

  it("deviren takım o elin puanını kaybeder, diğeri korur; el biter", () => {
    const h = play(["heavy", "heavy", "heavy"], 8);
    expect(h.toppledBy).toBe("a");
    expect(h.pot).toEqual({ a: 0, b: 20 });
    expect(playTray(h, "heavy", 8)).toBe(h);
  });

  it("her takım eşit sayıda el başlatır", () => {
    expect([2, 3, 4].map(trayHands)).toEqual([4, 3, 4]);
  });

  it("tam sınırda durur, bir fazlasında devrilir", () => {
    expect(play(["heavy", "heavy", "light", "light"], 8).toppledBy).toBeNull();
    expect(play(["heavy", "heavy", "light", "light", "light"], 8).toppledBy).toBe("a");
  });

  it("el başına bir pas; ikincisi hafif bardak sayılır", () => {
    const once = play(["pass", "light"], 20);
    expect(canPass(once)).toBe(false);
    expect(playTray(once, "pass", 20).pot.a).toBe(10);
  });

  it("risk gizli sınırı değil, yalnız bilinen aralığı yansıtır", () => {
    expect(toppleRisk(0, "heavy")).toBe(0);
    expect(toppleRisk(8, "light")).toBeCloseTo(1 / 13);
    expect(toppleRisk(8, "heavy")).toBeCloseTo(3 / 13);
    expect(toppleRisk(TRAY_LIMIT_MAX, "light")).toBe(1);
    expect(toppleRisk(15, "pass")).toBe(0);
  });

  it("kaybolan sınır yeniden çekilirken taşınan yükün altına inmez", () => {
    expect(drawTrayLimit(() => 0, 15)).toBe(15);
    expect(drawTrayLimit(() => 0.999999, TRAY_LIMIT_MAX)).toBe(TRAY_LIMIT_MAX);
  });

  it("oy: çoğunluk kazanır, eşitlikte güvenli olan, oy yoksa hafif", () => {
    expect(tallyTrayVote(["heavy", "heavy", "light"])).toBe("heavy");
    expect(tallyTrayVote(["heavy", "light"])).toBe("light");
    expect(tallyTrayVote(["pass"])).toBe("pass");
    expect(tallyTrayVote([])).toBe("light");
  });

  it("kurcalanmış oy sayılmaz", () => {
    expect(parseTrayVote({ type: "tray_vote", choice: "heavy" })).toBe("heavy");
    for (const bad of [null, {}, { type: "race_vote", choice: "heavy" }, { type: "tray_vote", choice: "toString" }, { type: "tray_vote", choice: 3 }]) {
      expect(parseTrayVote(bad)).toBeNull();
    }
  });
});

describe("SON BARDAK oda durumu", () => {
  const base: TrayState = {
    game_id: 7,
    teams: ["fire", "earth"],
    members: {},
    hand: 1,
    hands: 4,
    play: newTrayHand(["fire", "earth"], 0),
    banked: { fire: 50, earth: 30 },
    move: 2,
    last: null,
    glasses: [],
    vote_ends_at: 0,
    winners: [],
  };

  it("bardak tepsiye eklenir, pas eklemez; hakkı biten pas hafif bardaktır", () => {
    const one = applyTrayMove(base, "heavy", 20);
    expect(one.glasses).toEqual(["heavy"]);
    expect(one.last).toEqual({ team: "fire", choice: "heavy", bets: [] });
    const two = applyTrayMove(one, "pass", 20);
    expect(two.glasses).toEqual(["heavy"]);
    const three = applyTrayMove(applyTrayMove(two, "light", 20), "pass", 20);
    expect(three.last).toEqual({ team: "earth", choice: "light", bets: [] });
  });

  it("deviren yalnız o elin puanını kaybeder, cepteki durur", () => {
    let s = base;
    for (const c of ["heavy", "heavy", "heavy"] as const) s = applyTrayMove(s, c, 8);
    expect(s.play.toppledBy).toBe("fire");
    expect(bankHand(s)).toEqual({ fire: 50, earth: 50 });
  });

  it("eşit puan aynı sıra ve ortak galibiyet; hiç puan yoksa kazanan yok", () => {
    expect(trayStandings({ fire: 20, earth: 40, air: 40 }, ["fire", "earth", "air"]).map((s) => s.rank)).toEqual([1, 1, 3]);
    expect(trayWinners({ fire: 20, earth: 40, air: 40 }, ["fire", "earth", "air"])).toEqual(["earth", "air"]);
    expect(trayWinners({}, ["fire", "earth"])).toEqual([]);
  });

  it("oy anahtarı oyun, el ve hamleye özeldir", () => {
    expect(trayRoundKey(base)).toBe("tray-7-1-2");
  });
});

describe("iddia (bekleyen takımlar)", () => {
  const members: Record<string, RaceTeamId> = { a: "fire", b: "earth", c: "earth", d: "earth" };
  const state: TrayState = {
    game_id: 1, teams: ["fire", "earth"], members, hand: 0, hands: 4, move: 0, last: null, glasses: [], vote_ends_at: 0, winners: [],
    play: { ...newTrayHand(["fire", "earth"], 0), load: 12, pot: { fire: 20, earth: 10 } },
    banked: { fire: 0, earth: 0 },
  };

  it("yalnız sırası olmayan, kaybedecek puanı olan takıma ve tepsi devrilebilirken açılır", () => {
    expect(canBet(state, "earth")).toBe(true);
    expect(canBet(state, "fire")).toBe(false);
    expect(canBet({ ...state, play: { ...state.play, load: 0 } }, "earth")).toBe(false);
    expect(canBet({ ...state, play: { ...state.play, pot: { fire: 20, earth: 0 } } }, "earth")).toBe(false);
  });

  it("takımın odadaki yarısından çoğu isterse girer; sıradaki takımın oyu sayılmaz", () => {
    expect(trayBets(state, ["b"], ["a", "b", "c", "d"])).toEqual([]);
    expect(trayBets(state, ["a", "b", "c"], ["a", "b", "c", "d"])).toEqual(["earth"]);
    expect(trayBets(state, ["b"], ["a", "b"])).toEqual(["earth"]);
  });

  it("tutarsa puan cebe girer, tutmazsa cepten ya da eldeki puandan ödenir", () => {
    const won = applyTrayMove(state, "heavy", 12, ["earth"]);
    expect(bankHand(won)).toEqual({ fire: 0, earth: 10 + TRAY_BET_WIN });
    const lost = applyTrayMove(state, "light", 20, ["earth"]);
    expect(bankHand(lost)).toEqual({ fire: 30, earth: 10 - TRAY_BET_COST });
    const fromBank = applyTrayMove({ ...state, banked: { fire: 0, earth: 3 } }, "light", 20, ["earth"]);
    expect(fromBank.banked.earth).toBe(0);
    expect(trayTotal(fromBank, "earth")).toBe(8);
  });
});
