import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { collection, getDocs, query, where } from "firebase/firestore";

import { AnimatedNumber } from "../../../components/AnimatedNumber";
import { CountKeypad, CountTile } from "../../../components/count/CountKeypad";
import { NeonBackdrop } from "../../../components/neon/NeonBackdrop";
import { NeonPhoneHeader } from "../../../components/neon/NeonPhoneHeader";
import { NeonRankLine } from "../../../components/neon/NeonRankLine";
import { useLocale } from "../../../hooks/useLocale";
import { submitAnswer } from "../../../lib/answerWrites";
import {
  COUNT_GUESS_MS,
  COUNT_PHONE_EARLY_MS,
  COUNT_RESULT_DELAY_MS,
  COUNT_SHOW_MS,
  countGuessOf,
  countLeadMs,
  countMultiplier,
  countOutcome,
  countRoundKey,
  pressCountKey,
} from "../../../lib/count";
import { countdownDeadline } from "../../../lib/countdown";
import { db } from "../../../lib/firebase";
import { gameTitle } from "../../../lib/gameCatalog";
import { haptics } from "../../../lib/haptics";
import { SPRING } from "../../../lib/motion";
import { rankByScore, rankClimbs } from "../../../lib/standings";
import { PlayerStageScreen } from "../components/PlayerStageScreen";
import type { PlayerGameProps } from "../gameControllers";

interface Guess {
  key: string;
  value: number;
}

/** Gönderilen tahmin sayfa yenilense de hatırlansın: tur başına tek tahmin var. */
const SENT_KEY = "hengame_count_guess";
/** Telefonun tahmin süresi (TV'ninkinden biraz kısa: son tahmin yetişsin). */
const GUESS_MS = COUNT_GUESS_MS - COUNT_PHONE_EARLY_MS;

function readSent(): Guess | null {
  try {
    const raw = JSON.parse(sessionStorage.getItem(SENT_KEY) ?? "null") as Partial<Guess> | null;
    return raw && typeof raw.key === "string" && typeof raw.value === "number" ? { key: raw.key, value: raw.value } : null;
  } catch {
    return null;
  }
}

function storeSent(guess: Guess) {
  try {
    sessionStorage.setItem(SENT_KEY, JSON.stringify(guess));
  } catch {
    /* gizli mod */
  }
}

/** Turun telefondaki evresi: TV'ye bak, tahmini yaz, süre doldu. */
type LocalPhase = "look" | "guess" | "over";

