import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { collection, onSnapshot, query, where } from "firebase/firestore";

import { ConfettiCanvas } from "../../../components/ConfettiCanvas";
import { RaceGlyph } from "../../../components/race/RaceGlyph";
import { TVScaleFrame } from "../../../components/TVScaleFrame";
import { preloadTrayAssets } from "../../../components/tray/trayAssets";
import { sceneOf } from "../../../components/tray/trayScenes";
import { DROP_MS, TrayStage } from "../../../components/tray/TrayStage";
import { useLocale } from "../../../hooks/useLocale";
import { SoundManager, sounds } from "../../../lib/audio";
import { db } from "../../../lib/firebase";
import { GAME_CARDS, gameTitle } from "../../../lib/gameCatalog";
import { DURATION, EASE } from "../../../lib/motion";
import { finishNightRound, NIGHT_ROUND_OPEN } from "../../../lib/nightAwards";
import { teamPoints } from "../../../lib/nightLeague";
import { assignRaceTeams, withLateJoiners, type RaceTeamId } from "../../../lib/race";
import {
  TRAY_BET_COST,
  TRAY_BET_WIN,
  TRAY_VOTE_MS,
  applyTrayMove,
  bankHand,
  canBet,
  drawTrayLimit,
  isTrayBet,
  newTrayHand,
  parseTrayVote,
  tallyTrayVote,
  teamOnTurn,
  toppleRisk,
  trayBets,
  trayHands,
  trayRoundKey,
  trayStandings,
  trayWinners,
  type TrayChoice,
  type TrayState,
} from "../../../lib/tray";
import { loadTrayLimit, saveNewTrayLimit } from "../../../lib/traySecret";
import { TOPPLE_TOTAL_MS } from "../../../lib/trayTopple";
import { WAITER_LINES, waiterLine, waiterVoiceUrl, type WaiterLine } from "../../../lib/trayVoice";
import { GameIntroCinematic } from "../components/GameIntroCinematic";
import { HostHeader } from "../components/HostHeader";
import type { HostGameProps } from "../gameDisplays";
import { ToppleResult } from "./ToppleResult";

/** TV temposu (ms). */
const PACE = {
  /** Herkes hemen oy verse bile seçim en az bu kadar ekranda kalır. */
  minVote: 1500,
  /** İddia açıkken bekleyen takımlara düşünecek kadar süre kalır. */
  minBet: 4000,
  /** Takımdan kimse odada değilse beklemeden hafif bardak konur. */
  absent: 2500,
  place: 1900,
} as const;

const TRAY_CARD = GAME_CARDS.find((c) => c.id === "tray")!;

const TEAM_KEY = {
  fire: "race.team.fire",
  earth: "race.team.earth",
  air: "race.team.air",
  water: "race.team.water",
} as const;

interface RoundVotes {
  key: string;
  byPlayer: Record<string, TrayChoice>;
  /** "Devrilir" diyen bekleyen oyuncular. */
  bettors: string[];
}

/** Kalan karar süresi: açıldığı andaki süreden sıfıra iner. */
function VoteBar({ endsAt }: { endsAt: number }) {
  const [left] = useState(() => Math.min(TRAY_VOTE_MS, Math.max(0, endsAt - Date.now())));
  return (
    <motion.div
      className="h-full w-full origin-left rounded-full bg-accent"
      initial={{ scaleX: left / TRAY_VOTE_MS }}
      animate={{ scaleX: 0 }}
      transition={{ duration: left / 1000, ease: "linear" }}
    />
  );
}

/** Garson konuşmaya bardak inerken başlar; devrilmede tepsi düşerken. */
const WAITER_DELAY_MS = 250;
const WAITER_TOPPLE_DELAY_MS = 700;
/** Tepsi yatıp bardaklar kaymaya başlayınca kırılma sesi girer. */
const TOPPLE_SOUND_DELAY_MS = 350;
/** Konuşma balonunun ekranda kaldığı süre (en uzun replik ~4 sn). */
const WAITER_BUBBLE_MS = 4200;

