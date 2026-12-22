import { useEffect, useRef } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Target } from "lucide-react";

import { useLocale } from "../../hooks/useLocale";
import {
  COUNT_COUNTUP_MS,
  COUNT_REVEAL_LEAD_MS,
  COUNT_STAGGER_MS,
  litCount,
  type CountChip,
  type CountPhase,
  type CountReveal,
} from "../../lib/count";
import { DURATION, EASE, SPRING } from "../../lib/motion";
import { NEON, neonSurface } from "../neon/neonArt";
import { REPLAY_HEIGHT, REPLAY_PAD, REPLAY_SCALE, REPLAY_WIDTH, STAGE_HEIGHT, STAGE_TOP, STAGE_WIDTH } from "./stageLayout";
import { LightCanvas } from "./LightCanvas";
import type { CountRevealClock } from "./useCountClock";

/** Gösterimde halelerin sahne dışına taşabildiği pay (tur şeridi ve tablo üstte kalır). */
const SHOW_BLEED = 100;
const STAGE_BOX = { top: STAGE_TOP, width: STAGE_WIDTH, height: STAGE_HEIGHT };

interface PlayProps {
  phase: CountPhase;
  /** Turun ışıkları; TV yenilendiyse okunana kadar null. */
  lights: { count: number; seed: number } | null;
  showStartsAt: number;
}

/** Tur sahnesi: hazırlık, ışıklar, sonra karanlıkta sakin bir soru işareti. */
export function CountPlayStage({ phase, lights, showStartsAt }: PlayProps) {
  const { t } = useLocale();
  return (
    <div className="absolute left-0" style={STAGE_BOX}>
      {lights && phase !== "ready" && (
        <LightCanvas
          testId="count-lights"
          seed={lights.seed}
          count={lights.count}
          width={STAGE_WIDTH}
          height={STAGE_HEIGHT}
          bleed={SHOW_BLEED}
          startAt={showStartsAt}
          durationMs={COUNT_STAGGER_MS}
          lit={phase === "show"}
        />
      )}
      <div className="absolute inset-0 flex items-center justify-center">
        <AnimatePresence mode="wait">
          {phase === "ready" && (
            <motion.p
              key="ready"
              className="text-8xl font-extrabold text-ink"
              initial={{ opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: DURATION.slow, ease: EASE.out }}
            >
              {t("count.ready")}
            </motion.p>
          )}
          {phase === "guess" && (
            <motion.div
              key="guess"
              aria-hidden
              className="flex h-[340px] w-[340px] items-center justify-center rounded-full border-4 text-[220px] font-extrabold leading-none"
              style={neonSurface(NEON.amber, false)}
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: DURATION.slow, ease: EASE.out, delay: 0.3 }}
            >
              ?
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

/** Sayım: yanan ışık kadar sayar, sonra durur. Metni kare başına React değil bu döngü yazar. */
function CountNumber({ count, startAt, landed }: { count: number; startAt: number; landed: boolean }) {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let frame = 0;
    let shown = -1;
    const step = () => {
      const value = startAt > 0 ? litCount(count, Date.now() - startAt, COUNT_COUNTUP_MS) : 0;
      if (value !== shown) {
        shown = value;
        el.textContent = String(value);
      }
      if (startAt > 0 && value < count) frame = requestAnimationFrame(step);
    };
    step();
    return () => cancelAnimationFrame(frame);
  }, [count, startAt]);
  return (
    <motion.span
      ref={ref}
      data-testid="count-number"
      data-landed={landed}
      className={`block text-[240px] font-extrabold leading-none tabular-nums ${landed ? "text-accent" : "text-ink"}`}
      animate={{ scale: landed ? [1, 1.14, 1] : 1 }}
      transition={{ duration: 0.45, ease: EASE.out }}
    />
  );
}

interface RevealProps {
  reveal: CountReveal;
  clock: CountRevealClock;
  chips: readonly CountChip[];
  more: number;
  nameOf: (id: string) => string;
}

