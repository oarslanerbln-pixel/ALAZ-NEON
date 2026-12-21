import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { collection, onSnapshot, query, where } from "firebase/firestore";

import { ConfettiCanvas } from "../../../components/ConfettiCanvas";
import { ShowcaseBackdrop } from "../../../components/slice/SliceArt";
import { SliceFinale } from "../../../components/slice/SliceFinale";
import { SliceShowcase } from "../../../components/slice/SliceShowcase";
import { SliceStandings } from "../../../components/slice/SliceStandings";
import { useSliceReveal } from "../../../components/slice/useSliceReveal";
import { TVScaleFrame } from "../../../components/TVScaleFrame";
import { useLocale } from "../../../hooks/useLocale";
import { SoundManager, sounds } from "../../../lib/audio";
import { db } from "../../../lib/firebase";
import { GAME_CARDS, gameTitle } from "../../../lib/gameCatalog";
import { clearRoomAnswers, resetPlayersForNewGame } from "../../../lib/gameReset";
import { DURATION, EASE } from "../../../lib/motion";
import { finishNightRound, NIGHT_ROUND_OPEN } from "../../../lib/nightAwards";
import { nightPointsForPlayers } from "../../../lib/nightLeague";
import { secureRandom } from "../../../lib/secureRandom";
import {
  SLICE_LINES,
  SLICE_MIN_PICK_MS,
  SLICE_PICK_MS,
  applySliceRound,
  isFinalSliceRound,
  newSliceState,
  openSliceRound,
  parseSlicePick,
  reachersByPlate,
  sliceOutcome,
  sliceRevealLines,
  sliceRevealMs,
  sliceRoundKey,
  sliceScoresAt,
  sliceStandings,
  sliceVoiceUrl,
  type SliceLine,
  type SliceState,
} from "../../../lib/slice";
import { GameIntroCinematic } from "../components/GameIntroCinematic";
import { HostHeader } from "../components/HostHeader";
import type { HostGameProps } from "../gameDisplays";

const SLICE_CARD = GAME_CARDS.find((c) => c.id === "slice")!;

interface RoundPicks {
  key: string;
  byPlayer: Record<string, number>;
}

const NO_PICKS: Record<string, number> = {};

/** Kalan seçim süresi: açıldığı andaki süreden sıfıra iner (TV'nin kendi saati). */
function PickBar({ endsAt }: { endsAt: number }) {
  const [left] = useState(() => Math.min(SLICE_PICK_MS, Math.max(0, endsAt - Date.now())));
  return (
    <motion.div
      className="h-full w-full origin-left rounded-full bg-accent"
      initial={{ scaleX: left / SLICE_PICK_MS }}
      animate={{ scaleX: 0 }}
      transition={{ duration: left / 1000, ease: "linear" }}
    />
  );
}

/** Garson sonuç göründükten hemen sonra konuşur; bitişte önce fanfar çalar. */
const VOICE_DELAY_MS = 250;
const VOICE_WINNER_DELAY_MS = 1200;
/**
 * Konuşma balonunun ekranda kaldığı süre. Açılış replikleri iki tabak
 * arasına sığmalı (bkz. `sliceRevealLines`), diğerleri sonuna kadar okunur.
 */
const BUBBLE_MS: Record<SliceLine, number> = { acilis: 4200, "son-tur": 4200, carpisti: 3200, afiyet: 3200, kazanan: 5200 };