export function HostTrayDisplay({ room, players, updateRoomStatus }: HostGameProps) {
  const { t, locale } = useLocale();
  const tray = room.tray ?? null;
  const status = room.status;

  const [introDone, setIntroDone] = useState(false);
  const [votes, setVotes] = useState<RoundVotes>({ key: "", byPlayer: {}, bettors: [] });

  // Zamanlayıcılar ve dinleyiciler her zaman güncel odayı görsün.
  const latest = useRef({ tray, status, players, roomId: room.id });
  useEffect(() => {
    latest.current = { tray, status, players, roomId: room.id };
  });
  const resolvedKey = useRef("");
  const startedGame = useRef(false);

  const teamName = useCallback((team: string) => t(TEAM_KEY[team as RaceTeamId]), [t]);

  const openVote = useCallback(
    (next: TrayState) =>
      updateRoomStatus("tray_vote", {
        tray: {
          ...next,
          members: withLateJoiners(next, latest.current.players.map((p) => p.id)),
          vote_ends_at: Date.now() + TRAY_VOTE_MS,
        },
        current_round: next.hand + 1,
        total_rounds: next.hands,
      }),
    [updateRoomStatus],
  );

  /** Yeni el: gizli sınır önce saklanır, sonra el odaya yazılır. */
  const startHand = useCallback(
    async (base: TrayState, hand: number) => {
      await saveNewTrayLimit(latest.current.roomId, base.game_id, hand);
      await openVote({ ...base, hand, play: newTrayHand(base.teams, hand), move: 0, last: null, glasses: [] });
    },
    [openVote],
  );

  const finish = useCallback(
    (state: TrayState) => {
      const banked = bankHand(state);
      const winners = trayWinners(banked, state.teams);
      const everyone = Object.keys(state.members);
      // Gece ligi: kazanan takımın her üyesine 10, diğerlerine katılım puanı.
      finishNightRound(latest.current.roomId, teamPoints(everyone.filter((id) => winners.includes(state.members[id])), everyone));
      SoundManager.getInstance().playSFX(sounds.FANFARE, 0.8);
      return updateRoomStatus("tray_finished", {
        tray: { ...state, banked, winners, play: newTrayHand(state.teams, 0), glasses: [], last: null },
      });
    },
    [updateRoomStatus],
  );

  const scene = sceneOf(room.tray_scene);
  useEffect(() => preloadTrayAssets(scene), [scene]);
  useEffect(() => {
    for (const line of WAITER_LINES) SoundManager.getInstance().preload(waiterVoiceUrl(line, locale));
  }, [locale]);

  // Dashboard'dan "lobby" ile açılan odalar için.
  useEffect(() => {
    if (status === "lobby") updateRoomStatus("tray_intro", { tray: null });
  }, [status, updateRoomStatus]);

  // Açılış bitti ve yeterli oyuncu var: takımları kur, ilk eli başlat.
  useEffect(() => {
    if (status !== "tray_intro" || tray || !introDone || players.length < 2 || startedGame.current) return;
    startedGame.current = true;
    const { teams, members } = assignRaceTeams(players.map((p) => p.id));
    const fresh: TrayState = {
      game_id: Date.now(),
      teams,
      members,
      hand: 0,
      hands: trayHands(teams.length),
      play: newTrayHand(teams, 0),
      banked: Object.fromEntries(teams.map((team) => [team, 0])),
      move: 0,
      last: null,
      glasses: [],
      vote_ends_at: 0,
      winners: [],
    };
    startHand(fresh, 0).catch((err) => {
      startedGame.current = false;
      console.error("[HostTray] El başlatılamadı:", err);
    });
  }, [status, tray, introDone, players, startHand]);

  const roundKey = tray ? trayRoundKey(tray) : "";

  // Oylar: yalnız host okur (answers kuralı), hamle başına tek sorgu.
  useEffect(() => {
    if (status !== "tray_vote" || !roundKey) return;
    const q = query(collection(db, "answers"), where("room_id", "==", room.id), where("round_letter", "==", roundKey));
    return onSnapshot(
      q,
      (snap) => {
        const byPlayer: Record<string, TrayChoice> = {};
        const bettors: string[] = [];
        snap.forEach((d) => {
          const a = d.data();
          if (isTrayBet(a.data) && typeof a.player_id === "string") bettors.push(a.player_id);
          const choice = parseTrayVote(a.data);
          if (choice && typeof a.player_id === "string" && !(a.player_id in byPlayer)) byPlayer[a.player_id] = choice;
        });
        setVotes({ key: roundKey, byPlayer, bettors });
      },
      (err) => console.error("[HostTray] Oylar okunamadı:", err),
    );
  }, [status, roundKey, room.id]);

  const roundVotes = useMemo(() => (votes.key === roundKey ? votes.byPlayer : {}), [votes, roundKey]);
  const bettors = useMemo(() => (votes.key === roundKey ? votes.bettors : []), [votes, roundKey]);

  // Oylama: süre dolunca ya da sıradaki takımın odadaki herkesi seçince kapanır.
  useEffect(() => {
    if (status !== "tray_vote" || !tray) return;
    const team = teamOnTurn(tray.play);
    const voters = players.filter((p) => tray.members[p.id] === team).map((p) => p.id);
    const opened = tray.vote_ends_at - TRAY_VOTE_MS;
    let closeAt = tray.vote_ends_at;
    if (voters.length === 0) closeAt = opened + PACE.absent;
    else if (voters.every((id) => id in roundVotes)) {
      const waiting = players.some((p) => {
        const other = tray.members[p.id];
        return other && canBet(tray, other) && !bettors.includes(p.id);
      });
      closeAt = Math.min(closeAt, opened + (waiting ? PACE.minBet : PACE.minVote));
    }

    const timer = setTimeout(async () => {
      if (resolvedKey.current === roundKey) return;
      resolvedKey.current = roundKey;
      const choice = tallyTrayVote(
        Object.keys(roundVotes)
          .filter((id) => tray.members[id] === team)
          .map((id) => roundVotes[id]),
      );
      // Sınır okunamazsa (bağlantı) oyun takılmasın: taşınan yükten yeni sınır.
      const limit = await loadTrayLimit(room.id, tray).catch((err) => {
        console.error("[HostTray] Sınır okunamadı:", err);
        return drawTrayLimit(undefined, tray.play.load);
      });
      // Beklerken personel oyunu bitirmiş olabilir.
      if (latest.current.status !== "tray_vote") return;
      const bets = trayBets(tray, bettors, latest.current.players.map((p) => p.id));
      const next = applyTrayMove(tray, choice, limit, bets);
      await updateRoomStatus(next.play.toppledBy ? "tray_topple" : "tray_place", { tray: next });
    }, Math.max(0, closeAt - Date.now()));
    return () => clearTimeout(timer);
  }, [status, tray, players, roundVotes, bettors, roundKey, room.id, updateRoomStatus]);

  // Bardak kondu ya da devrildi: gösterim bitince sıradaki hamle, el ya da bitiş.
  useEffect(() => {
    if (status !== "tray_place" && status !== "tray_topple") return;
    const timer = setTimeout(
      () => {
        const now = latest.current.tray;
        if (!now || trayRoundKey(now) !== roundKey) return;
        if (status === "tray_place") openVote({ ...now, move: now.move + 1 });
        else if (now.hand + 1 >= now.hands) finish(now);
        else {
          startHand({ ...now, banked: bankHand(now) }, now.hand + 1).catch((err) =>
            console.error("[HostTray] El başlatılamadı:", err),
          );
        }
      },
      status === "tray_place" ? PACE.place : TOPPLE_TOTAL_MS,
    );
    return () => clearTimeout(timer);
  }, [status, roundKey, openVote, startHand, finish]);

  const placedGlass = status === "tray_place" && tray !== null && tray.last?.choice !== "pass";
  const heavyGlass = tray?.last?.choice === "heavy";
  useEffect(() => {
    const audio = SoundManager.getInstance();
    // Ses bardağın tepsiye değdiği ana denk gelir; devrilmede tepsi önce yatar.
    if (status === "tray_topple") {
      const timer = setTimeout(() => audio.playSFX(sounds.TRAY_CRASH, 0.9), TOPPLE_SOUND_DELAY_MS);
      return () => clearTimeout(timer);
    }
    if (!placedGlass) return;
    const timer = setTimeout(() => audio.playSFX(heavyGlass ? sounds.GLASS_HEAVY : sounds.GLASS_LIGHT, 0.7), DROP_MS);
    return () => clearTimeout(timer);
  }, [placedGlass, heavyGlass, status, roundKey]);

  // Devrilme odaya hemen yazılır ama TV önce gösteriyi oynatır: puanlar ve
  // iddialar o ana kadar oylama sırasındaki hâliyle durur, sonucu ele vermez.
  const [before, setBefore] = useState<TrayState | null>(null);
  if (status === "tray_vote" && tray && before !== tray) setBefore(tray);
  const [revealedKey, setRevealedKey] = useState("");
  const reveal = useCallback(() => setRevealedKey(roundKey), [roundKey]);

  const backToLobby = () => updateRoomStatus("night_lobby", { active_game: "none" });

  const handleEndGameEarly = () => {
    if (!tray || status === "tray_finished") {
      backToLobby();
      return;
    }
    resolvedKey.current = roundKey;
    finish(tray);
  };

  const handlePlayAgain = () => {
    setIntroDone(false);
    startedGame.current = false;
    updateRoomStatus("tray_intro", { tray: null, current_round: 0, ...NIGHT_ROUND_OPEN });
  };

  const inPlay = tray !== null && (status === "tray_vote" || status === "tray_place" || status === "tray_topple");
  const finished = status === "tray_finished";
  const active = tray && inPlay ? (status === "tray_vote" ? teamOnTurn(tray.play) : (tray.last?.team ?? null)) : null;
  // Sallanma salonun bildiği riski gösterir (sıradaki ağır bardak); gizli sınırı değil.
  const risk = tray && inPlay ? toppleRisk(tray.play.load, "heavy") : 0;
  const toppledBy = status === "tray_topple" ? (tray?.play.toppledBy ?? null) : null;

  const revealed = toppledBy === null || revealedKey === roundKey;
  const scores = revealed || !before ? tray : before;
  const lostPoints = (toppledBy && before?.play.pot[toppledBy]) || 0;

  // Garson konuşur: her anın repliği bir kez çalar. Bardak konma anı replikten
  // kısa: söz, sıradaki oylama açılsa da bitene ya da yeni replik gelene kadar sürer.
  // Devrilmede balon yok (üstte devrilme şeridi var), ses tepsi düşerken gelir.
  const line = tray ? waiterLine({ status, hand: tray.hand, move: tray.move, choice: tray.last?.choice ?? null, risk }) : null;
  const lineKey = line ? `${roundKey}-${line}` : "";
  const [speech, setSpeech] = useState<{ key: string; line: WaiterLine } | null>(null);
  const [silentKey, setSilentKey] = useState("");
  if (line && speech?.key !== lineKey) setSpeech({ key: lineKey, line });
  useEffect(() => {
    if (!speech) return;
    const audio = SoundManager.getInstance();
    const url = waiterVoiceUrl(speech.line, locale);
    const start = setTimeout(
      () => {
        audio.setMusicDuck(0.35);
        audio.playSFX(url, 0.95);
      },
      speech.line.startsWith("devrildi") ? WAITER_TOPPLE_DELAY_MS : WAITER_DELAY_MS,
    );
    const stop = setTimeout(() => {
      setSilentKey(speech.key);
      audio.setMusicDuck(1);
    }, WAITER_BUBBLE_MS);
    return () => {
      clearTimeout(start);
      clearTimeout(stop);
      audio.stopSound(url);
      audio.setMusicDuck(1);
    };
  }, [speech, locale]);
  const speaking = (inPlay || finished) && speech && silentKey !== speech.key && status !== "tray_topple" ? speech : null;

  let message = "";
  if (tray && active) {
    if (status === "tray_vote") message = t("tray.choosing", teamName(active));
    else if (tray.last?.choice === "pass") message = t("tray.passed", teamName(active));
    else message = t(tray.last?.choice === "heavy" ? "tray.placedHeavy" : "tray.placedLight", teamName(active));
  }

  const teamCard = (team: RaceTeamId) => {
    if (!tray) return null;
    const on = active === team;
    const ids = players.filter((p) => tray.members[p.id] === team).map((p) => p.id);
    const voted = ids.filter((id) => id in roundVotes).length;
    const bet = status !== "tray_vote" && revealed && (tray.last?.bets ?? []).includes(team);
    return (
      <li
        key={team}
        data-testid={`tray-team-${team}`}
        className={`surface rounded-3xl border-2 px-7 py-6 transition-colors duration-200 ${on ? "border-accent" : "border-transparent"}`}
      >
        <div className="flex items-center gap-4">
          <RaceGlyph team={team} size={48} active={on} />
          <p className={`min-w-0 flex-1 truncate text-4xl font-extrabold ${on ? "text-accent" : "text-ink"}`}>{teamName(team)}</p>
        </div>
        <p className="mt-3 text-6xl font-extrabold tabular-nums text-ink">{scores?.banked[team] ?? 0}</p>
        <p className="mt-1 text-2xl tabular-nums text-ink-2">
          {t("tray.inHand", scores?.play.pot[team] ?? 0)}
          {on && status === "tray_vote" ? ` · ${voted}/${ids.length}` : ""}
        </p>
        {bet && (
          <p className="mt-2 text-2xl font-bold tabular-nums text-accent" data-testid={`tray-bet-${team}`}>
            {toppledBy ? t("tray.betWon", TRAY_BET_WIN) : t("tray.betLost", TRAY_BET_COST)}
          </p>
        )}
      </li>
    );
  };

  const fade = {
    initial: { opacity: 0 },
    animate: { opacity: 1 },
    exit: { opacity: 0 },
    transition: { duration: DURATION.base },
  };

  return (
    <TVScaleFrame>
      <div className="relative h-full w-full overflow-hidden">
        {(inPlay || finished) && (
          <TrayStage
            glasses={tray?.glasses ?? []}
            risk={toppledBy ? 1 : risk}
            dropping={placedGlass || toppledBy !== null}
            swaying={inPlay}
            toppling={toppledBy !== null}
            speaking={speaking !== null}
            scene={scene}
          />
        )}

        <div className="pointer-events-none absolute inset-x-0 top-7 z-10 flex justify-center">
          <AnimatePresence>
            {speaking && (
              <motion.p
                key={speaking.key}
                data-testid="tray-speech"
                className="relative max-w-[760px] rounded-3xl bg-ink px-8 py-4 text-center text-3xl font-bold leading-snug text-bg shadow-2xl"
                style={{ transformOrigin: "50% 100%" }}
                initial={{ opacity: 0, scale: 0.85, y: 12 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95 }}
                transition={{ duration: DURATION.fast, ease: EASE.out }}
              >
                {t(`tray.voice.${speaking.line}`)}
                <span aria-hidden className="absolute -bottom-2.5 left-1/2 h-6 w-6 -translate-x-1/2 rotate-45 bg-ink" />
              </motion.p>
            )}
          </AnimatePresence>
        </div>

        <div className="relative flex h-full w-full flex-col px-20 py-12">
          <HostHeader room={room} onEndGameEarly={handleEndGameEarly} onReturnToLobby={backToLobby} />

          <div className="relative min-h-0 flex-1">
            <AnimatePresence mode="wait">
              {!inPlay && !finished && !introDone && (
                <motion.div key="intro" className="h-full w-full" {...fade}>
                  <GameIntroCinematic
                    eyebrow={TRAY_CARD.titlePrefix}
                    title={TRAY_CARD.titleHighlight}
                    subtitle={t("tray.introSubtitle")}
                    roster={players.map((p) => p.nickname)}
                    steps={[
                      { icon: "📱", text: t("tray.introStep1") },
                      { icon: "🍹", text: t("tray.introStep2") },
                      { icon: "💥", text: t("tray.introStep3") },
                    ]}
                    onComplete={() => setIntroDone(true)}
                  />
                </motion.div>
              )}

              {!inPlay && !finished && introDone && (
                <motion.div key="waiting" className="flex h-full w-full flex-col items-center justify-center gap-6 text-center" {...fade}>
                  <h2 className="text-6xl font-extrabold text-ink">{gameTitle("tray")}</h2>
                  <p className="text-3xl text-ink-2">{t("race.needPlayers")}</p>
                </motion.div>
              )}

              {inPlay && tray && (
                <motion.div key="play" className="h-full w-full" {...fade}>
                  <ul className="absolute left-0 top-0 flex w-[420px] flex-col gap-6">{tray.teams.filter((_, i) => i % 2 === 0).map(teamCard)}</ul>
                  <ul className="absolute right-0 top-0 flex w-[420px] flex-col gap-6">{tray.teams.filter((_, i) => i % 2 === 1).map(teamCard)}</ul>

                  <div className="surface absolute bottom-0 left-0 w-[420px] rounded-3xl px-7 py-6">
                    <p className="text-2xl font-semibold tabular-nums text-ink-2" data-testid="tray-hand">
                      {t("tray.hand", tray.hand + 1, tray.hands)}
                    </p>
                    <AnimatePresence mode="wait">
                      <motion.h2
                        key={`${roundKey}-${status}`}
                        data-testid="tray-message"
                        className="mt-1 text-4xl font-extrabold leading-tight text-ink"
                        initial={{ opacity: 0, y: 12 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: DURATION.fast, ease: EASE.out }}
                      >
                        {message}
                      </motion.h2>
                    </AnimatePresence>
                    <div className="mt-4 h-3 overflow-hidden rounded-full bg-surface-2">
                      {status === "tray_vote" && (
                        <VoteBar key={roundKey} endsAt={tray.vote_ends_at} />
                      )}
                    </div>
                  </div>
                </motion.div>
              )}

              {finished && (
                <motion.div key="finished" className="h-full w-full" data-testid="tray-finished" {...fade}>
                  {tray && tray.winners.length > 0 && <ConfettiCanvas trigger autoCannon className="pointer-events-none" />}
                  <div className="surface absolute left-0 top-0 w-[480px] rounded-3xl px-9 py-8">
                    <p className="text-3xl font-semibold text-ink-2">
                      {!tray || tray.winners.length === 0 ? t("race.noWinner") : tray.winners.length > 1 ? t("race.winners") : t("race.winner")}
                    </p>
                    {tray?.winners.map((team) => (
                      <div key={team} className="mt-4 flex items-center gap-5">
                        <RaceGlyph team={team} size={72} active />
                        <h2 className="min-w-0 truncate text-6xl font-extrabold text-accent">{teamName(team)}</h2>
                      </div>
                    ))}
                    <p className="mt-5 line-clamp-4 text-2xl text-ink-2">
                      {players
                        .filter((p) => tray?.winners.includes(tray.members[p.id]))
                        .map((p) => p.nickname)
                        .slice(0, 12)
                        .join(" · ")}
                    </p>
                  </div>
                  <div className="absolute right-0 top-0 flex w-[480px] flex-col gap-4">
                    {tray && (
                      <ol className="flex flex-col gap-3">
                        {trayStandings(tray.banked, tray.teams).map((row) => (
                          <li key={row.team} className="surface flex items-center gap-4 rounded-2xl px-6 py-4 text-3xl">
                            <span className="w-9 font-extrabold tabular-nums text-ink-2">{row.rank}.</span>
                            <RaceGlyph team={row.team} size={36} active={tray.winners.includes(row.team)} />
                            <span className="min-w-0 flex-1 truncate font-semibold text-ink">{teamName(row.team)}</span>
                            <span className="tabular-nums text-ink">{row.points}</span>
                          </li>
                        ))}
                      </ol>
                    )}
                    <button type="button" className="btn-primary mt-4 px-10 py-5 text-3xl" onClick={handlePlayAgain}>
                      {t("race.playAgain")}
                    </button>
                    <button type="button" className="btn-secondary px-10 py-5 text-3xl" onClick={backToLobby}>
                      {t("race.backToLobby")}
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        {toppledBy && (
          <ToppleResult
            key={roundKey}
            shown={revealed}
            onReveal={reveal}
            title={t("tray.toppled", teamName(toppledBy))}
            lost={lostPoints > 0 ? t("tray.lost", lostPoints) : null}
            keep={t("tray.othersKeep")}
          />
        )}
      </div>
    </TVScaleFrame>
  );
}
