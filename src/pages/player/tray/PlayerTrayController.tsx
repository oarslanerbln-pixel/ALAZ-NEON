import { useEffect, useState } from "react";
import { motion } from "framer-motion";

import { RaceGlyph } from "../../../components/race/RaceGlyph";
import { SceneBackdrop, DrinkImage, PhoneTray, WaiterHero } from "../../../components/tray/TrayPhoneArt";
import { sceneOf } from "../../../components/tray/trayScenes";
import { useLocale } from "../../../hooks/useLocale";
import { submitAnswer } from "../../../lib/answerWrites";
import { countdownDeadline, remainingMs } from "../../../lib/countdown";
import { gameTitle } from "../../../lib/gameCatalog";
import { haptics } from "../../../lib/haptics";
import type { RaceTeamId } from "../../../lib/race";
import {
  TRAY_BET_COST,
  TRAY_BET_WIN,
  TRAY_POINTS,
  TRAY_VOTE_MS,
  canBet,
  canPass,
  teamOnTurn,
  toppleRisk,
  trayRoundKey,
  trayStandings,
  trayTotal,
  type TrayChoice,
} from "../../../lib/tray";
import { TOPPLE_RESULT_MS } from "../../../lib/trayTopple";
import { PlayerStageScreen } from "../components/PlayerStageScreen";
import type { PlayerGameProps } from "../gameControllers";

const TEAM_KEY = {
  fire: "race.team.fire",
  earth: "race.team.earth",
  air: "race.team.air",
  water: "race.team.water",
} as const;

/** Kalan karar süresi: telefonun kendi saatiyle (bkz. lib/countdown). */
function VoteTimer({ endsAt, live }: { endsAt: number; live: boolean }) {
  const [remaining] = useState(() => {
    const now = Date.now();
    return remainingMs(countdownDeadline({ mountedAt: now, durationMs: TRAY_VOTE_MS, roundEndTime: endsAt, live }), now, TRAY_VOTE_MS);
  });
  return (
    <div className="h-2 overflow-hidden rounded-full bg-surface-2" aria-hidden="true">
      <motion.div
        className="h-full w-full origin-left rounded-full bg-accent"
        initial={{ scaleX: remaining / TRAY_VOTE_MS }}
        animate={{ scaleX: 0 }}
        transition={{ duration: remaining / 1000, ease: "linear" }}
      />
    </div>
  );
}

