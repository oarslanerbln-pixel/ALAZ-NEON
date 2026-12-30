import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";

import { CountPlayStage, CountRevealStage } from "../../../components/count/CountStage";
import { LightCluster } from "../../../components/count/LightCluster";
import { useCountPhase, useCountReveal } from "../../../components/count/useCountClock";
import { NeonBackdrop } from "../../../components/neon/NeonBackdrop";
import { NeonFinale } from "../../../components/neon/NeonFinale";
import { NeonRoundBar } from "../../../components/neon/NeonRoundBar";
import { NeonSpeech } from "../../../components/neon/NeonSpeech";
import { NeonStandings } from "../../../components/neon/NeonStandings";
import { TVScaleFrame } from "../../../components/TVScaleFrame";
import { useHostSpeech } from "../../../hooks/useHostSpeech";
import { useLocale } from "../../../hooks/useLocale";
import { useRoundAnswers } from "../../../hooks/useRoundAnswers";
import { SoundManager, sounds } from "../../../lib/audio";
import {
  COUNT_GUESS_MS,
  COUNT_LINES,
  COUNT_REVEAL_MS,
  COUNT_SHOW_MS,
  applyCountRound,
  countChips,
  countCloseAt,
  countMultiplier,
  countRoundKey,
  countScoresBefore,
  countVoiceUrl,
  newCountState,
  openCountRoundAt,
  parseCountGuess,
  pickCount,
  type CountLine,
  type CountState,
} from "../../../lib/count";
import { GAME_CARDS, gameTitle } from "../../../lib/gameCatalog";
import { clearRoomAnswers, resetPlayersForNewGame } from "../../../lib/gameReset";
import { DURATION } from "../../../lib/motion";
import { finishNightRound, NIGHT_ROUND_OPEN } from "../../../lib/nightAwards";
import { nightPointsForPlayers } from "../../../lib/nightLeague";
import { loadCountSecret, saveCountSecret, type CountSecret } from "../../../lib/roundSecret";
import { secureRandom } from "../../../lib/secureRandom";
import { rankByScore } from "../../../lib/standings";
import { GameIntroCinematic } from "../components/GameIntroCinematic";
import { HostHeader } from "../components/HostHeader";
import type { HostGameProps } from "../gameDisplays";

const COUNT_CARD = GAME_CARDS.find((c) => c.id === "count")!;

/** Turun gizlisi host belleğinde: hangi tura ait olduğuyla birlikte. */
interface RoundSecret extends CountSecret {
  key: string;
}

const NO_GUESSES: Record<string, number> = {};
const NO_SCORES: Record<string, number> = {};
const NO_ONE: ReadonlySet<string> = new Set();

/** Bitişte önce fanfar çalar, sunucu sonra konuşur. */
const VOICE_WINNER_DELAY_MS = 1200;
const BUBBLE_MS: Record<CountLine, number> = { acilis: 3400, "son-tur": 3400, tam: 3200, kazanan: 5200 };