export function HostSliceDisplay({ room, players, updateRoomStatus, updatePlayerScore }: HostGameProps) {
  const { t, locale } = useLocale();
  const slice = room.slice ?? null;
  const status = room.status;

  const [introDone, setIntroDone] = useState(false);
  const [picks, setPicks] = useState<RoundPicks>({ key: "", byPlayer: {} });

  // Zamanlayıcılar ve dinleyiciler her zaman güncel odayı görsün.
  const latest = useRef({ slice, status, players, roomId: room.id });
  useEffect(() => {
    latest.current = { slice, status, players, roomId: room.id };
  });
  const resolvedKey = useRef("");
  const advancedKey = useRef("");
  const startedGame = useRef(false);
  const finishedGame = useRef(0);

  /** Yeni tur: vitrin host'ta kurulur (karıştırma `secureRandom`). */
  const openRound = useCallback(
    (base: SliceState, round: number) => {
      const next = openSliceRound(base, round, latest.current.players.length, Date.now(), secureRandom);
      return updateRoomStatus("slice_pick", { slice: next, current_round: round + 1, total_rounds: next.rounds });
    },
    [updateRoomStatus],
  );

  /** Bitiş: oyun skoru ve gece ligi (F1 sıra puanı) yazılır. Aynı oyun iki kez bitmez. */
  const finish = useCallback(
    (state: SliceState) => {
      if (finishedGame.current === state.game_id) return;
      finishedGame.current = state.game_id;
      const { players: everyone, roomId } = latest.current;
      const scored = everyone.map((p) => ({ ...p, total_score: state.scores[p.id] ?? 0 }));
      // Yazımlar sırayla kuyruğa girer: skorlar bitiş durumundan önce ulaşır.
      for (const p of scored) void updatePlayerScore(p.id, p.total_score);
      finishNightRound(roomId, nightPointsForPlayers("individual", scored));
      SoundManager.getInstance().playSFX(sounds.FANFARE, 0.8);
      void updateRoomStatus("slice_finished", { slice: state });
    },
    [updatePlayerScore, updateRoomStatus],
  );

  useEffect(() => {
    for (const line of SLICE_LINES) SoundManager.getInstance().preload(sliceVoiceUrl(line, locale));
  }, [locale]);

  // Dashboard'dan "lobby" ile açılan odalar için.
  useEffect(() => {
    if (status === "lobby") updateRoomStatus("slice_intro", { slice: null });
  }, [status, updateRoomStatus]);

  // Açılış bitti ve yeterli oyuncu var: ilk vitrini kur.
  const enoughPlayers = players.length >= 2;
  useEffect(() => {
    if (status !== "slice_intro" || slice || !introDone || !enoughPlayers || startedGame.current) return;
    startedGame.current = true;
    void openRound(newSliceState(Date.now()), 0);
  }, [status, slice, introDone, enoughPlayers, openRound]);

  const roundKey = slice ? sliceRoundKey(slice) : "";
  const plateCount = slice?.plates.length ?? 0;
  const pickEndsAt = slice?.pick_ends_at ?? 0;

  // Seçimler: yalnız host okur (answers kuralı), tur başına tek sorgu.
  useEffect(() => {
    if (status !== "slice_pick" || !roundKey) return;
    const q = query(collection(db, "answers"), where("room_id", "==", room.id), where("round_letter", "==", roundKey));
    return onSnapshot(
      q,
      (snap) => {
        const byPlayer: Record<string, number> = {};
        snap.forEach((d) => {
          const a = d.data();
          const plate = parseSlicePick(a.data, plateCount);
          if (plate !== null && typeof a.player_id === "string" && !(a.player_id in byPlayer)) byPlayer[a.player_id] = plate;
        });
        setPicks({ key: roundKey, byPlayer });
      },
      (err) => {
        console.error("[HostSlice] Seçimler okunamadı:", err);
        // Oyun takılmasın: süre dolunca tur seçimsiz kapanır.
        setPicks((prev) => (prev.key === roundKey ? prev : { key: roundKey, byPlayer: {} }));
      },
    );
  }, [status, roundKey, room.id, plateCount]);

  const picksLoaded = picks.key === roundKey;
  const roundPicks = picksLoaded ? picks.byPlayer : NO_PICKS;

  // Seçim: süre dolunca ya da odadaki herkes seçince kapanır. TV yenilendiyse
  // ilk okuma gelmeden kapatılmaz (yoksa verilmiş seçimler boş sayılırdı).
  useEffect(() => {
    if (status !== "slice_pick" || !roundKey || !picksLoaded) return;
    const everyone = players.length > 0 && players.every((p) => p.id in roundPicks);
    const closeAt = everyone ? Math.min(pickEndsAt, pickEndsAt - SLICE_PICK_MS + SLICE_MIN_PICK_MS) : pickEndsAt;
    const timer = setTimeout(
      () => {
        const now = latest.current;
        // Beklerken personel oyunu bitirmiş ya da tur zaten kapanmış olabilir.
        if (resolvedKey.current === roundKey || now.status !== "slice_pick" || !now.slice || sliceRoundKey(now.slice) !== roundKey) return;
        resolvedKey.current = roundKey;
        void updateRoomStatus("slice_reveal", { slice: applySliceRound(now.slice, roundPicks) });
      },
      Math.max(0, closeAt - Date.now()),
    );
    return () => clearTimeout(timer);
  }, [status, roundKey, picksLoaded, pickEndsAt, players, roundPicks, updateRoomStatus]);

  // Açılış bitince sıradaki tur ya da bitiş.
  useEffect(() => {
    if (status !== "slice_reveal" || !roundKey) return;
    const timer = setTimeout(() => {
      const now = latest.current;
      if (advancedKey.current === roundKey || now.status !== "slice_reveal" || !now.slice || sliceRoundKey(now.slice) !== roundKey) return;
      advancedKey.current = roundKey;
      if (now.slice.round + 1 >= now.slice.rounds) finish(now.slice);
      else void openRound(now.slice, now.slice.round + 1);
    }, sliceRevealMs(plateCount));
    return () => clearTimeout(timer);
  }, [status, roundKey, plateCount, openRound, finish]);

  const revealing = status === "slice_reveal" && slice?.reveal != null;
  const step = useSliceReveal(roundKey, revealing, plateCount);

  // Her tabağın sonucu kendi sesiyle gelir.
  useEffect(() => {
    const reveal = latest.current.slice?.reveal;
    if (!revealing || step.resolved === 0 || !reveal) return;
    const reachers = reachersByPlate(plateCount, reveal.picks)[step.resolved - 1] ?? [];
    const outcome = sliceOutcome(reachers.length);
    const audio = SoundManager.getInstance();
    if (outcome === "solo") audio.playSFX(sounds.PLATE_WIN, 0.7);
    else if (outcome === "clash") audio.playSFX(sounds.PLATE_CLASH, 0.7);
    else audio.playSFX(sounds.CLICK, 0.5);
  }, [revealing, step.resolved, plateCount, roundKey]);

  // Yeni vitrin tezgâha dizilirken kısa bir tık.
  useEffect(() => {
    if (status === "slice_pick" && roundKey) SoundManager.getInstance().playSFX(sounds.CLICK, 0.6);
  }, [status, roundKey]);

  const backToLobby = () => updateRoomStatus("night_lobby", { active_game: "none" });

  const handleEndGameEarly = () => {
    if (!slice || status === "slice_finished") {
      backToLobby();
      return;
    }
    resolvedKey.current = roundKey;
    advancedKey.current = roundKey;
    finish(slice);
  };

  const handlePlayAgain = async () => {
    setIntroDone(false);
    startedGame.current = false;
    try {
      await Promise.all([resetPlayersForNewGame(players.map((p) => p.id)), clearRoomAnswers(room.id)]);
    } catch (err) {
      console.error("[HostSlice] Yeni oyun sıfırlaması başarısız:", err);
    }
    await updateRoomStatus("slice_intro", { slice: null, current_round: 0, ...NIGHT_ROUND_OPEN });
  };

  const inPlay = slice !== null && (status === "slice_pick" || status === "slice_reveal");
  const finished = status === "slice_finished";
  const finalRound = slice !== null && isFinalSliceRound(slice.round, slice.rounds);

  const names = useMemo(() => new Map(players.map((p) => [p.id, p.nickname])), [players]);
  const nameOf = useCallback((id: string) => names.get(id) ?? "?", [names]);
  const playerIds = useMemo(() => players.map((p) => p.id), [players]);

  const reveal = revealing ? (slice?.reveal ?? null) : null;
  const reacherIds = useMemo(() => (reveal ? reachersByPlate(plateCount, reveal.picks) : null), [reveal, plateCount]);
  const reacherNames = useMemo(() => reacherIds?.map((ids) => ids.map(nameOf)) ?? null, [reacherIds, nameOf]);
  // Açılış sürerken tablo yalnız açıklanmış tabakların puanını gösterir.
  const shownScores = useMemo(() => (slice ? sliceScoresAt(slice, revealing ? step.resolved : plateCount) : {}), [slice, revealing, step.resolved, plateCount]);
  const standings = useMemo(() => sliceStandings(shownScores, playerIds), [shownScores, playerIds]);
  const gained = useMemo(
    () => new Set(reveal ? Object.keys(reveal.gains).filter((id) => reveal.picks[id] < step.resolved) : []),
    [reveal, step.resolved],
  );
  const pickedCount = reveal ? playerIds.filter((id) => id in reveal.picks).length : playerIds.filter((id) => id in roundPicks).length;
  const revealOver = revealing && step.focus === null && step.resolved === plateCount;

  // Garson konuşur: her anın repliği bir kez çalar, aynı anda tek replik.
  const revealLines = useMemo(() => (reveal ? sliceRevealLines(plateCount, reveal.picks) : []), [reveal, plateCount]);
  let line: SliceLine | null = null;
  if (slice && status === "slice_pick") line = slice.round === 0 ? "acilis" : finalRound ? "son-tur" : null;
  else if (revealing) line = revealLines.filter((l) => l.plate < step.resolved).at(-1)?.line ?? null;
  else if (slice && finished) line = "kazanan";
  const lineKey = line ? `${roundKey}-${status}-${line}` : "";
  const [speech, setSpeech] = useState<{ key: string; line: SliceLine } | null>(null);
  const [silentKey, setSilentKey] = useState("");
  if (line && speech?.key !== lineKey) setSpeech({ key: lineKey, line });
  useEffect(() => {
    if (!speech) return;
    const audio = SoundManager.getInstance();
    const url = sliceVoiceUrl(speech.line, locale);
    const start = setTimeout(
      () => {
        audio.setMusicDuck(0.35);
        audio.playSFX(url, 0.95);
      },
      speech.line === "kazanan" ? VOICE_WINNER_DELAY_MS : VOICE_DELAY_MS,
    );
    const stop = setTimeout(() => {
      setSilentKey(speech.key);
      audio.setMusicDuck(1);
    }, BUBBLE_MS[speech.line]);
    return () => {
      clearTimeout(start);
      clearTimeout(stop);
      audio.stopSound(url);
      audio.setMusicDuck(1);
    };
  }, [speech, locale]);
  const speaking = (inPlay || finished) && speech && silentKey !== speech.key ? speech : null;

  const fade = {
    initial: { opacity: 0 },
    animate: { opacity: 1 },
    exit: { opacity: 0 },
    transition: { duration: DURATION.base },
  };

  return (
    <TVScaleFrame>
      <div className="relative h-full w-full overflow-hidden">
        {(inPlay || finished) && <ShowcaseBackdrop dimmed={finished} />}

        <div className="pointer-events-none absolute inset-x-0 top-7 z-30 flex justify-center">
          <AnimatePresence>
            {speaking && (
              <motion.p
                key={speaking.key}
                data-testid="slice-speech"
                className="relative max-w-[980px] rounded-3xl bg-ink px-8 py-4 text-center text-3xl font-bold leading-snug text-bg shadow-2xl"
                style={{ transformOrigin: "50% 100%" }}
                initial={{ opacity: 0, scale: 0.85, y: 12 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95 }}
                transition={{ duration: DURATION.fast, ease: EASE.out }}
              >
                {t(`slice.voice.${speaking.line}`)}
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
                    eyebrow={SLICE_CARD.titlePrefix}
                    title={SLICE_CARD.titleHighlight}
                    subtitle={t("slice.introSubtitle")}
                    roster={players.map((p) => p.nickname)}
                    steps={[
                      { icon: "📱", text: t("slice.introStep1") },
                      { icon: "🍰", text: t("slice.introStep2") },
                      { icon: "💥", text: t("slice.introStep3") },
                    ]}
                    onComplete={() => setIntroDone(true)}
                  />
                </motion.div>
              )}

              {!inPlay && !finished && introDone && (
                <motion.div key="waiting" className="flex h-full w-full flex-col items-center justify-center gap-6 text-center" {...fade}>
                  <h2 className="text-6xl font-extrabold text-ink">{gameTitle("slice")}</h2>
                  <p className="text-3xl text-ink-2">{t("race.needPlayers")}</p>
                </motion.div>
              )}

              {inPlay && slice && (
                <motion.div
                  key="play"
                  className="h-full w-full"
                  data-testid="slice-stage"
                  data-round={slice.round}
                  data-plates={plateCount}
                  data-phase={status === "slice_reveal" ? "reveal" : "pick"}
                  {...fade}
                >
                  <div className="surface absolute left-0 top-0 w-[1300px] rounded-3xl px-8 py-5">
                    <div className="flex items-center gap-6">
                      <p className="shrink-0 text-5xl font-extrabold tabular-nums text-ink" data-testid="slice-round">
                        {t("slice.round", slice.round + 1, slice.rounds)}
                      </p>
                      {finalRound && (
                        <span className="shrink-0 rounded-full bg-accent px-6 py-1.5 text-3xl font-extrabold text-bg" data-testid="slice-double">
                          {t("slice.double")}
                        </span>
                      )}
                      <p
                        className="ml-auto shrink-0 text-4xl font-extrabold tabular-nums text-accent"
                        data-testid="slice-picked-count"
                        data-picked={pickedCount}
                      >
                        {t("slice.picked", pickedCount, playerIds.length)}
                      </p>
                    </div>
                    <AnimatePresence mode="wait">
                      <motion.p
                        key={`${roundKey}-${status}-${revealOver}`}
                        className="mt-2 truncate text-3xl font-semibold text-ink-2"
                        initial={{ opacity: 0, y: 12 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: DURATION.fast, ease: EASE.out }}
                      >
                        {t(revealOver ? "slice.roundDone" : revealing ? "slice.revealing" : "slice.pickPrompt")}
                      </motion.p>
                    </AnimatePresence>
                    <div className="mt-4 h-3 overflow-hidden rounded-full bg-surface-2">
                      {status === "slice_pick" && <PickBar key={roundKey} endsAt={pickEndsAt} />}
                    </div>
                  </div>

                  <SliceStandings standings={standings} nameOf={nameOf} gained={gained} />
                  <SliceShowcase plates={slice.plates} roundKey={roundKey} step={step} reachers={reacherNames} />
                </motion.div>
              )}

              {finished && (
                <motion.div key="finished" className="h-full w-full" data-testid="slice-finished" {...fade}>
                  {(standings[0]?.score ?? 0) > 0 && <ConfettiCanvas trigger autoCannon className="pointer-events-none" />}
                  <SliceFinale
                    standings={standings}
                    nameOf={nameOf}
                    trophy={slice?.plates.at(-1)?.dessert ?? null}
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
