import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";

import { NeonBackdrop } from "../../../components/neon/NeonBackdrop";
import { NeonFinale } from "../../../components/neon/NeonFinale";
import { NeonRoundBar } from "../../../components/neon/NeonRoundBar";
import { NeonSpeech } from "../../../components/neon/NeonSpeech";
import { NeonStandings } from "../../../components/neon/NeonStandings";
import { NEON, NEON_TONES } from "../../../components/neon/neonArt";
import { OddLitGlyph } from "../../../components/odd/OddGlyph";
import { OddGrid } from "../../../components/odd/OddGrid";
import { OddSidePanel } from "../../../components/odd/OddSidePanel";
import { ODD_GRID, ODD_PANEL_WIDTH } from "../../../components/odd/oddShapes";
import { TVScaleFrame } from "../../../components/TVScaleFrame";
import { useHostSpeech } from "../../../hooks/useHostSpeech";
import { useLocale } from "../../../hooks/useLocale";
import { useRoundAnswers } from "../../../hooks/useRoundAnswers";
import { SoundManager, sounds } from "../../../lib/audio";
import { GAME_CARDS, gameTitle } from "../../../lib/gameCatalog";
import { clearRoomAnswers, resetPlayersForNewGame } from "../../../lib/gameReset";
import { DURATION } from "../../../lib/motion";
import { finishNightRound, NIGHT_ROUND_OPEN } from "../../../lib/nightAwards";
import { nightPointsForPlayers } from "../../../lib/nightLeague";
import {
  ODD_LINES,
  ODD_REVEAL_MS,
  ODD_ROUND_MS,
  ODD_STAMP_AT_MS,
  applyOddRound,
  newOddState,
  oddCellLabel,
  oddCloseAt,
  oddLayout,
  oddMultiplier,
  oddPicks,
  oddPointsLandAt,
  oddRoundKey,
  oddScoresBefore,
  oddVoiceUrl,
  openOddRound,
  pickOdd,
  type OddLine,
  type OddSecret,
  type OddState,
} from "../../../lib/odd";
import { loadOddSecret, saveOddSecret } from "../../../lib/roundSecret";
import { secureRandom } from "../../../lib/secureRandom";
import { rankByScore } from "../../../lib/standings";
import type { RoomStatus } from "../../../types/database";
import { GameIntroCinematic } from "../components/GameIntroCinematic";
import { HostHeader } from "../components/HostHeader";
import type { HostGameProps } from "../gameDisplays";

const ODD_CARD = GAME_CARDS.find((c) => c.id === "odd")!;

/** Bitişte önce fanfar çalar, sunucu sonra konuşur. */
const VOICE_WINNER_DELAY_MS = 1200;
const VOICE_DELAY_MS = 250;
const BUBBLE_MS: Record<OddLine, number> = { acilis: 4200, "son-tur": 4200, kazanan: 5200 };
/** Gizli yazılamazsa (ağ) yeniden deneme: aralık ve en çok deneme. */
const SECRET_RETRY_MS = 2000;
const SECRET_TRIES = 3;

/** Turun gizlisi: yalnız TV'nin belleğinde ve `rooms/{id}/secret/odd` içinde. */
interface HeldSecret {
  key: string;
  value: OddSecret;
}

const NO_GAINS: Readonly<Record<string, number>> = {};

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