/** Açılış: ışıklar küçük sahnede sırayla yeniden yanar, sayı onlarla sayar; sonra tahminler dizilir. */
export function CountRevealStage({ reveal, clock, chips, more, nameOf }: RevealProps) {
  const { t } = useLocale();
  const countStartsAt = clock.startAt > 0 ? clock.startAt + COUNT_REVEAL_LEAD_MS : 0;
  // Az tahmin tek sıraya büyük dizilir; kalabalıkta dörderli iki sıra.
  const cells = chips.length + (more > 0 ? 1 : 0);
  const wide = cells <= 3;
  const cell = `${cells <= 4 ? "h-[136px]" : "h-[95px]"} ${wide ? "w-[420px]" : "w-[313px]"}`;

  return (
    <motion.div className="absolute left-0" style={STAGE_BOX} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: DURATION.slow }}>
      <div className="absolute left-0 top-0 overflow-hidden rounded-3xl border border-line bg-black/40" style={{ width: REPLAY_WIDTH, height: REPLAY_HEIGHT }}>
        <div className="absolute" style={{ left: REPLAY_PAD, top: REPLAY_PAD }}>
          {countStartsAt > 0 && (
            <LightCanvas
              testId="count-replay"
              seed={reveal.seed}
              count={reveal.count}
              width={STAGE_WIDTH * REPLAY_SCALE}
              height={Math.round(STAGE_HEIGHT * REPLAY_SCALE)}
              bleed={REPLAY_PAD}
              startAt={countStartsAt}
              durationMs={COUNT_COUNTUP_MS}
              lit
            />
          )}
        </div>
      </div>

      <div
        className="absolute right-0 top-0 flex flex-col items-center justify-center gap-2"
        style={{ width: STAGE_WIDTH - REPLAY_WIDTH - 24, height: REPLAY_HEIGHT }}
      >
        <CountNumber count={reveal.count} startAt={countStartsAt} landed={clock.landed} />
        <p className="text-5xl font-bold text-ink-2">{t("count.lights")}</p>
      </div>

      <div className="absolute inset-x-0 bottom-0 flex items-center justify-center" style={{ height: STAGE_HEIGHT - REPLAY_HEIGHT - 20 }}>
        {clock.landed &&
          (chips.length === 0 ? (
            <motion.p
              className="text-4xl font-semibold text-ink-2"
              data-testid="count-no-guesses"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: DURATION.slow }}
            >
              {t("count.noGuesses")}
            </motion.p>
          ) : (
            <ol className="flex h-full w-full flex-wrap content-center justify-center gap-4" data-testid="count-chips">
              {chips.map((chip, index) => (
                <motion.li
                  key={chip.id}
                  data-testid={`count-chip-${chip.id}`}
                  data-guess={chip.guess}
                  data-gain={chip.gain}
                  data-closest={chip.closest}
                  data-exact={chip.exact}
                  className={`flex items-center gap-4 rounded-2xl border-2 px-4 ${cell} ${chip.closest ? "border-accent bg-surface-2" : "border-line bg-surface"}`}
                  initial={{ opacity: 0, y: 28 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ ...SPRING.snappy, delay: 0.15 + index * 0.12 }}
                >
                  <span
                    className={`flex shrink-0 items-center justify-center rounded-xl font-extrabold tabular-nums ${
                      wide ? "h-[100px] w-[104px] text-6xl" : cells <= 4 ? "h-[100px] w-[88px] text-5xl" : "h-[68px] w-[88px] text-5xl"
                    } ${chip.exact ? "bg-accent text-bg" : "bg-bg text-ink"}`}
                  >
                    {chip.guess}
                  </span>
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className={`truncate font-bold leading-tight text-ink ${wide ? "text-4xl" : "text-3xl"}`}>{nameOf(chip.id)}</span>
                    <span
                      className={`flex items-center gap-2 whitespace-nowrap font-semibold tabular-nums leading-tight ${wide ? "text-3xl" : "text-2xl"} ${
                        chip.gain > 0 ? "text-accent" : "text-ink-3"
                      }`}
                    >
                      {/* Dar kartta simgeye yer yok: tam isabeti dolu sayı kutusu gösterir. */}
                      {chip.exact && wide && <Target className="h-8 w-8 shrink-0" strokeWidth={3} aria-label={t("count.exactTitle")} />}
                      <span className="truncate">{t("neon.gain", chip.gain)}</span>
                    </span>
                  </span>
                </motion.li>
              ))}
              {more > 0 && (
                <motion.li
                  className={`flex items-center justify-center rounded-2xl border-2 border-line text-4xl font-bold text-ink-2 ${cell}`}
                  data-testid="count-chips-more"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ duration: DURATION.slow, delay: 0.15 + chips.length * 0.12 }}
                >
                  {t("neon.more", more)}
                </motion.li>
              )}
            </ol>
          ))}
      </div>
    </motion.div>
  );
}
