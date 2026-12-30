import { useCallback, useEffect, useState } from "react";
import { collection, getDocs, query, where } from "firebase/firestore";
import { motion } from "framer-motion";

import { AnimatedNumber } from "../../../components/AnimatedNumber";
import { NeonBackdrop } from "../../../components/neon/NeonBackdrop";
import { NeonPhoneHeader } from "../../../components/neon/NeonPhoneHeader";
import { NeonRankLine } from "../../../components/neon/NeonRankLine";
import { OddPad } from "../../../components/odd/OddPad";
import { useLocale } from "../../../hooks/useLocale";
import { submitAnswer } from "../../../lib/answerWrites";
import { countdownDeadline } from "../../../lib/countdown";
import { db } from "../../../lib/firebase";
import { gameTitle } from "../../../lib/gameCatalog";
import { haptics } from "../../../lib/haptics";
import { SPRING } from "../../../lib/motion";
import { ODD_ROUND_MS, oddCellLabel, oddLayout, oddMultiplier, oddOutcome, oddResultAt, oddRoundKey, type OddState } from "../../../lib/odd";
import { rankByScore, rankClimbs } from "../../../lib/standings";
import { PlayerStageScreen } from "../components/PlayerStageScreen";
import type { PlayerGameProps } from "../gameControllers";

interface Pick {
  key: string;
  cell: number;
}

/** Gönderilen dokunuş sayfa yenilense de hatırlansın: tur başına tek dokunuş var. */
const SENT_KEY = "hengame_odd_pick";

