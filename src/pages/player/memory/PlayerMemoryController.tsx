import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { collection, getDocs, query, where } from "firebase/firestore";

import { AnimatedNumber } from "../../../components/AnimatedNumber";
import { MemoryPadGrid, MemorySlots } from "../../../components/memory/MemoryPadGrid";
import { MEMORY_SIGNS } from "../../../components/memory/memoryArt";
import { SignShape } from "../../../components/memory/SignShape";
import { NeonBackdrop } from "../../../components/neon/NeonBackdrop";
import { NeonPhoneHeader } from "../../../components/neon/NeonPhoneHeader";
import { NeonRankLine } from "../../../components/neon/NeonRankLine";
import { useLocale } from "../../../hooks/useLocale";
import { submitAnswer } from "../../../lib/answerWrites";
import { db } from "../../../lib/firebase";
import { gameTitle } from "../../../lib/gameCatalog";
import { haptics } from "../../../lib/haptics";
import {
  MEMORY_PARTIAL_SEND_MS,
  MEMORY_RESULT_DELAY_MS,
  encodeMemoryAnswer,
  inputMs,
  memoryPhoneClock,
  memoryRoundKey,
  memoryScoresBefore,
  type MemoryState,
} from "../../../lib/memory";
import { SPRING, STAGGER } from "../../../lib/motion";
import { rankByScore, rankClimbs } from "../../../lib/standings";
import { PlayerStageScreen } from "../components/PlayerStageScreen";
import type { PlayerGameProps } from "../gameControllers";

/** Gönderilen dizi sayfa yenilense de hatırlansın: tur başına tek cevap var. */
const SENT_KEY = "hengame_memory_sent";

function readSent(): string {
  try {
    return sessionStorage.getItem(SENT_KEY) ?? "";
  } catch {
    return "";
  }
}

function storeSent(roundKey: string) {
  try {
    sessionStorage.setItem(SENT_KEY, roundKey);
  } catch {
    /* gizli mod */
  }
}

type Phase = "show" | "input" | "closed";

interface RoundProps {
  memory: MemoryState;
  /** Turun açıldığını canlı gördük mü (yoksa sayfa tur ortasında açıldı). */
  live: boolean;
  locked: boolean;
  score: number;
  onSend: (sequence: number[]) => void;
}

/**
 * Bir tur: gösterim sürerken tuşlar yok (dizi telefonda hiç görünmez), sonra
 * dört tuş. Süreler telefonun kendi saatiyle işler; her tur için yeniden kurulur.
 */
function MemoryRound({ memory, live, locked, score, onSend }: RoundProps) {
  const { t } = useLocale();
  const length = memory.length;
  const [{ clock, initial }] = useState(() => {
    const now = Date.now();
    const times = memoryPhoneClock(memory, now, live);
    const phase: Phase = now >= times.inputEndsAt ? "closed" : now >= times.showEndsAt ? "input" : "show";
    return { clock: times, initial: phase };
  });
  const [phase, setPhase] = useState<Phase>(initial);
  const [entered, setEntered] = useState<number[]>([]);

  // Zamanlayıcılar ve art arda dokunuşlar güncel diziyi görsün.
  const live_ = useRef({ entered, locked, onSend });
  useEffect(() => {
    live_.current = { entered, locked, onSend };
  });

  useEffect(() => {
    const now = Date.now();
    const open = setTimeout(
      () => {
        setPhase((p) => (p === "show" ? "input" : p));
        haptics.tap();
      },
      Math.max(0, clock.showEndsAt - now),
    );
    // Süre yetmediyse yarım dizi kendiliğinden gider (boş dizi gitmez).
    const partial = setTimeout(
      () => {
        const { entered: seq, locked: done, onSend: send } = live_.current;
        if (!done && seq.length > 0) send(seq);
      },
      Math.max(0, clock.inputEndsAt - MEMORY_PARTIAL_SEND_MS - now),
    );
    const close = setTimeout(() => setPhase("closed"), Math.max(0, clock.inputEndsAt - now));
    return () => {
      clearTimeout(open);
      clearTimeout(partial);
      clearTimeout(close);
    };
  }, [clock]);

  const tap = (pad: number) => {
    const current = live_.current.entered;
    if (phase !== "input" || live_.current.locked || current.length >= length) return;
    haptics.tap();
    const next = [...current, pad];
    live_.current.entered = next;
    setEntered(next);
    if (next.length === length) onSend(next);
  };

  const undo = () => {
    const current = live_.current.entered;
    if (phase !== "input" || live_.current.locked || current.length === 0) return;
    haptics.tap();
    const next = current.slice(0, -1);
    live_.current.entered = next;
    setEntered(next);
  };

  const header = (timed: boolean) => (
    <NeonPhoneHeader
      round={memory.round}
      rounds={memory.rounds}
      score={score}
      timer={timed ? { key: memoryRoundKey(memory), endsAt: clock.inputEndsAt, totalMs: inputMs(length) } : null}
      // Süre yalnız giriş ekranında verilir: gönderen telefon titremez.
      tickHaptics={timed}
    />
  );

  if (locked) {
    return (
      <div className="flex flex-1 flex-col px-4 pt-4" data-testid="memory-locked">
        {header(false)}
        <PlayerStageScreen icon="✓" title={t("neon.sent")} body={t("memory.sentBody")} waiting />
      </div>
    );
  }
  if (phase === "show") {
    return (
      <div className="flex flex-1 flex-col px-4 pt-4" data-testid="memory-watch">
        {header(false)}
        <PlayerStageScreen icon="👀" title={t("neon.lookAtTv")} body={t("memory.watchBody")} hint={null} />
      </div>
    );
  }
  if (phase === "closed") {
    return (
      <div className="flex flex-1 flex-col px-4 pt-4" data-testid="memory-timeup">
        {header(false)}
        <PlayerStageScreen icon="⌛" title={t("memory.timeUp")} body={t("neon.noAnswer")} waiting />
      </div>
    );
  }
  return (
    <div className="flex flex-1 flex-col gap-3 px-4 pb-4 pt-4" data-testid="memory-input" data-length={length}>
      {header(true)}
      <h1 className="text-xl font-extrabold leading-tight text-ink">{t("memory.tapTitle")}</h1>
      <MemorySlots length={length} entered={entered} />
      <MemoryPadGrid disabled={false} onTap={tap} />
      <button type="button" data-testid="memory-undo" disabled={entered.length === 0} onClick={undo} className="btn-secondary min-h-12 w-full px-6 py-2 text-base disabled:opacity-40">
        ← {t("memory.undo")}
      </button>
    </div>
  );
}