export function PlayerCountController({ room, player }: PlayerGameProps) {
  const { t } = useLocale();
  const count = room.count ?? null;
  const status = room.status;
  const roundKey = count ? countRoundKey(count) : "";
  const title = gameTitle("count");
  const playing = status === "count_play" && count !== null;

  const [typed, setTyped] = useState({ key: "", text: "" });
  const [sent, setSent] = useState<Guess | null>(readSent);
  const [clock, setClock] = useState<{ key: string; phase: LocalPhase; endsAt: number }>({ key: "", phase: "look", endsAt: 0 });
  // İlk render'da gördüğümüz tur ortasından yakalanmış olabilir; sonrakiler canlı.
  const [firstKey] = useState(roundKey);

  const text = typed.key === roundKey ? typed.text : "";
  const myGuess = sent?.key === roundKey ? sent.value : null;
  const localPhase: LocalPhase = clock.key === roundKey ? clock.phase : "look";

  const send = () => {
    const value = countGuessOf(text);
    if (!count || !playing || value === null || myGuess !== null || localPhase !== "guess") return;
    const mine = { key: roundKey, value };
    setSent(mine);
    storeSent(mine);
    haptics.success();
    // Belge kimliği sabit: aynı tura ikinci tahmin "güncelleme" olur ve kural reddeder.
    submitAnswer({
      id: `${room.id}_${player.id}_${roundKey}`,
      roomId: room.id,
      playerId: player.id,
      round: roundKey,
      roundIndex: count.round,
      data: { type: "count_guess", value },
    }).catch((err) => console.warn("[PlayerCount] Tahmin gönderilemedi:", err));
  };
  const sendLatest = useRef(send);
  useEffect(() => {
    sendLatest.current = send;
  });

  // Evreler telefonun KENDİ saatiyle (bkz. lib/countdown): turu canlı gördüysek
  // o andan sayılır; tur ortasında açıldıysak TV'nin yazdığı anlara güvenilir.
  // Tuş takımı ışıklar TV'de sönmeden açılmaz.
  useEffect(() => {
    if (!playing || !count) return;
    const now = Date.now();
    const live = roundKey !== firstKey;
    const lookMs = countLeadMs(count.round, count.rounds) + COUNT_SHOW_MS;
    const guessAt = countdownDeadline({ mountedAt: now, durationMs: lookMs, roundEndTime: count.show_ends_at, live });
    const endsAt = live
      ? guessAt + GUESS_MS
      : countdownDeadline({ mountedAt: now, durationMs: lookMs + GUESS_MS, roundEndTime: count.guess_ends_at - COUNT_PHONE_EARLY_MS, live: false });
    const timers = [
      setTimeout(() => {
        setClock({ key: roundKey, phase: "guess", endsAt });
        haptics.tap();
      }, Math.max(0, guessAt - now)),
      setTimeout(
        () => {
          // Yazılmış ama gönderilmemiş tahmin boşa gitmesin.
          sendLatest.current();
          setClock({ key: roundKey, phase: "over", endsAt });
        },
        Math.max(0, endsAt - now),
      ),
    ];
    return () => timers.forEach(clearTimeout);
    // Tur başına bir kez kurulur: oda belgesinin her güncellemesi saati sıfırlamasın.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playing, roundKey]);

  // Telefon sonucu TV'deki sayım bitmeden söylemez.
  const reveal = status === "count_reveal" ? (count?.reveal ?? null) : null;
  const outcome = reveal ? countOutcome(reveal, player.id) : null;
  const [shownKey, setShownKey] = useState("");
  useEffect(() => {
    if (!outcome) return;
    const timer = setTimeout(() => {
      setShownKey(roundKey);
      if (outcome === "far") haptics.impact();
      else if (outcome !== "none") haptics.success();
    }, COUNT_RESULT_DELAY_MS);
    return () => clearTimeout(timer);
  }, [roundKey, outcome]);
  const resultShown = reveal !== null && shownKey === roundKey;

  // Bitiş: ilk üçün adı için oyuncu listesi bir kez okunur (dinleyici yok).
  const finishedGame = status === "count_finished" && count ? count.game_id : 0;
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
      .catch((err) => console.warn("[PlayerCount] Oyuncu listesi okunamadı:", err));
    return () => {
      alive = false;
    };
  }, [finishedGame, room.id]);

  // Açılış sürerken üstteki puan da sonucu önceden ele vermez.
  const hiddenGain = reveal && !resultShown ? (reveal.gains[player.id] ?? 0) : 0;
  const myScore = (count?.scores[player.id] ?? 0) - hiddenGain;
  const scorePill = (
    <span className="inline-flex shrink-0 items-center whitespace-nowrap rounded-full border border-line bg-surface px-4 py-2 text-base font-semibold tabular-nums text-ink">
      {t("neon.points", myScore)}
    </span>
  );

  let header = null;
  let screen;
  if (status === "count_finished" && count) {
    const names = roster?.game === count.game_id ? roster.names : null;
    const ids = [...new Set([...(names ? Object.keys(names) : []), ...Object.keys(count.scores), player.id])];
    const standings = rankByScore(count.scores, ids);
    const mine = standings.find((s) => s.id === player.id);
    const won = mine?.rank === 1 && mine.score > 0;
    screen = (
      <div className="flex flex-1 flex-col" data-testid="count-final" data-rank={mine?.rank} data-score={mine?.score}>
        <PlayerStageScreen
          icon="💡"
          eyebrow={title}
          title={won ? t("count.youWon") : t("count.gameOver")}
          body={mine ? t("count.yourRank", mine.rank, standings.length) : undefined}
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
  } else if (!count || (status !== "count_play" && status !== "count_reveal")) {
    screen = <PlayerStageScreen icon="💡" eyebrow={title} title={t("race.getReady")} body={t("count.introStep1")} waiting />;
  } else {
    const guessing = playing && localPhase === "guess" && myGuess === null;
    header = (
      <NeonPhoneHeader
        round={count.round}
        rounds={count.rounds}
        score={myScore}
        timer={guessing ? { key: roundKey, endsAt: clock.endsAt, totalMs: GUESS_MS } : null}
        tickHaptics={guessing}
      />
    );
    if (reveal && outcome) {
      // Tabloda olmayan oyuncunun puanı 0'dır: sırayı bilmek için ayrıca liste okunmaz.
      const standings = rankByScore(count.scores, [...new Set([...Object.keys(count.scores), player.id])]);
      const rankLine = (
        <NeonRankLine
          rank={standings.find((s) => s.id === player.id)?.rank ?? standings.length}
          climb={rankClimbs(standings, reveal.gains)[player.id] ?? 0}
          anyPoints={(standings[0]?.score ?? 0) > 0}
        />
      );
      const guess = reveal.guesses[player.id];
      const gain = reveal.gains[player.id] ?? 0;
      if (!resultShown) {
        // Sayım TV'de sürüyor: gözler orada kalsın.
        screen = (
          <PlayerStageScreen
            hero={guess === undefined ? undefined : <CountTile label={t("count.yourGuess")} value={String(guess)} tone="cyan" />}
            icon="👀"
            title={t("neon.lookAtTv")}
            hint={null}
          />
        );
      } else if (guess === undefined) {
        screen = (
          <div className="flex flex-1 flex-col" data-testid="count-result" data-result="none" data-gain={0}>
            <PlayerStageScreen hero={<CountTile label={t("count.actual")} value={String(reveal.count)} lit />} title={t("neon.noAnswer")} waiting>
              {rankLine}
            </PlayerStageScreen>
          </div>
        );
      } else {
        const titles = { exact: "count.exactTitle", closest: "count.closestTitle", near: "count.nearTitle", far: "count.farTitle" } as const;
        const error = Math.abs(guess - reveal.count);
        screen = (
          <div className="flex flex-1 flex-col" data-testid="count-result" data-result={outcome} data-gain={gain}>
            <PlayerStageScreen
              hero={
                <div className="flex items-end gap-4">
                  <CountTile label={t("count.yourGuess")} value={String(guess)} tone="cyan" />
                  <CountTile label={t("count.actual")} value={String(reveal.count)} lit />
                </div>
              }
              title={t(titles[outcome === "none" ? "far" : outcome])}
              body={error > 0 ? t("count.offBy", error) : undefined}
              waiting
            >
              <span
                data-testid="count-gain"
                className={`rounded-full px-5 py-2 text-xl font-extrabold tabular-nums ${gain > 0 ? "bg-accent text-bg" : "border border-line bg-surface text-ink-2"}`}
              >
                <AnimatedNumber value={gain} from={0} duration={0.7} format={(n) => t("neon.gain", n)} />
              </span>
              {rankLine}
            </PlayerStageScreen>
          </div>
        );
      }
    } else if (myGuess !== null) {
      screen = (
        <div className="flex flex-1 flex-col" data-testid="count-locked" data-guess={myGuess}>
          <PlayerStageScreen hero={<CountTile value={String(myGuess)} tone="cyan" />} title={t("neon.sent")} body={t("count.lockedBody")} waiting />
        </div>
      );
    } else if (localPhase === "guess") {
      const ready = countGuessOf(text) !== null;
      screen = (
        <div className="flex min-h-0 flex-1 flex-col gap-3 px-4 pb-4 pt-3" data-testid="count-guess">
          <h1 className="flex flex-wrap items-center justify-center gap-2 text-center text-xl font-extrabold leading-tight text-ink">
            {t("count.guessTitle")}
            {countMultiplier(count.round, count.rounds) > 1 && (
              <span className="rounded-full bg-accent px-3 py-0.5 text-sm font-extrabold text-bg">{t("neon.double")}</span>
            )}
          </h1>
          <CountKeypad
            text={text}
            onKey={(key) => {
              haptics.tap();
              setTyped({ key: roundKey, text: pressCountKey(text, key) });
            }}
          />
          <motion.button
            type="button"
            data-testid="count-send"
            disabled={!ready}
            onClick={send}
            // CSS'in kendi dönüşüm geçişi yayın üstüne binmesin.
            className="btn-primary min-h-16 w-full px-6 py-3 text-2xl !transition-none"
            whileTap={ready ? { scale: 0.96 } : undefined}
            transition={SPRING.stiff}
          >
            {ready ? t("count.send") : t("count.sendHint")}
          </motion.button>
        </div>
      );
    } else if (localPhase === "over") {
      screen = (
        <div className="flex flex-1 flex-col" data-testid="count-timeup">
          <PlayerStageScreen icon="⏱️" title={t("count.timeUp")} body={t("neon.noAnswer")} waiting />
        </div>
      );
    } else {
      screen = (
        <div className="flex flex-1 flex-col" data-testid="count-look">
          <PlayerStageScreen icon="👀" title={t("neon.lookAtTv")} body={t("count.lookBody")} hint={null} />
        </div>
      );
    }
  }

  return (
    <div className="relative flex min-h-[100dvh] flex-col bg-bg text-ink">
      <NeonBackdrop />
      <div className="relative z-10 flex min-h-0 flex-1 flex-col">
        {header && <div className="px-4 pt-4">{header}</div>}
        {screen}
      </div>
    </div>
  );
}