function readSent(): Pick | null {
  try {
    const raw = JSON.parse(sessionStorage.getItem(SENT_KEY) ?? "null") as Partial<Pick> | null;
    return raw && typeof raw.key === "string" && typeof raw.cell === "number" ? { key: raw.key, cell: raw.cell } : null;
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

interface PlayProps {
  odd: OddState;
  score: number;
  /** Turun başladığını canlı gördük mü (yoksa sayfa tur ortasında açıldı). */
  live: boolean;
  /** Bu tur için gönderilmiş hücre; yoksa null. */
  sentCell: number | null;
  onSend: (cell: number) => void;
}

/**
 * Tur ekranı: boş ızgara, altında seçilen koordinat ve gönder düğmesi.
 * Dokunuş yalnız işaretler; gönderene kadar değiştirilebilir, gönderince kilitlenir.
 * Tur başına yeniden kurulur (`key`), böylece seçim ve süre turla sıfırlanır.
 */
function OddPlayScreen({ odd, score, live, sentCell, onSend }: PlayProps) {
  const { t } = useLocale();
  const { rows, cols } = oddLayout(odd.round);
  const roundKey = oddRoundKey(odd);
  const [choice, setChoice] = useState<number | null>(null);
  const [expired, setExpired] = useState(false);
  // Kalan süre telefonun kendi saatiyle (bkz. lib/countdown).
  const [deadline] = useState(() => countdownDeadline({ mountedAt: Date.now(), durationMs: ODD_ROUND_MS, roundEndTime: odd.ends_at, live }));

  useEffect(() => {
    haptics.tap();
    const timer = setTimeout(() => setExpired(true), Math.max(0, deadline - Date.now()));
    return () => clearTimeout(timer);
  }, [deadline]);

  const locked = sentCell !== null;
  const closed = locked || expired;
  // Süre dolduysa gönderilmemiş işaret silinir: gitmiş gibi görünmesin.
  const marked = locked ? sentCell : expired ? null : choice;
  const select = useCallback((cell: number) => {
    haptics.tap();
    setChoice(cell);
  }, []);

  return (
    <div className="flex flex-1 flex-col gap-4 px-4 pb-4 pt-5" data-testid="odd-play" data-round={odd.round}>
      <NeonPhoneHeader round={odd.round} rounds={odd.rounds} score={score} timer={{ key: roundKey, endsAt: deadline, totalMs: ODD_ROUND_MS }} tickHaptics={!closed} />
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <h1 className="text-xl font-extrabold leading-tight text-ink">{t("odd.phoneTitle")}</h1>
        {oddMultiplier(odd.round, odd.rounds) > 1 && (
          <span className="shrink-0 rounded-full bg-accent px-3 py-0.5 text-sm font-extrabold text-bg">{t("neon.double")}</span>
        )}
      </div>

      {/* Izgara kenar boşluğuna taşar: en büyük düzende hücre 44 px altına inmesin. */}
      <div className="-mx-2.5">
        <OddPad rows={rows} cols={cols} selected={marked} closed={closed} onSelect={select} />
      </div>

      <div className="mt-auto flex flex-col gap-3">
        <div className="flex h-14 items-center justify-center gap-4">
          {marked === null ? (
            <p className="text-lg font-semibold text-ink-2">{expired ? t("neon.roundDone") : t("odd.pickHint")}</p>
          ) : (
            <>
              <span className="text-base font-semibold text-ink-2">{t("odd.yourCell")}</span>
              <span className="text-5xl font-extrabold leading-none tabular-nums text-accent" data-testid="odd-choice">
                {oddCellLabel(marked, cols)}
              </span>
            </>
          )}
        </div>
        {locked ? (
          <p className="surface flex min-h-16 items-center justify-center rounded-2xl px-5 py-3 text-center text-lg font-bold text-ink" data-testid="odd-locked">
            {t("neon.sent")}
          </p>
        ) : expired ? (
          <p className="surface flex min-h-16 items-center justify-center rounded-2xl px-5 py-3 text-center text-lg font-bold text-ink" data-testid="odd-expired">
            {t("neon.noAnswer")}
          </p>
        ) : (
          <motion.button
            type="button"
            data-testid="odd-send"
            disabled={choice === null}
            onClick={() => choice !== null && onSend(choice)}
            whileTap={choice === null ? undefined : { scale: 0.96 }}
            transition={SPRING.stiff}
            className="btn-primary min-h-16 w-full px-6 py-3 text-2xl transition-none"
          >
            {t("odd.send")}
          </motion.button>
        )}
      </div>
    </div>
  );
}

export function PlayerOddController({ room, player }: PlayerGameProps) {
  const { t } = useLocale();
  const odd = room.odd ?? null;
  const status = room.status;
  const roundKey = odd ? oddRoundKey(odd) : "";
  const title = gameTitle("odd");
  const myScore = odd?.scores[player.id] ?? 0;

  const [sent, setSent] = useState<Pick | null>(readSent);
  // İlk render'da gördüğümüz tur ortasından yakalanmış olabilir; sonrakiler canlı.
  const [firstKey] = useState(roundKey);
  const myPick = sent?.key === roundKey ? sent.cell : null;

  const send = (cell: number) => {
    if (!odd || status !== "odd_play" || myPick !== null) return;
    const mine = { key: roundKey, cell };
    setSent(mine);
    storeSent(mine);
    haptics.success();
    // Belge kimliği sabit: aynı tura ikinci dokunuş "güncelleme" olur ve kural reddeder.
    submitAnswer({
      id: `${room.id}_${player.id}_${roundKey}`,
      roomId: room.id,
      playerId: player.id,
      round: roundKey,
      roundIndex: odd.round,
      data: { type: "odd_pick", cell },
    }).catch((err) => console.warn("[PlayerOdd] Dokunuş gönderilemedi:", err));
  };

  // Telefon sonucu TV'den önce söylemez: açılış TV'de göründükten sonra gösterir.
  const reveal = status === "odd_reveal" ? (odd?.reveal ?? null) : null;
  const outcome = reveal ? oddOutcome(reveal, player.id) : null;
  const found = outcome?.kind === "found";
  const finderCount = reveal?.finders.length ?? 0;
  const [shownKey, setShownKey] = useState("");
  useEffect(() => {
    if (!reveal) return;
    const timer = setTimeout(() => {
      setShownKey(roundKey);
      if (found) haptics.success();
      else haptics.impact();
    }, oddResultAt(finderCount));
    return () => clearTimeout(timer);
    // `reveal` her oda güncellemesinde yeni nesne; tur anahtarı yeterli.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roundKey, reveal !== null, found, finderCount]);

  // Bitiş: ilk üçün adı için oyuncu listesi bir kez okunur (dinleyici yok).
  const finishedGame = status === "odd_finished" && odd ? odd.game_id : 0;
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
      .catch((err) => console.warn("[PlayerOdd] Oyuncu listesi okunamadı:", err));
    return () => {
      alive = false;
    };
  }, [finishedGame, room.id]);

  let screen;
  if (status === "odd_finished" && odd) {
    const names = roster?.game === odd.game_id ? roster.names : null;
    const ids = [...new Set([...(names ? Object.keys(names) : []), ...Object.keys(odd.scores), player.id])];
    const standings = rankByScore(odd.scores, ids);
    const mine = standings.find((s) => s.id === player.id);
    const won = mine?.rank === 1 && mine.score > 0;
    screen = (
      <div className="flex flex-1 flex-col" data-testid="odd-final" data-rank={mine?.rank} data-score={mine?.score}>
        <PlayerStageScreen
          icon={won ? "🏆" : "👀"}
          eyebrow={title}
          title={won ? t("odd.youWon") : t("odd.gameOver")}
          body={mine ? t("odd.yourRank", mine.rank, standings.length) : undefined}
          hint={t("common.followMainScreen")}
        >
          <span className="inline-flex shrink-0 items-center whitespace-nowrap rounded-full border border-line bg-surface px-4 py-2 text-base font-semibold tabular-nums text-ink">
            {t("neon.points", myScore)}
          </span>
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
  } else if (!odd || (status !== "odd_play" && status !== "odd_reveal")) {
    screen = <PlayerStageScreen icon="👀" eyebrow={title} title={t("race.getReady")} body={t("odd.introStep2")} waiting />;
  } else if (status === "odd_play") {
    screen = <OddPlayScreen key={roundKey} odd={odd} score={myScore} live={roundKey !== firstKey} sentCell={myPick} onSend={send} />;
  } else {
    const shown = outcome !== null && reveal !== null && shownKey === roundKey;
    const cols = oddLayout(odd.round).cols;
    const answer = reveal ? oddCellLabel(reveal.cell, cols) : "";
    // Puan da sonuçla birlikte görünür: önce TV açıklar.
    const gain = outcome?.kind === "found" ? outcome.gain : 0;
    // Oyuncu listesi telefonda yok: puanı olanlar ve ben. Puansızlar sırayı değiştirmez.
    const ranked = rankByScore(odd.scores, [...new Set([...Object.keys(odd.scores), player.id])]);
    const rankLine = (
      <NeonRankLine
        rank={ranked.find((s) => s.id === player.id)?.rank ?? ranked.length}
        climb={rankClimbs(ranked, reveal?.gains ?? {})[player.id] ?? 0}
        anyPoints={ranked.some((s) => s.score > 0)}
      />
    );
    let stage;
    if (!shown || !outcome) {
      stage = <PlayerStageScreen icon="📺" title={t("neon.lookAtTv")} hint={null} />;
    } else if (outcome.kind === "found") {
      stage = (
        <PlayerStageScreen icon="🎯" title={t("odd.found", outcome.place)} waiting>
          <p className="text-4xl font-extrabold text-accent">
            <AnimatedNumber value={outcome.gain} from={0} duration={0.6} format={(n) => t("neon.gain", n)} />
          </p>
          {rankLine}
        </PlayerStageScreen>
      );
    } else if (outcome.kind === "wrong") {
      stage = (
        <PlayerStageScreen icon="❌" tone="red" title={t("odd.wrong")} body={t("odd.answer", answer)} waiting>
          {rankLine}
        </PlayerStageScreen>
      );
    } else {
      stage = (
        <PlayerStageScreen icon="⏳" title={t("neon.noAnswer")} body={t("odd.answer", answer)} waiting>
          {rankLine}
        </PlayerStageScreen>
      );
    }
    screen = (
      <div
        className="flex flex-1 flex-col px-4 pt-5"
        {...(shown && outcome
          ? {
              "data-testid": "odd-result",
              "data-result": outcome.kind,
              "data-place": outcome.kind === "found" ? outcome.place : undefined,
              "data-gain": gain,
            }
          : {})}
      >
        <NeonPhoneHeader round={odd.round} rounds={odd.rounds} score={shown ? myScore : myScore - gain} timer={null} />
        {stage}
      </div>
    );
  }

  return (
    <div className="relative flex min-h-[100dvh] flex-col bg-bg text-ink">
      <NeonBackdrop className="fixed inset-0 z-0" />
      <div className="relative z-10 flex flex-1 flex-col">{screen}</div>
    </div>
  );
}