export function HostOddDisplay({ room, players, updateRoomStatus, updatePlayerScore }: HostGameProps) {
  const { t, locale } = useLocale();
  const odd = room.odd ?? null;
  const status = room.status;

  const [introDone, setIntroDone] = useState(false);
  const [held, setHeld] = useState<HeldSecret | null>(null);

  // Zamanlayıcılar ve dinleyiciler her zaman güncel odayı görsün.
  const latest = useRef({ odd, status, players, roomId: room.id });
  useEffect(() => {
    latest.current = { odd, status, players, roomId: room.id };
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
  const openingKey = useRef("");
  const loadingKey = useRef("");
  const litKey = useRef("");
  const startedGame = useRef(false);
  const finishedGame = useRef(0);

  /**
   * Yeni tur. Farklı şeklin yeri host'ta `secureRandom` ile seçilir ve tur odaya
   * yazılmadan ÖNCE gizli belgeye kaydedilir; oda belgesine açılışa kadar girmez.
   * Kayıt sürerken oyun bittiyse ya da ekran kapandıysa tur açılmaz.
   */
  const openRound = useCallback(
    async (base: OddState, round: number, from: RoomStatus) => {
      const key = oddRoundKey({ game_id: base.game_id, round });
      if (openingKey.current === key) return;
      openingKey.current = key;
      const value = pickOdd(round, secureRandom);
      let saved = false;
      for (let attempt = 0; attempt < SECRET_TRIES && !saved; attempt++) {
        try {
          await saveOddSecret(latest.current.roomId, base.game_id, round, value);
          saved = true;
        } catch (err) {
          console.error("[HostOdd] Turun gizlisi kaydedilemedi:", err);
          await wait(SECRET_RETRY_MS);
        }
        if (!alive.current) return;
      }
      const now = latest.current;
      if (!saved || now.status !== from || finishedGame.current === base.game_id) {
        openingKey.current = "";
        return;
      }
      setHeld({ key, value });
      const next = openOddRound(base, round, Date.now());
      await updateRoomStatus("odd_play", { odd: next, current_round: round + 1, total_rounds: next.rounds });
    },
    [updateRoomStatus],
  );

  /** Bitiş: oyun skoru ve gece ligi (F1 sıra puanı) yazılır. Aynı oyun iki kez bitmez. */
  const finish = useCallback(
    (state: OddState) => {
      if (finishedGame.current === state.game_id) return;
      finishedGame.current = state.game_id;
      const { players: everyone, roomId } = latest.current;
      const scored = everyone.map((p) => ({ ...p, total_score: state.scores[p.id] ?? 0 }));
      // Yazımlar sırayla kuyruğa girer: skorlar bitiş durumundan önce ulaşır.
      for (const p of scored) void updatePlayerScore(p.id, p.total_score);
      finishNightRound(roomId, nightPointsForPlayers("individual", scored));
      SoundManager.getInstance().playSFX(sounds.FANFARE, 0.8);
      void updateRoomStatus("odd_finished", { odd: state });
    },
    [updatePlayerScore, updateRoomStatus],
  );

  useEffect(() => {
    for (const line of ODD_LINES) SoundManager.getInstance().preload(oddVoiceUrl(line, locale));
  }, [locale]);

  // Dashboard'dan "lobby" ile açılan odalar için.
  useEffect(() => {
    if (status === "lobby") updateRoomStatus("odd_intro", { odd: null });
  }, [status, updateRoomStatus]);

  // Açılış bitti ve yeterli oyuncu var: ilk tur.
  const enoughPlayers = players.length >= 2;
  useEffect(() => {
    if (status !== "odd_intro" || odd || !introDone || !enoughPlayers || startedGame.current) return;
    // Gizli önce kaydedilir (eşzamansız); tur ondan sonra odaya yazılır.
    const timer = setTimeout(() => {
      if (startedGame.current) return;
      startedGame.current = true;
      void openRound(newOddState(Date.now()), 0, "odd_intro");
    }, 0);
    return () => clearTimeout(timer);
  }, [status, odd, introDone, enoughPlayers, openRound]);

  const roundKey = odd ? oddRoundKey(odd) : "";
  const gameId = odd?.game_id ?? 0;
  const round = odd?.round ?? 0;
  const layout = oddLayout(round);
  const cellCount = layout.rows * layout.cols;
  const endsAt = odd?.ends_at ?? 0;
  const roundSecret = held && held.key === roundKey ? held.value : null;

  // TV tur ortasında yenilendi: gizli kayıttan geri okunur. Okunamazsa aynı tur
  // yeni bir gizliyle yeniden açılır (oyun kilitlenmez).
  const needSecret = status === "odd_play" && roundKey !== "" && !roundSecret;
  useEffect(() => {
    if (!needSecret || openingKey.current === roundKey || loadingKey.current === roundKey) return;
    loadingKey.current = roundKey;
    loadOddSecret(room.id, gameId, round)
      .catch((err) => {
        console.error("[HostOdd] Turun gizlisi okunamadı:", err);
        return null;
      })
      .then((value) => {
        if (!alive.current) return;
        loadingKey.current = "";
        const now = latest.current;
        if (now.status !== "odd_play" || !now.odd || oddRoundKey(now.odd) !== roundKey) return;
        if (value) setHeld({ key: roundKey, value });
        else void openRound(now.odd, now.odd.round, "odd_play");
      });
  }, [needSecret, roundKey, room.id, gameId, round, openRound]);

  // Dokunuşlar: yalnız host okur, geliş (sunucu saati) sırasıyla.
  const { loaded, answers } = useRoundAnswers(room.id, roundKey, status === "odd_play");
  const picks = useMemo(() => oddPicks(answers, cellCount), [answers, cellCount]);

  // Tur: süre dolunca ya da odadaki herkes dokununca kapanır. TV yenilendiyse
  // ilk okuma ve gizli gelmeden kapatılmaz (yoksa verilmiş cevaplar boş sayılırdı).
  useEffect(() => {
    if (status !== "odd_play" || !roundKey || !loaded || !roundSecret) return;
    const answered = new Set(picks.map((p) => p.id));
    const everyone = players.length > 0 && players.every((p) => answered.has(p.id));
    const timer = setTimeout(
      () => {
        const now = latest.current;
        // Beklerken personel oyunu bitirmiş ya da tur zaten kapanmış olabilir.
        if (resolvedKey.current === roundKey || now.status !== "odd_play" || !now.odd || oddRoundKey(now.odd) !== roundKey) return;
        resolvedKey.current = roundKey;
        void updateRoomStatus("odd_reveal", { odd: applyOddRound(now.odd, roundSecret, picks) });
      },
      Math.max(0, oddCloseAt(endsAt, everyone) - Date.now()),
    );
    return () => clearTimeout(timer);
  }, [status, roundKey, loaded, roundSecret, endsAt, players, picks, updateRoomStatus]);

  // Açılış bitince sıradaki tur ya da bitiş.
  useEffect(() => {
    if (status !== "odd_reveal" || !roundKey) return;
    const timer = setTimeout(() => {
      const now = latest.current;
      if (advancedKey.current === roundKey || now.status !== "odd_reveal" || !now.odd || oddRoundKey(now.odd) !== roundKey) return;
      advancedKey.current = roundKey;
      if (now.odd.round + 1 >= now.odd.rounds) finish(now.odd);
      else void openRound(now.odd, now.odd.round + 1, "odd_reveal");
    }, ODD_REVEAL_MS);
    return () => clearTimeout(timer);
  }, [status, roundKey, openRound, finish]);

  // Izgara tek seferde yanar: herkes aynı anda görür.
  const gridLit = status === "odd_play" && roundSecret !== null;
  useEffect(() => {
    if (!gridLit || litKey.current === roundKey) return;
    litKey.current = roundKey;
    SoundManager.getInstance().playSFX(sounds.LIGHTS_ON, 0.7);
  }, [gridLit, roundKey]);

  // Açılış: ötekiler söner; hükmün sesi damgayla birlikte gelir.
  const reveal = status === "odd_reveal" ? (odd?.reveal ?? null) : null;
  const finderCount = reveal?.finders.length ?? 0;
  const anyFinder = finderCount > 0;
  useEffect(() => {
    if (status !== "odd_reveal" || !roundKey) return;
    const audio = SoundManager.getInstance();
    audio.playSFX(sounds.LIGHTS_OFF, 0.6);
    const timer = setTimeout(() => audio.playSFX(anyFinder ? sounds.SUCCESS : sounds.FAILURE, 0.5), ODD_STAMP_AT_MS);
    return () => clearTimeout(timer);
  }, [status, roundKey, anyFinder]);

  // Puanlar tabloya bulanlar listelendikten sonra iner.
  const [landedKey, setLandedKey] = useState("");
  useEffect(() => {
    if (status !== "odd_reveal" || !roundKey) return;
    const timer = setTimeout(() => setLandedKey(roundKey), oddPointsLandAt(finderCount));
    return () => clearTimeout(timer);
  }, [status, roundKey, finderCount]);
  const landed = reveal !== null && landedKey === roundKey;

  const backToLobby = () => updateRoomStatus("night_lobby", { active_game: "none" });

  const handleEndGameEarly = () => {
    if (!odd || status === "odd_finished") {
      backToLobby();
      return;
    }
    resolvedKey.current = roundKey;
    advancedKey.current = roundKey;
    finish(odd);
  };

  const handlePlayAgain = async () => {
    setIntroDone(false);
    setHeld(null);
    startedGame.current = false;
    openingKey.current = "";
    try {
      await Promise.all([resetPlayersForNewGame(players.map((p) => p.id)), clearRoomAnswers(room.id)]);
    } catch (err) {
      console.error("[HostOdd] Yeni oyun sıfırlaması başarısız:", err);
    }
    await updateRoomStatus("odd_intro", { odd: null, current_round: 0, ...NIGHT_ROUND_OPEN });
  };

  const inPlay = odd !== null && (status === "odd_play" || status === "odd_reveal");
  const finished = status === "odd_finished";
  const multiplier = odd ? oddMultiplier(odd.round, odd.rounds) : 1;
  const finalRound = multiplier > 1;
  const tone = NEON_TONES[round % NEON_TONES.length];

  const names = useMemo(() => new Map(players.map((p) => [p.id, p.nickname])), [players]);
  const nameOf = useCallback((id: string) => names.get(id) ?? "?", [names]);
  const playerIds = useMemo(() => players.map((p) => p.id), [players]);
  const standings = useMemo(
    () => rankByScore(!odd ? {} : reveal && !landed ? oddScoresBefore(odd) : odd.scores, playerIds),
    [odd, reveal, landed, playerIds],
  );
  const gains = landed && reveal ? reveal.gains : NO_GAINS;
  const gained = useMemo(() => new Set(Object.keys(gains)), [gains]);
  const answered = useMemo(() => new Set(reveal ? Object.keys(reveal.picks) : picks.map((p) => p.id)), [reveal, picks]);
  const answeredCount = playerIds.filter((id) => answered.has(id)).length;

  // Açılışta şekiller oda belgesindeki sonuçtan çizilir (TV yenilense de aynı).
  const shownSecret = useMemo(
    () => (reveal ? { cell: reveal.cell, base: reveal.base } : status === "odd_play" ? roundSecret : null),
    [reveal, status, roundSecret],
  );

  // Sunucu konuşur: her anın repliği bir kez çalar.
  let line: OddLine | null = null;
  if (odd && status === "odd_play") line = odd.round === 0 ? "acilis" : finalRound ? "son-tur" : null;
  else if (odd && finished) line = "kazanan";
  const speech = useHostSpeech(line, `${roundKey}-${status}`, {
    url: (l) => oddVoiceUrl(l, locale),
    bubbleMs: (l) => BUBBLE_MS[l],
    delayMs: (l) => (l === "kazanan" ? VOICE_WINNER_DELAY_MS : VOICE_DELAY_MS),
  });
  const speaking = inPlay || finished ? speech : null;

  const fade = {
    initial: { opacity: 0 },
    animate: { opacity: 1 },
    exit: { opacity: 0 },
    transition: { duration: DURATION.base },
  };

  let prompt = t("odd.prompt");
  if (reveal && !landed) prompt = t("odd.answer", oddCellLabel(reveal.cell, layout.cols));
  else if (reveal) prompt = anyFinder ? t("odd.foundCount", reveal.finders.length) : t("odd.nobodyFound");

  return (
    <TVScaleFrame>
      <div className="relative h-full w-full overflow-hidden">
        {(inPlay || finished) && <NeonBackdrop dimmed={finished} />}
        <NeonSpeech speechKey={speaking?.key ?? null} text={speaking ? t(`odd.voice.${speaking.line}`) : ""} />

        <div className="relative flex h-full w-full flex-col px-20 py-12">
          <HostHeader room={room} onEndGameEarly={handleEndGameEarly} onReturnToLobby={backToLobby} />

          <div className="relative min-h-0 flex-1">
            <AnimatePresence mode="wait">
              {!inPlay && !finished && !introDone && (
                <motion.div key="intro" className="h-full w-full" {...fade}>
                  <GameIntroCinematic
                    eyebrow={ODD_CARD.titlePrefix}
                    title={ODD_CARD.titleHighlight}
                    subtitle={t("odd.introSubtitle")}
                    roster={players.map((p) => p.nickname)}
                    steps={[
                      { icon: "👀", text: t("odd.introStep1") },
                      { icon: "📱", text: t("odd.introStep2") },
                      { icon: "⚡", text: t("odd.introStep3") },
                    ]}
                    onComplete={() => setIntroDone(true)}
                  />
                </motion.div>
              )}

              {!inPlay && !finished && introDone && (
                <motion.div key="waiting" className="flex h-full w-full flex-col items-center justify-center gap-6 text-center" {...fade}>
                  <h2 className="text-6xl font-extrabold text-ink">{gameTitle("odd")}</h2>
                  {/* Yeterli oyuncu varsa ilk turun gizlisi kaydediliyordur: yazı titremesin. */}
                  {!enoughPlayers && <p className="text-3xl text-ink-2">{t("race.needPlayers")}</p>}
                </motion.div>
              )}

              {inPlay && odd && (
                <motion.div
                  key="play"
                  className="h-full w-full"
                  data-testid="odd-stage"
                  data-round={odd.round}
                  data-rows={layout.rows}
                  data-cols={layout.cols}
                  data-kind={layout.kind}
                  data-phase={status === "odd_reveal" ? "reveal" : "play"}
                  data-answered={answeredCount}
                  {...fade}
                >
                  <NeonRoundBar
                    round={odd.round}
                    rounds={odd.rounds}
                    double={finalRound}
                    counter={t("neon.answered", answeredCount, playerIds.length)}
                    prompt={prompt}
                    promptKey={`${roundKey}-${status}-${landed}`}
                    timer={status === "odd_play" ? { key: roundKey, endsAt, totalMs: ODD_ROUND_MS } : null}
                    testId="odd"
                  />
                  <NeonStandings standings={standings} nameOf={nameOf} gained={gained} answered={answered} gains={gains} testId="odd" />

                  <div className="absolute bottom-0 left-0 top-[184px] w-[1300px]">
                    <div className="absolute bottom-0 left-0 top-0 flex items-center justify-center" style={{ width: ODD_GRID.maxWidth }}>
                      <OddGrid
                        key={roundKey}
                        layout={layout}
                        secret={shownSecret}
                        tone={tone}
                        revealed={reveal !== null}
                        verdict={reveal ? { text: t(anyFinder ? "odd.stampFound" : "odd.stampNobody"), tone: anyFinder ? "accent" : "muted" } : null}
                      />
                    </div>
                    <div className="absolute bottom-0 right-0 top-0" style={{ width: ODD_PANEL_WIDTH }}>
                      <OddSidePanel reveal={reveal} endsAt={status === "odd_play" ? endsAt : null} cols={layout.cols} multiplier={multiplier} tone={tone} nameOf={nameOf} />
                    </div>
                  </div>
                </motion.div>
              )}

              {finished && (
                <motion.div key="finished" className="h-full w-full" data-testid="odd-finished" {...fade}>
                  <NeonFinale
                    standings={standings}
                    nameOf={nameOf}
                    title={t("odd.finaleTitle")}
                    emptyTitle={t("neon.nobodyScored")}
                    trophy={<OddLitGlyph kind="ring" color={NEON.amber} angle={-90} size={190} power={0.6} />}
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