/** Açılış: telefon kendi sonucunu TV satırları gösterdikten sonra söyler. */
function MemoryResult({ memory, playerId }: { memory: MemoryState; playerId: string }) {
  const { t } = useLocale();
  const reveal = memory.reveal;
  const length = reveal?.sequence.length ?? memory.length;
  const correct = reveal && playerId in reveal.correct ? reveal.correct[playerId] : null;
  const gain = reveal?.gains[playerId] ?? 0;
  const perfect = correct !== null && correct === length;
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setShown(true);
      if (correct === null) return;
      if (gain > 0) haptics.success();
      else haptics.impact();
    }, MEMORY_RESULT_DELAY_MS);
    return () => clearTimeout(timer);
  }, [correct, gain]);

  // Puan da sonuçla birlikte güncellenir: üst şerit sonucu önceden ele vermez.
  const score = (shown || correct === null ? memory.scores : memoryScoresBefore(memory))[playerId] ?? 0;
  const header = <NeonPhoneHeader round={memory.round} rounds={memory.rounds} score={score} timer={null} />;

  // Sıra da TV'den önce söylenmez. Tabloda adı olmayan herkes sıfır puanda: sırayı değiştirmez.
  const standings = rankByScore(memory.scores, [...new Set([...Object.keys(memory.scores), playerId])]);
  const rankLine = (
    <div className="flex min-h-12 items-start justify-center">
      {shown && (
        <NeonRankLine
          rank={standings.find((s) => s.id === playerId)?.rank ?? standings.length}
          climb={rankClimbs(standings, reveal?.gains ?? {})[playerId] ?? 0}
          anyPoints={(standings[0]?.score ?? 0) > 0}
        />
      )}
    </div>
  );

  if (correct === null) {
    return (
      <div className="flex flex-1 flex-col px-4 pt-4" data-testid="memory-result" data-result="none">
        {header}
        <PlayerStageScreen icon="⌛" title={t("neon.noAnswer")} waiting>
          {rankLine}
        </PlayerStageScreen>
      </div>
    );
  }
  if (!shown) {
    return (
      <div className="flex flex-1 flex-col px-4 pt-4" data-testid="memory-pending">
        {header}
        <PlayerStageScreen icon="👀" title={t("neon.lookAtTv")} hint={null} />
      </div>
    );
  }
  return (
    <div
      className="flex flex-1 flex-col px-4 pt-4"
      data-testid="memory-result"
      data-result={perfect ? "perfect" : "partial"}
      data-correct={correct}
      data-gain={gain}
    >
      {header}
      <PlayerStageScreen
        hero={
          perfect ? (
            <motion.div className="grid grid-cols-2 gap-3" initial={{ scale: 0.6 }} animate={{ scale: 1 }} transition={SPRING.bouncy} aria-hidden="true">
              {MEMORY_SIGNS.map((sign) => (
                <SignShape key={sign.pad} pad={sign.pad} mode="lit" className="h-14 w-14" />
              ))}
            </motion.div>
          ) : undefined
        }
        icon={gain > 0 ? "💡" : "🙈"}
        title={perfect ? t("memory.perfectTitle") : t("memory.resultTitle", correct, length)}
        body={perfect ? t("memory.perfectBody") : t("memory.missBody")}
        waiting
      >
        <span className="flex items-center gap-1.5" aria-hidden="true">
          {Array.from({ length }, (_, index) => (
            <span key={index} className="relative h-4 w-4 rounded-full border-2 border-line bg-surface-2">
              {index < correct && (
                <motion.span
                  className="absolute -inset-0.5 rounded-full bg-accent"
                  initial={{ opacity: 0, scale: 0 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ ...SPRING.snappy, delay: 0.1 + index * STAGGER.tight }}
                />
              )}
            </span>
          ))}
        </span>
        <AnimatedNumber
          value={gain}
          from={0}
          delay={0.2}
          duration={0.6}
          format={(n) => t("neon.gain", n)}
          className={`text-3xl font-extrabold ${gain > 0 ? "text-accent" : "text-ink-2"}`}
        />
        {rankLine}
      </PlayerStageScreen>
    </div>
  );
}

