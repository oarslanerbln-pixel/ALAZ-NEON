import { useEffect, useState } from "react";
import { motion } from "framer-motion";

import { RaceGlyph } from "../../../components/race/RaceGlyph";
import { useLocale } from "../../../hooks/useLocale";
import { submitAnswer } from "../../../lib/answerWrites";
import { countdownDeadline, remainingMs } from "../../../lib/countdown";
import { gameTitle } from "../../../lib/gameCatalog";
import { haptics } from "../../../lib/haptics";
import type { RaceTeamId } from "../../../lib/race";
import {
  TRAY_POINTS,
  TRAY_VOTE_MS,
  canPass,
  teamOnTurn,
  toppleRisk,
  trayRoundKey,
  trayStandings,
  trayTotal,
  type TrayChoice,
  type TrayGlass,
} from "../../../lib/tray";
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

/** Bardak simgesi: telefona 3B görsel inmez. */
function GlassIcon({ glass }: { glass: TrayGlass }) {
  const [outline, fill] =
    glass === "light"
      ? ["M14 24 Q20 38 13 56 H35 Q28 38 34 24 Z", "M17.5 34 Q18 43 15.5 53.5 H32.5 Q30 43 30.5 34 Z"]
      : ["M8 4 L12 60 H36 L40 4 Z", "M11.5 16 L14.5 57 H33.5 L36.5 16 Z"];
  return (
    <svg viewBox="0 0 48 64" className="h-32 w-24 shrink-0" aria-hidden="true">
      <path d={fill} className="fill-accent" />
      <path d={outline} fill="none" className="stroke-ink" strokeWidth="2.5" strokeLinejoin="round" />
    </svg>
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
  // İlk render'da gördüğümüz hamle ortasından yakalanmış olabilir; sonrakiler canlı.
  const [firstKey] = useState(roundKey);

  useEffect(() => {
    if (myTurn) haptics.tap();
  }, [myTurn, roundKey]);

  const vote = (choice: TrayChoice) => {
    if (!tray || !myTurn || votedKey === roundKey) return;
    setVotedKey(roundKey);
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
        icon={won ? "🏆" : "🍹"}
        eyebrow={title}
        title={won ? t("race.youWon") : t("race.youLost")}
        body={mine ? t("race.yourRank", mine.rank, standings.length) : undefined}
        hint={t("common.followMainScreen")}
      >
        {team && badge(team)}
      </PlayerStageScreen>
    );
  } else if (!tray || (status !== "tray_vote" && status !== "tray_place" && status !== "tray_topple")) {
    screen = <PlayerStageScreen icon="🍹" eyebrow={title} title={t("race.getReady")} body={t("tray.introStep1")} waiting />;
  } else if (!team) {
    screen = <PlayerStageScreen icon="⏳" eyebrow={title} title={t("race.joinNext")} waiting />;
  } else if (status === "tray_topple" && tray.play.toppledBy) {
    const mine = tray.play.toppledBy === team;
    screen = (
      <PlayerStageScreen
        icon="💥"
        tone={mine ? "red" : "orange"}
        eyebrow={t("tray.hand", tray.hand + 1, tray.hands)}
        title={mine ? t("tray.youToppled") : t("tray.toppled", t(TEAM_KEY[tray.play.toppledBy as RaceTeamId]))}
        body={mine ? t("tray.introStep3") : t("tray.safe")}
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
    screen = (
      <PlayerStageScreen icon="👀" eyebrow={t("tray.hand", tray.hand + 1, tray.hands)} title={heading} body={t("tray.wait")} waiting>
        {badge(team)}
      </PlayerStageScreen>
    );
  } else if (votedKey === roundKey) {
    screen = (
      <PlayerStageScreen icon="✅" eyebrow={title} title={t("race.voted")} body={t("tray.votedBody")} waiting>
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
                className="flex min-h-32 flex-1 items-center gap-5 rounded-3xl border-2 border-line bg-surface px-6 py-5 text-left transition-colors duration-150 active:border-accent active:bg-surface-2"
              >
                <GlassIcon glass={glass} />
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

  return <div className="flex min-h-[100dvh] flex-col bg-bg text-ink">{screen}</div>;
}