export function HostCountDisplay({ room, players, updateRoomStatus, updatePlayerScore }: HostGameProps) {
  const { t, locale } = useLocale();
  const count = room.count ?? null;
  const status = room.status;

  const [introDone, setIntroDone] = useState(false);
  const [secret, setSecret] = useState<RoundSecret | null>(null);

  // Zamanlayıcılar ve bekleyen yazımlar her zaman güncel odayı görsün.
  const latest = useRef({ count, status, players, roomId: room.id, secret });
  useEffect(() => {
    latest.current = { count, status, players, roomId: room.id, secret };
  });
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);
  const resolvedKey = useRef("");
  const advancedKey = useRef("");
  const startedGame = useRef(false);
  const finishedGame = useRef(0);
  /** Gizlisi o an yazılan ya da okunan tur: aynı tur iki kez açılmaz, iki kez okunmaz. */
  const pendingKey = useRef("");
  /** Herkesin tahmin ettiğinin ilk görüldüğü an (tur başına). */
  const allAnswered = useRef({ key: "", at: 0 });

  /**
   * Yeni tur: ışık sayısı host'ta seçilir (`secureRandom`) ve odaya tur
   * yazılmadan ÖNCE gizli belgeye kaydedilir; oda belgesine sayı girmez.
   */
  const openRound = useCallback(
    async (base: CountState, round: number) => {
      const key = countRoundKey({ game_id: base.game_id, round });
      if (pendingKey.current === key) return;
      pendingKey.current = key;
      const picked: CountSecret = { count: pickCount(round, secureRandom), seed: 1 + Math.floor(secureRandom() * 0x7fffffff) };
      try {
        await saveCountSecret(latest.current.roomId, base.game_id, round, picked);
      } catch (err) {
        // Tur yine açılır (sayı bellekte); TV yenilenirse bu tur baştan kurulur.
        console.error("[HostCount] Turun gizlisi kaydedilemedi:", err);
      }
      try {
        // Beklerken personel oyunu bitirmiş ya da lobiye dönmüş olabilir.
        if (!alive.current || finishedGame.current === base.game_id) return;
        setSecret({ key, ...picked });
        const next = openCountRoundAt(base, round, Date.now());
        await updateRoomStatus("count_play", { count: next, current_round: round + 1, total_rounds: next.rounds });
      } finally {
        if (pendingKey.current === key) pendingKey.current = "";
      }
    },
    [updateRoomStatus],
  );

  /** Bitiş: oyun skoru ve gece ligi (F1 sıra puanı) yazılır. Aynı oyun iki kez bitmez. */
  const finish = useCallback(
    (state: CountState) => {
      if (finishedGame.current === state.game_id) return;
      finishedGame.current = state.game_id;
      const { players: everyone, roomId } = latest.current;
      const scored = everyone.map((p) => ({ ...p, total_score: state.scores[p.id] ?? 0 }));
      // Yazımlar sırayla kuyruğa girer: skorlar bitiş durumundan önce ulaşır.
      for (const p of scored) void updatePlayerScore(p.id, p.total_score);
      finishNightRound(roomId, nightPointsForPlayers("individual", scored));
      SoundManager.getInstance().playSFX(sounds.FANFARE, 0.8);
      void updateRoomStatus("count_finished", { count: state });
    },
    [updatePlayerScore, updateRoomStatus],
  );

  useEffect(() => {
    for (const line of COUNT_LINES) SoundManager.getInstance().preload(countVoiceUrl(line, locale));
  }, [locale]);

  // Dashboard'dan "lobby" ile açılan odalar için.
  useEffect(() => {
    if (status === "lobby") updateRoomStatus("count_intro", { count: null });
  }, [status, updateRoomStatus]);

  // Açılış bitti ve yeterli oyuncu var: ilk turu kur.
  const enoughPlayers = players.length >= 2;
  useEffect(() => {
    if (status !== "count_intro" || count || !introDone || !enoughPlayers || startedGame.current) return;
    startedGame.current = true;
    openRound(newCountState(Date.now()), 0).catch((err) => console.error("[HostCount] İlk tur açılamadı:", err));
  }, [status, count, introDone, enoughPlayers, openRound]);

  const roundKey = count ? countRoundKey(count) : "";
  const gameId = count?.game_id ?? 0;
  const round = count?.round ?? 0;
  const showEndsAt = count?.show_ends_at ?? 0;
  const guessEndsAt = count?.guess_ends_at ?? 0;
  const playing = status === "count_play" && count !== null;
  const secretReady = roundKey !== "" && secret?.key === roundKey;

  // TV tur ortasında yenilendi: gizli belgeden okunur. Bu tura ait kayıt yoksa
  // (yazılamamış) aynı tur yeni ışıklarla baştan kurulur.
  useEffect(() => {
    if (!playing || secretReady || pendingKey.current === roundKey) return;
    pendingKey.current = roundKey;
    loadCountSecret(room.id, gameId, round)
      .catch((err) => {
        console.error("[HostCount] Turun gizlisi okunamadı:", err);
        return null;
      })
      .then((found) => {
        if (pendingKey.current === roundKey) pendingKey.current = "";
        const now = latest.current;
        if (!alive.current || now.status !== "count_play" || !now.count || countRoundKey(now.count) !== roundKey) return;
        if (found) setSecret({ key: roundKey, ...found });
        else openRound(now.count, now.count.round).catch((err) => console.error("[HostCount] Tur yeniden açılamadı:", err));
      });
  }, [playing, secretReady, roundKey, room.id, gameId, round, openRound]);

  // Tahminler: yalnız host okur (answers kuralı).
  const { loaded, answers } = useRoundAnswers(room.id, roundKey, playing);
  const guesses = useMemo(() => {
    if (answers.length === 0) return NO_GUESSES;
    const byPlayer: Record<string, number> = {};
    for (const answer of answers) {
      const value = parseCountGuess(answer.data);
      if (value !== null) byPlayer[answer.playerId] = value;
    }
    return byPlayer;
  }, [answers]);

  // Tur: süre dolunca ya da odadaki herkes tahmin edince kapanır (ışıklar
  // sönmeden asla). TV yenilendiyse ilk okuma ve gizli gelmeden kapatılmaz.
  useEffect(() => {
    if (!playing || !loaded || !secretReady) return;
    const everyone = players.length > 0 && players.every((p) => p.id in guesses);
    if (!everyone) allAnswered.current = { key: "", at: 0 };
    else if (allAnswered.current.key !== roundKey) allAnswered.current = { key: roundKey, at: Date.now() };
    const closeAt = countCloseAt({ show_ends_at: showEndsAt, guess_ends_at: guessEndsAt }, everyone ? allAnswered.current.at : null);
    const timer = setTimeout(
      () => {
        const now = latest.current;
        // Beklerken personel oyunu bitirmiş ya da tur zaten kapanmış olabilir.
        if (resolvedKey.current === roundKey || now.status !== "count_play" || !now.count || countRoundKey(now.count) !== roundKey) return;
        if (now.secret?.key !== roundKey) return;
        resolvedKey.current = roundKey;
        void updateRoomStatus("count_reveal", { count: applyCountRound(now.count, now.secret.count, now.secret.seed, guesses) });
      },
      Math.max(0, closeAt - Date.now()),
    );
    return () => clearTimeout(timer);
  }, [playing, loaded, secretReady, roundKey, showEndsAt, guessEndsAt, players, guesses, updateRoomStatus]);

  // Açılış bitince sıradaki tur ya da bitiş.
  useEffect(() => {
    if (status !== "count_reveal" || !roundKey) return;
    const timer = setTimeout(() => {
      const now = latest.current;
      if (advancedKey.current === roundKey || now.status !== "count_reveal" || !now.count || countRoundKey(now.count) !== roundKey) return;
      advancedKey.current = roundKey;
      if (now.count.round + 1 >= now.count.rounds) finish(now.count);
      else openRound(now.count, now.count.round + 1).catch((err) => console.error("[HostCount] Sıradaki tur açılamadı:", err));
    }, COUNT_REVEAL_MS);
    return () => clearTimeout(timer);
  }, [status, roundKey, openRound, finish]);

  const phase = useCountPhase(roundKey, showEndsAt, playing);
  const reveal = status === "count_reveal" ? (count?.reveal ?? null) : null;
  const revealing = reveal !== null;
  const clock = useCountReveal(roundKey, revealing);
  const landed = revealing && clock.landed;
  const scored = revealing && clock.scored;
  const anyExact = reveal !== null && Object.values(reveal.guesses).includes(reveal.count);

  // Işıklar yanar, söner; açılışta yeniden yanar ve sayı yerine oturur.
  useEffect(() => {
    if (!playing || !secretReady) return;
    if (phase === "show") SoundManager.getInstance().playSFX(sounds.LIGHTS_ON, 0.7);
    else if (phase === "guess") SoundManager.getInstance().playSFX(sounds.LIGHTS_OFF, 0.6);
  }, [playing, secretReady, roundKey, phase]);
  const revealStarted = clock.startAt > 0;
  useEffect(() => {
    if (!revealStarted) return;
    if (!landed) SoundManager.getInstance().playSFX(sounds.LIGHTS_ON, 0.6);
    else SoundManager.getInstance().playSFX(anyExact ? sounds.SUCCESS : sounds.CLICK, 0.7);
  }, [revealStarted, landed, anyExact, roundKey]);

  const backToLobby = () => updateRoomStatus("night_lobby", { active_game: "none" });

  const handleEndGameEarly = () => {
    if (!count || status === "count_finished") {
      backToLobby();
      return;
    }
    resolvedKey.current = roundKey;
    advancedKey.current = roundKey;
    finish(count);
  };

  const handlePlayAgain = async () => {
    setIntroDone(false);
    setSecret(null);
    startedGame.current = false;
    try {
      await Promise.all([resetPlayersForNewGame(players.map((p) => p.id)), clearRoomAnswers(room.id)]);
    } catch (err) {
      console.error("[HostCount] Yeni oyun sıfırlaması başarısız:", err);
    }
    await updateRoomStatus("count_intro", { count: null, current_round: 0, ...NIGHT_ROUND_OPEN });
  };

  const inPlay = count !== null && (status === "count_play" || status === "count_reveal");
  const finished = status === "count_finished";
  const finalRound = count !== null && countMultiplier(count.round, count.rounds) > 1;

  const names = useMemo(() => new Map(players.map((p) => [p.id, p.nickname])), [players]);
  const nameOf = useCallback((id: string) => names.get(id) ?? "?", [names]);
  const playerIds = useMemo(() => players.map((p) => p.id), [players]);

  // Tablo, tahminler dizilene kadar turdan önceki puanı gösterir.
  const scores = count?.scores ?? NO_SCORES;
  const shownScores = useMemo(
    () => (reveal && !scored ? countScoresBefore({ scores, reveal }) : scores),
    [scores, reveal, scored],
  );
  const standings = useMemo(() => rankByScore(shownScores, playerIds), [shownScores, playerIds]);
  const gained = useMemo(() => new Set(scored && reveal ? Object.keys(reveal.gains) : []), [scored, reveal]);
  const answered = useMemo(() => (playing ? new Set(Object.keys(guesses)) : NO_ONE), [playing, guesses]);
  const chips = useMemo(() => (reveal ? countChips(reveal, playerIds) : null), [reveal, playerIds]);
  const answeredCount = reveal ? playerIds.filter((id) => id in reveal.guesses).length : playerIds.filter((id) => id in guesses).length;

  // Sunucu konuşur: her anın repliği bir kez çalar.
  let line: CountLine | null = null;
  if (count && status === "count_play") line = count.round === 0 ? "acilis" : finalRound ? "son-tur" : null;
  else if (landed && anyExact) line = "tam";
  else if (count && finished && (standings[0]?.score ?? 0) > 0) line = "kazanan";
  const speech = useHostSpeech(line, `${roundKey}-${status}`, {
    url: (l) => countVoiceUrl(l, locale),
    bubbleMs: (l) => BUBBLE_MS[l],
    delayMs: (l) => (l === "kazanan" ? VOICE_WINNER_DELAY_MS : 250),
  });
  const speaking = inPlay || finished ? speech : null;

  let prompt = t("count.ready");
  let promptKey = `${roundKey}-ready`;
  let timer: { key: string; endsAt: number; totalMs: number } | null = null;
  if (revealing) {
    prompt = landed && reveal ? t("count.resultPrompt", reveal.count) : t("count.revealPrompt");
    promptKey = `${roundKey}-reveal-${landed}`;
  } else if (phase === "show") {
    prompt = t("count.showPrompt");
    promptKey = `${roundKey}-show`;
    timer = { key: promptKey, endsAt: showEndsAt, totalMs: COUNT_SHOW_MS };
  } else if (phase === "guess") {
    prompt = t("count.guessPrompt");
    promptKey = `${roundKey}-guess`;
    timer = { key: promptKey, endsAt: guessEndsAt, totalMs: COUNT_GUESS_MS };
  }
  const showCounter = revealing || phase === "guess";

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
        <NeonSpeech speechKey={speaking?.key ?? null} text={speaking ? t(`count.voice.${speaking.line}`) : ""} />

        <div className="relative flex h-full w-full flex-col px-20 py-12">
          <HostHeader room={room} onEndGameEarly={handleEndGameEarly} onReturnToLobby={backToLobby} />

          <div className="relative min-h-0 flex-1">
            <AnimatePresence mode="wait">
              {!inPlay && !finished && !introDone && (
                <motion.div key="intro" className="h-full w-full" {...fade}>
                  <GameIntroCinematic
                    eyebrow={COUNT_CARD.titlePrefix}
                    title={COUNT_CARD.titleHighlight}
                    subtitle={t("count.introSubtitle")}
                    roster={players.map((p) => p.nickname)}
                    steps={[
                      { icon: "💡", text: t("count.introStep1") },
                      { icon: "📱", text: t("count.introStep2") },
                      { icon: "🎯", text: t("count.introStep3") },
                    ]}
                    onComplete={() => setIntroDone(true)}
                  />
                </motion.div>
              )}

              {!inPlay && !finished && introDone && (
                <motion.div key="waiting" className="flex h-full w-full flex-col items-center justify-center gap-6 text-center" {...fade}>
                  <h2 className="text-6xl font-extrabold text-ink">{gameTitle("count")}</h2>
                  <p className="text-3xl text-ink-2">{t("race.needPlayers")}</p>
                </motion.div>
              )}

              {inPlay && count && (
                <motion.div
                  key="play"
                  className="h-full w-full"
                  data-testid="count-stage"
                  data-round={count.round}
                  data-phase={revealing ? "reveal" : phase}
                  data-landed={landed}
                  data-answered={answeredCount}
                  {...fade}
                >
                  {/* Sahne önce çizilir: ışıkların halesi şeridin ve tablonun altında kalır. */}
                  {reveal && chips ? (
                    <CountRevealStage key={`${roundKey}-reveal`} reveal={reveal} clock={clock} chips={chips.chips} more={chips.more} nameOf={nameOf} />
                  ) : (
                    <CountPlayStage key={roundKey} phase={phase} lights={secretReady ? secret : null} showStartsAt={showEndsAt - COUNT_SHOW_MS} guessEndsAt={guessEndsAt} />
                  )}
                  <NeonRoundBar
                    round={count.round}
                    rounds={count.rounds}
                    double={finalRound}
                    counter={showCounter ? t("neon.answered", answeredCount, playerIds.length) : undefined}
                    prompt={prompt}
                    promptKey={promptKey}
                    timer={timer}
                    testId="count"
                  />
                  <NeonStandings standings={standings} nameOf={nameOf} gained={gained} answered={answered} gains={scored && reveal ? reveal.gains : undefined} testId="count" />
                </motion.div>
              )}

              {finished && (
                <motion.div key="finished" className="h-full w-full" data-testid="count-finished" {...fade}>
                  <NeonFinale
                    standings={standings}
                    nameOf={nameOf}
                    title={t("count.finaleTitle")}
                    emptyTitle={t("neon.nobodyScored")}
                    trophy={<LightCluster />}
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