export function PlayerTrayController({ room, player }: PlayerGameProps) {
  const { t } = useLocale();
  const tray = room.tray ?? null;
  const status = room.status;
  const team = tray?.members[player.id] ?? null;
  const roundKey = tray ? trayRoundKey(tray) : "";
  const title = gameTitle("tray");
  const myTurn = status === "tray_vote" && tray !== null && team !== null && teamOnTurn(tray.play) === team;

  const [votedKey, setVotedKey] = useState("");
  const [voted, setVoted] = useState<TrayChoice>("light");
  const [betKey, setBetKey] = useState("");
  // İlk render'da gördüğümüz hamle ortasından yakalanmış olabilir; sonrakiler canlı.
  const [firstKey] = useState(roundKey);

  useEffect(() => {
    if (myTurn) haptics.tap();
  }, [myTurn, roundKey]);

  const vote = (choice: TrayChoice) => {
    if (!tray || !myTurn || votedKey === roundKey) return;
    setVotedKey(roundKey);
    setVoted(choice);
    // Belge kimliği sabit: aynı hamleye ikinci oy "güncelleme" olur ve kural reddeder.
    submitAnswer({
      id: `${room.id}_${player.id}_${roundKey}`,
      roomId: room.id,
      playerId: player.id,
      round: roundKey,
      roundIndex: tray.hand,
      data: { type: "tray_vote", choice },
    }).catch((err) => console.warn("[PlayerTray] Oy gönderilemedi:", err));
  };

  const bet = () => {
    if (!tray || !team || betKey === roundKey || !canBet(tray, team)) return;
    setBetKey(roundKey);
    haptics.tap();
    submitAnswer({
      id: `${room.id}_${player.id}_${roundKey}`,
      roomId: room.id,
      playerId: player.id,
      round: roundKey,
      roundIndex: tray.hand,
      data: { type: "tray_bet" },
    }).catch((err) => console.warn("[PlayerTray] İddia gönderilemedi:", err));
  };

  // Telefon sonucu TV'deki gösteriden önce söylemez.
  const toppling = status === "tray_topple";
  const [revealedKey, setRevealedKey] = useState("");
  useEffect(() => {
    if (!toppling) return;
    const timer = setTimeout(() => {
      setRevealedKey(roundKey);
      // Tepsi TV'de yere indiği anda telefon da sarsılır.
      haptics.impact();
    }, TOPPLE_RESULT_MS);
    return () => clearTimeout(timer);
  }, [toppling, roundKey]);

  const wonGame = status === "tray_finished" && tray !== null && team !== null && tray.winners.includes(team);
  useEffect(() => {
    if (wonGame) haptics.success();
  }, [wonGame]);

  const badge = (id: RaceTeamId) => (
    <span className="inline-flex items-center gap-2 rounded-full border border-line bg-surface px-4 py-2 text-base font-semibold text-ink">
      <RaceGlyph team={id} size={20} active />
      {t(TEAM_KEY[id])}
      {tray && <span className="tabular-nums text-ink-2">{t("tray.points", trayTotal(tray, id))}</span>}
    </span>
  );

  let screen;
  if (status === "tray_finished" && tray) {
    const standings = trayStandings(tray.banked, tray.teams);
    const mine = standings.find((s) => s.team === team);
    const won = team !== null && tray.winners.includes(team);
    screen = (
      <PlayerStageScreen
        hero={<WaiterHero className="h-72" />}
        eyebrow={title}
        title={won ? t("race.youWon") : t("race.youLost")}
        body={mine ? t("race.yourRank", mine.rank, standings.length) : undefined}
        hint={t("common.followMainScreen")}
      >
        {team && badge(team)}
      </PlayerStageScreen>
    );
  } else if (!tray || (status !== "tray_vote" && status !== "tray_place" && status !== "tray_topple")) {
    screen = <PlayerStageScreen hero={<WaiterHero className="h-80" />} eyebrow={title} title={t("race.getReady")} body={t("tray.introStep1")} waiting />;
  } else if (!team) {
    screen = <PlayerStageScreen hero={<WaiterHero />} eyebrow={title} title={t("race.joinNext")} waiting />;
  } else if (toppling && revealedKey !== roundKey) {
    screen = <PlayerStageScreen hero={<WaiterHero className="h-80" />} eyebrow={t("tray.hand", tray.hand + 1, tray.hands)} title={t("tray.lookAtTv")} />;
  } else if (toppling && tray.play.toppledBy) {
    const mine = tray.play.toppledBy === team;
    screen = (
      <PlayerStageScreen
        hero={
          <motion.div initial={{ rotate: 0, y: -40 }} animate={{ rotate: 118, y: 0 }} transition={{ duration: 0.7, ease: "easeIn" }}>
            <DrinkImage slot={Math.max(0, tray.glasses.length - 1)} glass={tray.glasses.at(-1) ?? "light"} className="h-40" />
          </motion.div>
        }
        tone={mine ? "red" : "orange"}
        eyebrow={t("tray.hand", tray.hand + 1, tray.hands)}
        title={mine ? t("tray.youToppled") : t("tray.toppled", t(TEAM_KEY[tray.play.toppledBy as RaceTeamId]))}
        body={mine ? t("tray.introStep3") : (tray.last?.bets ?? []).includes(team) ? t("tray.betWon", TRAY_BET_WIN) : t("tray.safe")}
      >
        {badge(team)}
      </PlayerStageScreen>
    );
  } else if (!myTurn) {
    const turn = (status === "tray_vote" ? teamOnTurn(tray.play) : (tray.last?.team ?? team)) as RaceTeamId;
    const heading =
      status === "tray_vote"
        ? t("tray.choosing", t(TEAM_KEY[turn]))
        : tray.last?.choice === "pass"
          ? t("tray.passed", t(TEAM_KEY[turn]))
          : t(tray.last?.choice === "heavy" ? "tray.placedHeavy" : "tray.placedLight", t(TEAM_KEY[turn]));
    const risk = Math.round(toppleRisk(tray.play.load, "heavy") * 100);
    const betPlaced = betKey === roundKey;
    const result = status === "tray_place" && (tray.last?.bets ?? []).includes(team);
    screen = (
      <div className="flex flex-1 flex-col gap-6 px-5 py-6" data-testid="tray-watch">
        <div className="flex items-center justify-between gap-3">
          <p className="text-base font-semibold text-accent">{t("tray.hand", tray.hand + 1, tray.hands)}</p>
          {badge(team)}
        </div>
        <h1 className="text-center text-3xl font-extrabold leading-tight text-ink text-balance">{heading}</h1>

        <div className="flex flex-1 flex-col items-center justify-center gap-5">
          <PhoneTray glasses={tray.glasses} label={t("tray.onTray")} empty={t("tray.emptyTray")} />
          <div className="w-full max-w-xs">
            <p className="text-center text-base tabular-nums text-ink-2">{t("tray.risk", risk)}</p>
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-surface-2" aria-hidden="true">
              <div className="h-full origin-left rounded-full bg-accent transition-transform duration-500" style={{ transform: `scaleX(${risk / 100})` }} />
            </div>
          </div>
        </div>

        {result ? (
          <p className="surface rounded-2xl px-5 py-4 text-center text-lg font-bold text-ink">{t("tray.betLost", TRAY_BET_COST)}</p>
        ) : status === "tray_vote" && canBet(tray, team) ? (
          <button
            type="button"
            data-testid="tray-bet"
            disabled={betPlaced}
            onClick={bet}
            className={`min-h-20 rounded-3xl border-2 border-accent px-6 py-4 text-center transition-colors duration-150 ${betPlaced ? "bg-accent text-bg" : "bg-surface text-ink active:bg-surface-2"}`}
          >
            <span className="block text-2xl font-extrabold">{t(betPlaced ? "tray.betPlaced" : "tray.bet")}</span>
            <span className={`mt-1 block text-base tabular-nums ${betPlaced ? "" : "text-ink-2"}`}>{t("tray.betTerms", TRAY_BET_WIN, TRAY_BET_COST)}</span>
          </button>
        ) : (
          <p className="min-h-20 text-center text-base text-ink-2">{t("tray.wait")}</p>
        )}
      </div>
    );
  } else if (votedKey === roundKey) {
    screen = (
      <PlayerStageScreen
        hero={voted === "pass" ? <WaiterHero /> : <DrinkImage slot={tray.glasses.length} glass={voted} className="h-48" />}
        eyebrow={title}
        title={t("race.voted")}
        body={t("tray.votedBody")}
        waiting
      >
        {badge(team)}
      </PlayerStageScreen>
    );
  } else {
    const passOpen = canPass(tray.play);
    screen = (
      <div className="flex flex-1 flex-col gap-5 px-5 py-6" data-testid="tray-vote">
        <VoteTimer key={roundKey} endsAt={tray.vote_ends_at} live={roundKey !== firstKey} />
        <div className="flex items-center justify-between gap-3">
          <p className="text-lg font-extrabold text-accent">{t("tray.yourTurn")}</p>
          {badge(team)}
        </div>
        <h1 className="text-2xl font-extrabold text-ink">{t("tray.pick")}</h1>

        <div className="flex flex-1 flex-col gap-4">
          {(["light", "heavy"] as const).map((glass) => {
            const risk = Math.round(toppleRisk(tray.play.load, glass) * 100);
            return (
              <button
                key={glass}
                type="button"
                data-testid={`tray-${glass}`}
                onClick={() => vote(glass)}
                className="flex min-h-32 flex-1 items-center gap-5 rounded-3xl border-2 border-line bg-surface/85 px-5 py-4 text-left transition-colors duration-150 active:border-accent active:bg-surface-2"
              >
                <DrinkImage slot={tray.glasses.length} glass={glass} className="h-32 w-28 shrink-0" />
                <span className="min-w-0 flex-1">
                  <span className="block text-2xl font-extrabold text-ink">{t(glass === "light" ? "tray.light" : "tray.heavy")}</span>
                  <span className="block text-xl font-semibold tabular-nums text-accent">{t("tray.points", TRAY_POINTS[glass])}</span>
                  <span className="mt-2 block text-base tabular-nums text-ink-2">{t("tray.risk", risk)}</span>
                  <span className="mt-1 block h-2 overflow-hidden rounded-full bg-surface-2" aria-hidden="true">
                    <span className="block h-full rounded-full bg-ink" style={{ width: `${risk}%` }} />
                  </span>
                </span>
              </button>
            );
          })}
          <button
            type="button"
            data-testid="tray-pass"
            disabled={!passOpen}
            onClick={() => vote("pass")}
            className="flex min-h-16 items-center justify-between gap-4 rounded-2xl border border-line bg-surface px-6 py-4 text-left transition-colors duration-150 active:border-accent disabled:opacity-40"
          >
            <span className="text-xl font-bold text-ink">{t("tray.pass")}</span>
            <span className="text-base text-ink-2">{t(passOpen ? "tray.passHint" : "tray.passUsed")}</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="relative flex min-h-[100dvh] flex-col bg-bg text-ink">
      <SceneBackdrop scene={sceneOf(room.tray_scene)} />
      <div className="relative z-10 flex flex-1 flex-col">{screen}</div>
    </div>
  );
}
