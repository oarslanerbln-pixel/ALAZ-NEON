import { useCallback, useEffect, useState } from "react";
import { motion } from "framer-motion";
import { collection, getDocs, query, where } from "firebase/firestore";
import { Check } from "lucide-react";

import { DessertImage, PhoneBackdrop } from "../../../components/slice/SliceArt";
import { useLocale } from "../../../hooks/useLocale";
import { submitAnswer } from "../../../lib/answerWrites";
import { countdownDeadline, remainingMs } from "../../../lib/countdown";
import { db } from "../../../lib/firebase";
import { gameTitle } from "../../../lib/gameCatalog";
import { haptics } from "../../../lib/haptics";
import { SPRING } from "../../../lib/motion";
import {
  SLICE_PICK_MS,
  isFinalSliceRound,
  reachersByPlate,
  sliceResultDelayMs,
  sliceRoundKey,
  sliceStandings,
  type SliceDessertId,
} from "../../../lib/slice";
import { PlayerStageScreen } from "../components/PlayerStageScreen";
import type { PlayerGameProps } from "../gameControllers";

interface Pick {
  key: string;
  plate: number;
}

/** Gönderilen seçim sayfa yenilense de hatırlansın: tur başına tek seçim var. */
const SENT_KEY = "hengame_slice_pick";

function readSent(): Pick | null {
  try {
    const raw = JSON.parse(sessionStorage.getItem(SENT_KEY) ?? "null") as Partial<Pick> | null;
    return raw && typeof raw.key === "string" && typeof raw.plate === "number" ? { key: raw.key, plate: raw.plate } : null;
  } catch {
    return null;
  }
}

function storeSent(pick: Pick) {
  try {
    sessionStorage.setItem(SENT_KEY, JSON.stringify(pick));
  } catch {
    /* gizli mod */
  }
}

/** Kalan seçim süresi: telefonun kendi saatiyle (bkz. lib/countdown). */
function PickTimer({ endsAt, live, onExpire }: { endsAt: number; live: boolean; onExpire: () => void }) {
  const [remaining] = useState(() => {
    const now = Date.now();
    return remainingMs(countdownDeadline({ mountedAt: now, durationMs: SLICE_PICK_MS, roundEndTime: endsAt, live }), now, SLICE_PICK_MS);
  });
  useEffect(() => {
    const timer = setTimeout(onExpire, remaining);
    return () => clearTimeout(timer);
  }, [remaining, onExpire]);
  return (
    <div className="h-2 overflow-hidden rounded-full bg-surface-2" aria-hidden="true">
      <motion.div
        className="h-full w-full origin-left rounded-full bg-accent"
        initial={{ scaleX: remaining / SLICE_PICK_MS }}
        animate={{ scaleX: 0 }}
        transition={{ duration: remaining / 1000, ease: "linear" }}
      />
    </div>
  );
}

