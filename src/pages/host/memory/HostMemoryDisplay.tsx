import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";

import { ConfettiCanvas } from "../../../components/ConfettiCanvas";
import { MEMORY_SIGNS } from "../../../components/memory/memoryArt";
import { MemoryRevealPanel } from "../../../components/memory/MemoryRevealPanel";
import { MemoryDots, MemorySignRow } from "../../../components/memory/MemorySignRow";
import { NeonSign } from "../../../components/memory/NeonSign";
import { useMemoryPlayback } from "../../../components/memory/useMemoryPlayback";
import { NeonBackdrop } from "../../../components/neon/NeonBackdrop";
import { NeonFinale } from "../../../components/neon/NeonFinale";
import { NeonRoundBar } from "../../../components/neon/NeonRoundBar";
import { NeonSpeech } from "../../../components/neon/NeonSpeech";
import { NeonStandings } from "../../../components/neon/NeonStandings";
import { TVScaleFrame } from "../../../components/TVScaleFrame";
import { useHostSpeech } from "../../../hooks/useHostSpeech";
import { useLocale } from "../../../hooks/useLocale";
import { useRoundAnswers } from "../../../hooks/useRoundAnswers";
import { SoundManager, sounds, toneSound } from "../../../lib/audio";
import { GAME_CARDS, gameTitle } from "../../../lib/gameCatalog";
import { clearRoomAnswers, resetPlayersForNewGame } from "../../../lib/gameReset";
import {
  MEMORY_TONES_HZ,
  MEMORY_AFTER_ALL_MS,
  MEMORY_CLOSE_GRACE_MS,
  MEMORY_LINES,
  MEMORY_REVEAL_MS,
  MEMORY_ROWS_DELAY_MS,
  anyPerfect,
  applyMemoryRound,
  inputMs,
  makeSequence,
  memoryAnswers,
  memoryMultiplier,
  memoryRevealRows,
  memoryRoundKey,
  memoryScoresBefore,
  memoryVoiceUrl,
  newMemoryState,
  openMemoryRound,
  sequenceLength,
  showMs,
  type MemoryLine,
  type MemoryState,
} from "../../../lib/memory";
import { DURATION } from "../../../lib/motion";
import { finishNightRound, NIGHT_ROUND_OPEN } from "../../../lib/nightAwards";
import { nightPointsForPlayers } from "../../../lib/nightLeague";
import { loadMemorySequence, saveMemorySequence } from "../../../lib/roundSecret";
import { secureRandom } from "../../../lib/secureRandom";
import { rankByScore } from "../../../lib/standings";
import { GameIntroCinematic } from "../components/GameIntroCinematic";
import { HostHeader } from "../components/HostHeader";
import type { HostGameProps } from "../gameDisplays";

const MEMORY_CARD = GAME_CARDS.find((c) => c.id === "memory")!;

/** Sunucu sonuç göründükten hemen sonra konuşur; bitişte önce fanfar çalar. */
const VOICE_DELAY_MS = 250;
const VOICE_WINNER_DELAY_MS = 1200;
const BUBBLE_MS: Record<MemoryLine, number> = { acilis: 4200, "son-tur": 4200, kusursuz: 3200, kazanan: 5200 };

/** Dizi kaydedilemezse tur açılmaz; birkaç kez yeniden denenir. */
const SAVE_TRIES = 5;
const SAVE_RETRY_MS = 2_000;
/** Cevap sırasında tabelaların altında adı görünen oyuncu sayısı. */
const ANSWERED_CHIPS = 8;

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