export function PlayerMemoryController({ room, player }: PlayerGameProps) {
  const { t } = useLocale();
  const memory = room.memory ?? null;
  const status = room.status;
  const roundKey = memory ? memoryRoundKey(memory) : "";
  // Aynı tur yeniden açılırsa (host diziyi yitirdiyse) gösterim baştan izlenir.
  const playKey = memory ? `${roundKey}-${memory.show_ends_at}` : "";
  const title = gameTitle("memory");

  const [sentKey, setSentKey] = useState(readSent);
  // İlk render'da gördüğümüz tur ortasından yakalanmış olabilir; sonrakiler canlı.
  const [firstKey] = useState(playKey);

  const send = (sequence: number[]) => {
    if (!memory || status !== "memory_play" || sentKey === roundKey || sequence.length === 0) return;
    setSentKey(roundKey);
    storeSent(roundKey);
    haptics.success();
    // Belge kimliği sabit: aynı tura ikinci cevap "güncelleme" olur ve kural reddeder.
    submitAnswer({
      id: `${room.id}_${player.id}_${roundKey}`,
      roomId: room.id,
      playerId: player.id,
      round: roundKey,
      roundIndex: memory.round,
      data: encodeMemoryAnswer(sequence),
    }).catch((err) => console.warn("[PlayerMemory] Cevap gönderilemedi:", err));
  };

  // Bitiş: ilk üçün adı için oyuncu listesi bir kez okunur (dinleyici yok).
  const finishedGame = status === "memory_finished" && memory ? memory.game_id : 0;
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
      .catch((err) => console.warn("[PlayerMemory] Oyuncu listesi okunamadı:", err));
    return () => {
      alive = false;
    };
  }, [finishedGame, room.id]);

  let screen;
  if (status === "memory_finished" && memory) {
    const names = roster?.game === memory.game_id ? roster.names : null;
    const ids = [...new Set([...(names ? Object.keys(names) : []), ...Object.keys(memory.scores), player.id])];
    const standings = rankByScore(memory.scores, ids);
    const mine = standings.find((s) => s.id === player.id);
    const won = mine?.rank === 1 && mine.score > 0;
    screen = (
      <div className="flex flex-1 flex-col" data-testid="memory-final" data-rank={mine?.rank} data-score={mine?.score}>
        <PlayerStageScreen
          icon={won ? "🏆" : "💡"}
          eyebrow={title}
          title={won ? t("memory.youWon") : t("memory.gameOver")}
          body={mine ? t("memory.yourRank", mine.rank, standings.length) : undefined}
          hint={t("common.followMainScreen")}
        >
          <span className="inline-flex shrink-0 items-center whitespace-nowrap rounded-full border border-line bg-surface px-4 py-2 text-base font-semibold tabular-nums text-ink">
            {t("neon.points", mine?.score ?? 0)}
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
  } else if (!memory || (status !== "memory_play" && status !== "memory_reveal")) {
    screen = <PlayerStageScreen icon="💡" eyebrow={title} title={t("race.getReady")} body={t("memory.introStep1")} waiting />;
  } else if (status === "memory_reveal") {
    screen = <MemoryResult key={roundKey} memory={memory} playerId={player.id} />;
  } else {
    screen = (
      <MemoryRound
        key={playKey}
        memory={memory}
        live={playKey !== firstKey}
        locked={sentKey === roundKey}
        score={memory.scores[player.id] ?? 0}
        onSend={send}
      />
    );
  }

  return (
    <div className="relative flex min-h-[100dvh] flex-col bg-bg text-ink">
      <NeonBackdrop />
      <div className="relative z-10 flex flex-1 flex-col">{screen}</div>
    </div>
  );
}