export function PlayerSliceController({ room, player }: PlayerGameProps) {
  const { t } = useLocale();
  const slice = room.slice ?? null;
  const status = room.status;
  const roundKey = slice ? sliceRoundKey(slice) : "";
  const title = gameTitle("slice");
  const myScore = slice?.scores[player.id] ?? 0;

  const [selected, setSelected] = useState<Pick | null>(null);
  const [sent, setSent] = useState<Pick | null>(readSent);
  const [expiredKey, setExpiredKey] = useState("");
  // İlk render'da gördüğümüz tur ortasından yakalanmış olabilir; sonrakiler canlı.
  const [firstKey] = useState(roundKey);

  const picking = status === "slice_pick" && slice !== null;
  const choice = selected?.key === roundKey ? selected.plate : null;
  const myPick = sent?.key === roundKey ? sent.plate : null;
  const expired = expiredKey === roundKey;

  useEffect(() => {
    if (picking) haptics.tap();
  }, [picking, roundKey]);

  const expire = useCallback(() => setExpiredKey(roundKey), [roundKey]);

  const send = () => {
    if (!slice || !picking || choice === null || myPick !== null || expired) return;
    const mine = { key: roundKey, plate: choice };
    setSent(mine);
    storeSent(mine);
    haptics.success();
    // Belge kimliği sabit: aynı tura ikinci seçim "güncelleme" olur ve kural reddeder.
    submitAnswer({
      id: `${room.id}_${player.id}_${roundKey}`,
      roomId: room.id,
      playerId: player.id,
      round: roundKey,
      roundIndex: slice.round,
      data: { type: "slice_pick", plate: choice },
    }).catch((err) => console.warn("[PlayerSlice] Seçim gönderilemedi:", err));
  };

  // Telefon sonucu TV'deki açılıştan önce söylemez: tabağının sırası geçene kadar bekler.
  const reveal = status === "slice_reveal" ? (slice?.reveal ?? null) : null;
  const revealedPick = reveal ? reveal.picks[player.id] : undefined;
  const gain = reveal?.gains[player.id] ?? 0;
  const [shownKey, setShownKey] = useState("");
  useEffect(() => {
    if (!reveal || revealedPick === undefined) return;
    const timer = setTimeout(() => {
      setShownKey(roundKey);
      if (gain > 0) haptics.success();
      else haptics.impact();
    }, sliceResultDelayMs(revealedPick));
    return () => clearTimeout(timer);
    // `reveal` her oda güncellemesinde yeni nesne; tur anahtarı yeterli.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roundKey, reveal !== null, revealedPick, gain]);

  // Bitiş: ilk üçün adı için oyuncu listesi bir kez okunur (dinleyici yok).
  const finishedGame = status === "slice_finished" && slice ? slice.game_id : 0;
  const [roster, setRoster] = useState<{ game: number; names: Record<string, string> } | null>(null);
  useEffect(() => {
    if (!finishedGame) return;
    let alive = true;
    getDocs(query(collection(db, "players"), where("room_id", "==", room.id)))
      .then((snap) => {
        if (!alive) return;
        const names: Record<string, string> = {};
        snap.forEach((d) => {
          names[d.id] = String(d.data().nickname ?? "");
        });
        setRoster({ game: finishedGame, names });
      })
      .catch((err) => console.warn("[PlayerSlice] Oyuncu listesi okunamadı:", err));
    return () => {
      alive = false;
    };
  }, [finishedGame, room.id]);

  const scorePill = (
    <span className="inline-flex shrink-0 items-center whitespace-nowrap rounded-full border border-line bg-surface px-4 py-2 text-base font-semibold tabular-nums text-ink">
      {t("slice.points", myScore)}
    </span>
  );
  const roundLabel = slice ? t("slice.round", slice.round + 1, slice.rounds) : "";
  const hero = (dessert: number) => <DessertImage dessert={dessert} className="h-44 w-56 drop-shadow-lg" />;

  let screen;
  if (status === "slice_finished" && slice) {
    const names = roster?.game === slice.game_id ? roster.names : null;
    const ids = [...new Set([...(names ? Object.keys(names) : []), ...Object.keys(slice.scores), player.id])];
    const standings = sliceStandings(slice.scores, ids);
    const mine = standings.find((s) => s.id === player.id);
    const won = mine?.rank === 1 && mine.score > 0;
    screen = (
      <div className="flex flex-1 flex-col" data-testid="slice-final" data-rank={mine?.rank} data-score={mine?.score}>
        <PlayerStageScreen
          icon="🍰"
          eyebrow={title}
          title={won ? t("slice.youWon") : t("slice.gameOver")}
          body={mine ? t("slice.yourRank", mine.rank, standings.length) : undefined}
          hint={t("common.followMainScreen")}
        >
          {scorePill}
          {names && (
            <ol className="flex w-full max-w-xs flex-col gap-2">
              {standings.slice(0, 3).map((row) => (
                <li
                  key={row.id}
                  className={`flex items-center gap-3 rounded-2xl border px-4 py-3 text-base ${row.id === player.id ? "border-accent bg-surface-2" : "border-line bg-surface"}`}
                >
                  <span className="w-6 font-extrabold tabular-nums text-ink-2">{row.rank}.</span>
                  <span className="min-w-0 flex-1 truncate text-left font-semibold text-ink">{names[row.id] || player.nickname}</span>
                  <span className="font-extrabold tabular-nums text-accent">{row.score}</span>
                </li>
              ))}
            </ol>
          )}
        </PlayerStageScreen>
      </div>
    );
  } else if (!slice || (status !== "slice_pick" && status !== "slice_reveal")) {
    screen = <PlayerStageScreen icon="🍰" eyebrow={title} title={t("race.getReady")} body={t("slice.introStep1")} waiting />;
  } else if (reveal) {
    if (revealedPick === undefined) {
      screen = (
        <div className="flex flex-1 flex-col" data-testid="slice-result" data-result="none">
          <PlayerStageScreen icon="🍽️" eyebrow={roundLabel} title={t("slice.hungry")} body={t("slice.hungryBody")} waiting>
            {scorePill}
          </PlayerStageScreen>
        </div>
      );
    } else if (shownKey !== roundKey) {
      screen = (
        <PlayerStageScreen hero={hero(slice.plates[revealedPick]?.dessert ?? 0)} eyebrow={roundLabel} title={t("slice.lookAtTv")} hint={null}>
          {scorePill}
        </PlayerStageScreen>
      );
    } else if (gain > 0) {
      screen = (
        <div className="flex flex-1 flex-col" data-testid="slice-result" data-result="solo">
          <PlayerStageScreen
            hero={
              <motion.div initial={{ scale: 0.6, rotate: -8 }} animate={{ scale: 1, rotate: 0 }} transition={SPRING.bouncy}>
                {hero(slice.plates[revealedPick]?.dessert ?? 0)}
              </motion.div>
            }
            eyebrow={roundLabel}
            title={t("slice.solo", gain)}
            body={t("slice.soloBody")}
            waiting
          >
            {scorePill}
          </PlayerStageScreen>
        </div>
      );
    } else {
      const others = Math.max(1, (reachersByPlate(slice.plates.length, reveal.picks)[revealedPick]?.length ?? 2) - 1);
      screen = (
        <div className="flex flex-1 flex-col" data-testid="slice-result" data-result="clash">
          <PlayerStageScreen icon="💥" tone="red" eyebrow={roundLabel} title={t("slice.clashTitle")} body={t("slice.clashBody", others)} waiting>
            {scorePill}
          </PlayerStageScreen>
        </div>
      );
    }
  } else {
    const locked = myPick !== null;
    const closed = locked || expired;
    screen = (
      <div className="flex flex-1 flex-col gap-4 px-4 pb-4 pt-5" data-testid="slice-pick">
        <PickTimer key={roundKey} endsAt={slice.pick_ends_at} live={roundKey !== firstKey} onExpire={expire} />
        <div className="flex items-center justify-between gap-3">
          <p className="flex min-w-0 flex-wrap items-center gap-2 text-base font-semibold text-accent">
            {roundLabel}
            {isFinalSliceRound(slice.round, slice.rounds) && (
              <span className="rounded-full bg-accent px-3 py-0.5 text-sm font-extrabold text-bg">{t("slice.double")}</span>
            )}
          </p>
          {scorePill}
        </div>
        <h1 className="text-2xl font-extrabold leading-tight text-ink">{t("slice.pickTitle")}</h1>

        <div className="grid flex-1 auto-rows-fr grid-cols-2 gap-3">
          {slice.plates.map((plate, index) => {
            const on = locked ? myPick === index : choice === index;
            return (
              <button
                key={index}
                type="button"
                data-testid={`slice-card-${index}`}
                data-points={plate.points}
                aria-pressed={on}
                disabled={closed}
                onClick={() => {
                  haptics.tap();
                  setSelected({ key: roundKey, plate: index });
                }}
                className={`relative flex min-h-28 flex-col items-center gap-1 rounded-2xl border-2 px-2 pb-2 pt-3 transition-[border-color,background-color,opacity] duration-150 ${
                  on ? "border-accent bg-surface-2" : "border-line bg-surface/90"
                } ${closed && !on ? "opacity-40" : ""}`}
              >
                <DessertImage dessert={plate.dessert} className="min-h-0 w-full flex-1 basis-0" />
                <span className="w-full truncate text-center text-base font-bold text-ink">{t(`slice.dessert.${plate.dessert as SliceDessertId}`)}</span>
                <span className="absolute right-2 top-2 rounded-lg border border-accent bg-bg px-2 py-0.5 text-2xl font-extrabold leading-tight tabular-nums text-accent">
                  {plate.points}
                </span>
                {on && (
                  <span className="absolute left-2 top-2 flex h-8 w-8 items-center justify-center rounded-full bg-accent text-bg" aria-hidden="true">
                    <Check className="h-5 w-5" strokeWidth={3} />
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <div className="sticky bottom-0 -mx-4 -mb-4 bg-gradient-to-t from-bg from-70% to-transparent px-4 pb-4 pt-5">
          {locked ? (
            <p className="surface flex min-h-16 items-center justify-center rounded-2xl px-5 py-3 text-center text-base font-semibold text-ink" data-testid="slice-locked">
              {t("slice.locked")}
            </p>
          ) : expired ? (
            <p className="surface flex min-h-16 items-center justify-center rounded-2xl px-5 py-3 text-center text-lg font-bold text-ink" data-testid="slice-hungry">
              {t("slice.hungry")}
            </p>
          ) : (
            <button type="button" data-testid="slice-confirm" disabled={choice === null} onClick={send} className="btn-primary min-h-16 w-full px-6 py-3 text-2xl">
              {choice === null ? t("slice.confirmHint") : t("slice.confirm")}
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="relative flex min-h-[100dvh] flex-col bg-bg text-ink">
      <PhoneBackdrop />
      <div className="relative z-10 flex flex-1 flex-col">{screen}</div>
    </div>
  );
}