export function HostMemoryDisplay({ room, players, updateRoomStatus, updatePlayerScore }: HostGameProps) {
  const { t, locale } = useLocale();
  const memory = room.memory ?? null;
  const status = room.status;

  const [introDone, setIntroDone] = useState(false);
  /** Turun dizisi yalnız host'un belleğinde (ve gizli belgede) durur. */
  const [secret, setSecret] = useState<{ key: string; sequence: number[] } | null>(null);
  const [inputKey, setInputKey] = useState("");
  const [rowsKey, setRowsKey] = useState("");

  // Zamanlayıcılar her zaman güncel odayı görsün.
  const latest = useRef({ memory, status, players, roomId: room.id });
  useEffect(() => {
    latest.current = { memory, status, players, roomId: room.id };
  });
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);
  const secretKey = useRef("");
  const loadingKey = useRef("");
  /** Bitiş, lobiye dönüş ya da yeni oyun: yoldaki tur açılışı geçersiz kalır. */
  const openToken = useRef(0);
  const resolvedKey = useRef("");
  const advancedKey = useRef("");
  const startedGame = useRef(false);
  const finishedGame = useRef(0);

  /**
   * Yeni tur: dizi host'ta üretilir (`secureRandom`) ve tur odaya yazılmadan
   * ÖNCE gizli belgeye kaydedilir. Oda belgesi yalnız dizinin boyunu taşır.
   */
  const openRound = useCallback(
    async (base: MemoryState, round: number) => {
      const token = ++openToken.current;
      const sequence = makeSequence(sequenceLength(round), secureRandom);
      const key = memoryRoundKey({ game_id: base.game_id, round });
      for (let attempt = 1; ; attempt++) {
        try {
          await saveMemorySequence(latest.current.roomId, base.game_id, round, sequence);
          break;
        } catch (err) {
          console.error("[HostMemory] Dizi kaydedilemedi:", err);
          if (attempt >= SAVE_TRIES) return;
          await wait(SAVE_RETRY_MS);
        }
        if (!alive.current || token !== openToken.current) return;
      }
      if (!alive.current || token !== openToken.current) return;
      secretKey.current = key;
      setSecret({ key, sequence });
      const next = openMemoryRound(base, round, Date.now());
      await updateRoomStatus("memory_play", { memory: next, current_round: round + 1, total_rounds: next.rounds });
    },
    [updateRoomStatus],
  );

  /** Bitiş: oyun skoru ve gece ligi (F1 sıra puanı) yazılır. Aynı oyun iki kez bitmez. */
  const finish = useCallback(
    (state: MemoryState) => {
      if (finishedGame.current === state.game_id) return;
      finishedGame.current = state.game_id;
      openToken.current += 1;
      const { players: everyone, roomId } = latest.current;
      const scored = everyone.map((p) => ({ ...p, total_score: state.scores[p.id] ?? 0 }));
      // Yazımlar sırayla kuyruğa girer: skorlar bitiş durumundan önce ulaşır.
      for (const p of scored) void updatePlayerScore(p.id, p.total_score);
      finishNightRound(roomId, nightPointsForPlayers("individual", scored));
      SoundManager.getInstance().playSFX(sounds.FANFARE, 0.8);
      void updateRoomStatus("memory_finished", { memory: state });
    },
    [updatePlayerScore, updateRoomStatus],
  );

  useEffect(() => {
    for (const line of MEMORY_LINES) SoundManager.getInstance().preload(memoryVoiceUrl(line, locale));
  }, [locale]);

  // Dashboard'dan "lobby" ile açılan odalar için.
  useEffect(() => {
    if (status === "lobby") updateRoomStatus("memory_intro", { memory: null });
  }, [status, updateRoomStatus]);

  // Açılış bitti ve yeterli oyuncu var: ilk turu aç.
  const enoughPlayers = players.length >= 2;
  useEffect(() => {
    if (status !== "memory_intro" || memory || !introDone || !enoughPlayers || startedGame.current) return;
    startedGame.current = true;
    void openRound(newMemoryState(Date.now()), 0);
  }, [status, memory, introDone, enoughPlayers, openRound]);

  const roundKey = memory ? memoryRoundKey(memory) : "";
  const gameId = memory?.game_id ?? 0;
  const round = memory?.round ?? 0;
  const length = memory?.length ?? 0;
  const showEndsAt = memory?.show_ends_at ?? 0;
  const inputEndsAt = memory?.input_ends_at ?? 0;
  const playing = status === "memory_play" && memory !== null;

  // TV yenilendiyse dizi gizli belgeden geri okunur; okunamazsa aynı tur yeniden açılır.
  useEffect(() => {
    if (!playing || !roundKey || secretKey.current === roundKey || loadingKey.current === roundKey) return;
    loadingKey.current = roundKey;
    const token = openToken.current;
    loadMemorySequence(room.id, gameId, round, length)
      .catch((err) => {
        console.error("[HostMemory] Dizi okunamadı:", err);
        return null;
      })
      .then((sequence) => {
        loadingKey.current = "";
        if (!alive.current || token !== openToken.current || secretKey.current === roundKey) return;
        if (sequence) {
          secretKey.current = roundKey;
          setSecret({ key: roundKey, sequence });
          return;
        }
        const now = latest.current;
        if (now.status === "memory_play" && now.memory && memoryRoundKey(now.memory) === roundKey) void openRound(now.memory, now.memory.round);
      });
  }, [playing, roundKey, room.id, gameId, round, length, openRound]);

  const sequence = playing && secret?.key === roundKey ? secret.sequence : null;

  // Gösterim biter, cevap sırası başlar (TV'nin kendi saati).
  const showKey = `${roundKey}-${showEndsAt}`;
  useEffect(() => {
    if (!playing) return;
    const timer = setTimeout(() => setInputKey(showKey), Math.max(0, showEndsAt - Date.now()));
    return () => clearTimeout(timer);
  }, [playing, showKey, showEndsAt]);
  const phase = status === "memory_reveal" ? "reveal" : inputKey === showKey ? "input" : "show";

  const playback = useMemoryPlayback(sequence, showEndsAt - showMs(length), playing && phase === "show");
  const litIndex = playback.lit?.index ?? -1;

  const litPad = playback.lit?.pad ?? -1;
  // Her ışığın kendi notası var: dizi kulakla da akılda kalır.
  useEffect(() => {
    if (litIndex >= 0 && litPad >= 0) SoundManager.getInstance().playSFX(toneSound(MEMORY_TONES_HZ[litPad] ?? MEMORY_TONES_HZ[0]), 0.7);
  }, [litIndex, litPad, showKey]);

  // Cevaplar: yalnız host okur (answers kuralı), tur başına tek sorgu.
  const { loaded, answers } = useRoundAnswers(room.id, roundKey, playing);
  const byPlayer = useMemo(() => memoryAnswers(answers, length), [answers, length]);

  // Tur kapanır: herkes cevapladıysa hemen, yoksa süre dolunca (yarım dizilerin
  // gelmesi için kısa bir pay). TV yenilendiyse ilk okuma ve dizi gelmeden kapanmaz.
  useEffect(() => {
    if (!playing || !roundKey || !loaded || !sequence) return;
    const everyone = players.length > 0 && players.every((p) => p.id in byPlayer);
    const deadline = inputEndsAt + MEMORY_CLOSE_GRACE_MS;
    const closeAt = everyone ? Math.min(deadline, Math.max(Date.now(), showEndsAt) + MEMORY_AFTER_ALL_MS) : deadline;
    const timer = setTimeout(
      () => {
        const now = latest.current;
        // Beklerken personel oyunu bitirmiş ya da tur zaten kapanmış olabilir.
        if (resolvedKey.current === roundKey || now.status !== "memory_play" || !now.memory || memoryRoundKey(now.memory) !== roundKey) return;
        resolvedKey.current = roundKey;
        void updateRoomStatus("memory_reveal", { memory: applyMemoryRound(now.memory, sequence, byPlayer) });
      },
      Math.max(0, closeAt - Date.now()),
    );
    return () => clearTimeout(timer);
  }, [playing, roundKey, loaded, sequence, players, byPlayer, showEndsAt, inputEndsAt, updateRoomStatus]);

  const revealing = status === "memory_reveal" && memory?.reveal != null;
  const reveal = revealing ? (memory?.reveal ?? null) : null;

  // Açılış: önce doğru dizi, sonra satırlar; süre dolunca sıradaki tur ya da bitiş.
  useEffect(() => {
    if (!revealing || !roundKey) return;
    const rows = setTimeout(() => setRowsKey(roundKey), MEMORY_ROWS_DELAY_MS);
    const next = setTimeout(() => {
      const now = latest.current;
      if (advancedKey.current === roundKey || now.status !== "memory_reveal" || !now.memory || memoryRoundKey(now.memory) !== roundKey) return;
      advancedKey.current = roundKey;
      if (now.memory.round + 1 >= now.memory.rounds) finish(now.memory);
      else void openRound(now.memory, now.memory.round + 1);
    }, MEMORY_REVEAL_MS);
    return () => {
      clearTimeout(rows);
      clearTimeout(next);
    };
  }, [revealing, roundKey, openRound, finish]);
  const rowsShown = revealing && rowsKey === roundKey;

  // Tabelalar sönerken ve doğru dizi açılırken birer ışık sesi.
  useEffect(() => {
    if (playing && phase === "input") SoundManager.getInstance().playSFX(sounds.LIGHTS_OFF, 0.5);
    else if (revealing) SoundManager.getInstance().playSFX(sounds.LIGHTS_ON, 0.6);
  }, [playing, phase, revealing, showKey]);

  const backToLobby = () => {
    openToken.current += 1;
    return updateRoomStatus("night_lobby", { active_game: "none" });
  };

  const handleEndGameEarly = () => {
    if (!memory || status === "memory_finished") {
      void backToLobby();
      return;
    }
    resolvedKey.current = roundKey;
    advancedKey.current = roundKey;
    finish(memory);
  };

  const handlePlayAgain = async () => {
    openToken.current += 1;
    setIntroDone(false);
    startedGame.current = false;
    try {
      await Promise.all([resetPlayersForNewGame(players.map((p) => p.id)), clearRoomAnswers(room.id)]);
    } catch (err) {
      console.error("[HostMemory] Yeni oyun sıfırlaması başarısız:", err);
    }
    await updateRoomStatus("memory_intro", { memory: null, current_round: 0, ...NIGHT_ROUND_OPEN });
  };

  const inPlay = memory !== null && (status === "memory_play" || status === "memory_reveal");
  const finished = status === "memory_finished";
  const finalRound = memory !== null && memoryMultiplier(memory.round, memory.rounds) > 1;

  const names = useMemo(() => new Map(players.map((p) => [p.id, p.nickname])), [players]);
  const nameOf = useCallback((id: string) => names.get(id) ?? "?", [names]);
  const playerIds = useMemo(() => players.map((p) => p.id), [players]);

  // Satırlar görünene kadar tablo turun puanını ele vermez.
  const shownScores = useMemo(() => (memory ? (revealing && !rowsShown ? memoryScoresBefore(memory) : memory.scores) : {}), [memory, revealing, rowsShown]);
  const standings = useMemo(() => rankByScore(shownScores, playerIds), [shownScores, playerIds]);
  const gained = useMemo(() => new Set(reveal && rowsShown ? Object.keys(reveal.gains) : []), [reveal, rowsShown]);
  const rows = useMemo(() => (reveal ? memoryRevealRows(reveal, playerIds) : []), [reveal, playerIds]);
  const answeredIds = reveal ? playerIds.filter((id) => id in reveal.correct) : playerIds.filter((id) => id in byPlayer);

  // Sunucu konuşur: her anın repliği bir kez çalar.
  let line: MemoryLine | null = null;
  if (playing) line = round === 0 ? "acilis" : finalRound ? "son-tur" : null;
  else if (reveal) line = rowsShown && anyPerfect(reveal) ? "kusursuz" : null;
  else if (memory && finished) line = "kazanan";
  const speech = useHostSpeech(line, `${roundKey}-${status}`, {
    url: (l) => memoryVoiceUrl(l, locale),
    bubbleMs: (l) => BUBBLE_MS[l],
    delayMs: (l) => (l === "kazanan" ? VOICE_WINNER_DELAY_MS : VOICE_DELAY_MS),
  });
  const speaking = inPlay || finished ? speech : null;

  const prompt = phase === "reveal" ? (rowsShown ? t("neon.roundDone") : t("memory.revealPrompt")) : phase === "input" ? t("memory.inputPrompt") : t("memory.watchPrompt");

  const fade = {
    initial: { opacity: 0 },
    animate: { opacity: 1 },
    exit: { opacity: 0 },
    transition: { duration: DURATION.base },
  };

  return (
    <TVScaleFrame>
      <div className="relative h-full w-full overflow-hidden">
        {(inPlay || finished) && <NeonBackdrop dimmed={finished} />}
        <NeonSpeech speechKey={speaking?.key ?? null} text={speaking ? t(`memory.voice.${speaking.line}`) : ""} />

        <div className="relative flex h-full w-full flex-col px-20 py-12">
          <HostHeader room={room} onEndGameEarly={handleEndGameEarly} onReturnToLobby={backToLobby} />

          <div className="relative min-h-0 flex-1">
            <AnimatePresence mode="wait">
              {!inPlay && !finished && !introDone && (
                <motion.div key="intro" className="h-full w-full" {...fade}>
                  <GameIntroCinematic
                    eyebrow={MEMORY_CARD.titlePrefix}
                    title={MEMORY_CARD.titleHighlight}
                    subtitle={t("memory.introSubtitle")}
                    roster={players.map((p) => p.nickname)}
                    steps={[
                      { icon: "👀", text: t("memory.introStep1") },
                      { icon: "📱", text: t("memory.introStep2") },
                      { icon: "✨", text: t("memory.introStep3") },
                    ]}
                    onComplete={() => setIntroDone(true)}
                  />
                </motion.div>
              )}

              {!inPlay && !finished && introDone && (
                <motion.div key="waiting" className="flex h-full w-full flex-col items-center justify-center gap-6 text-center" {...fade}>
                  <h2 className="text-6xl font-extrabold text-ink">{gameTitle("memory")}</h2>
                  <p className="text-3xl text-ink-2">{t("race.needPlayers")}</p>
                </motion.div>
              )}

              {inPlay && memory && (
                <motion.div
                  key="play"
                  className="h-full w-full"
                  data-testid="memory-stage"
                  data-round={memory.round}
                  data-length={memory.length}
                  data-phase={phase}
                  data-answered={answeredIds.length}
                  {...fade}
                >
                  <NeonRoundBar
                    round={memory.round}
                    rounds={memory.rounds}
                    double={finalRound}
                    counter={phase === "show" ? undefined : t("neon.answered", answeredIds.length, playerIds.length)}
                    prompt={prompt}
                    promptKey={`${showKey}-${phase}-${rowsShown}`}
                    timer={phase === "input" ? { key: showKey, endsAt: inputEndsAt, totalMs: inputMs(memory.length) } : null}
                    testId="memory"
                  />
                  <NeonStandings standings={standings} nameOf={nameOf} gained={gained} testId="memory" />

                  <div className="absolute bottom-0 left-0 top-[188px] w-[1300px]">
                    <AnimatePresence mode="wait">
                      {reveal ? (
                        <motion.div key={`reveal-${roundKey}`} className="h-full w-full" {...fade}>
                          <MemoryRevealPanel sequence={reveal.sequence} rows={rows} nameOf={nameOf} showRows={rowsShown} />
                        </motion.div>
                      ) : (
                        <motion.div key={`signs-${roundKey}`} className="flex h-full w-full flex-col items-center justify-center gap-12" {...fade}>
                          <MemorySignRow lit={playback.lit?.pad ?? null} dimmed={phase === "input"} />
                          <MemoryDots total={memory.length} filled={phase === "input" ? memory.length : playback.played} />
                          <ul className="flex h-12 list-none flex-wrap items-center justify-center gap-3 overflow-hidden" data-testid="memory-answered">
                            {phase === "input" &&
                              answeredIds.slice(0, ANSWERED_CHIPS).map((id) => (
                                <motion.li
                                  key={id}
                                  className="surface max-w-[220px] truncate rounded-full px-5 py-1.5 text-2xl font-semibold text-ink"
                                  initial={{ opacity: 0, scale: 0.8 }}
                                  animate={{ opacity: 1, scale: 1 }}
                                  transition={{ duration: DURATION.base }}
                                >
                                  ✓ {nameOf(id)}
                                </motion.li>
                              ))}
                          </ul>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                </motion.div>
              )}

              {finished && (
                <motion.div key="finished" className="h-full w-full" data-testid="memory-finished" {...fade}>
                  {(standings[0]?.score ?? 0) > 0 && <ConfettiCanvas trigger autoCannon className="pointer-events-none" />}
                  <NeonFinale
                    standings={standings}
                    nameOf={nameOf}
                    title={t("memory.finaleTitle")}
                    emptyTitle={t("neon.nobodyScored")}
                    trophy={
                      <div className="mb-10 flex items-center gap-9" aria-hidden="true">
                        {MEMORY_SIGNS.map((sign) => (
                          <NeonSign key={sign.pad} pad={sign.pad} size={60} lit animated={false} />
                        ))}
                      </div>
                    }
                    onPlayAgain={handlePlayAgain}
                    onBackToLobby={backToLobby}
                  />
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </TVScaleFrame>
  );
}
