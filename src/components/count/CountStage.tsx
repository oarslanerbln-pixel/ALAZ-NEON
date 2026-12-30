import { useEffect, useRef } from "react";
import { AnimatePresence, motion } from "framer-motion";

import { useFinalSeconds } from "../../hooks/useFinalSeconds";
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
import { DURATION, EASE, SPRING, TWEEN } from "../../lib/motion";
import { NEON, neonSurface } from "../neon/neonArt";
import { NeonFinalCount } from "../neon/NeonFinalCount";
import { NeonStamp } from "../neon/NeonStamp";
import { COUNTING_OFFSET, GUESS_ROW_HEIGHT, REPLAY_HEIGHT, REPLAY_PAD, REPLAY_SCALE, REPLAY_WIDTH, STAGE_HEIGHT, STAGE_TOP, STAGE_WIDTH } from "./stageLayout";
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
  guessEndsAt: number;
}

/**
 * Işıklar söndükten sonra: kararmış sahne, ortada tabela gibi soru. Son üç
 * saniyede tabeladaki "?" yerini geri sayıma bırakır. Işıkların izi (boş ampul
 * gibi) bilerek yok: söndükten sonra kimse sayamasın.
 */
function DarkStage({ guessEndsAt }: { guessEndsAt: number }) {
  const { t } = useLocale();
  const ending = useFinalSeconds(guessEndsAt) !== null;
  return (
    <motion.div
      data-testid="count-dark"
      className="absolute inset-0 flex flex-col items-center justify-center gap-10 rounded-3xl border border-line bg-black/40"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: DURATION.slow, delay: 0.3 }}
    >
      <motion.div
        aria-hidden
        className="relative flex h-[420px] w-[420px] items-center justify-center rounded-full border-4 text-[300px] font-extrabold leading-none"
        style={neonSurface(NEON.amber, false)}
        initial={{ scale: 0.9 }}
        animate={{ scale: 1 }}
        transition={{ duration: DURATION.slow, ease: EASE.out, delay: 0.3 }}
      >
        <motion.span initial={false} animate={{ opacity: ending ? 0 : 1 }} transition={{ duration: DURATION.fast }}>
          ?
        </motion.span>
        <NeonFinalCount endsAt={guessEndsAt} />
      </motion.div>
      <p className="whitespace-nowrap text-7xl font-extrabold leading-tight text-ink">{t("count.guessTitle")}</p>
    </motion.div>
  );
}

/** Tur sahnesi: hazırlık, ışıklar, sonra karanlıkta soru. Işıklar yanarken sahnede başka hiçbir şey yok. */
export function CountPlayStage({ phase, lights, showStartsAt, guessEndsAt }: PlayProps) {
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
          {phase === "guess" && <DarkStage key="guess" guessEndsAt={guessEndsAt} />}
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
      className={`block text-[260px] font-extrabold leading-none tabular-nums ${landed ? "text-accent" : "text-ink"}`}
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

/** Sayı oturduktan sonraki sıra (saniye): mühür, sonra tahminler en uzaktan en yakına. */
const STAMP_DELAY = 0.45;
const GUESSES_FROM = 0.75;
const GUESSES_SPAN = 0.75;

/**
 * Açılış: ışıklar sırayla yeniden yanar, sayı onlarla sayar ve yerine oturur;
 * mühür iner, tahminler en uzaktan en yakına düşer (en yakın hep solda durur).
 */
export function CountRevealStage({ reveal, clock, chips, more, nameOf }: RevealProps) {
  const { t } = useLocale();
  const countStartsAt = clock.startAt > 0 ? clock.startAt + COUNT_REVEAL_LEAD_MS : 0;
  // Az tahmin tek sıraya büyük dizilir; kalabalıkta dörderli iki sıra.
  const cells = chips.length + (more > 0 ? 1 : 0);
  const wide = cells <= 3;
  const oneRow = cells <= 4;
  const cell = `${oneRow ? "h-[152px]" : "h-[80px]"} ${wide ? "w-[420px]" : "w-[313px]"}`;
  const enter = (index: number) => ({
    initial: { opacity: 0, y: 28 },
    animate: { opacity: 1, y: 0 },
    transition: { ...SPRING.snappy, delay: GUESSES_FROM + (cells > 1 ? ((cells - 1 - index) * GUESSES_SPAN) / (cells - 1) : 0) },
  });

  const best = chips[0];
  const stamp = !best ? t("count.stampNone") : best.exact ? t("count.stampExact") : t("count.stampClosest", best.error);

  return (
    <motion.div className="absolute left-0" style={STAGE_BOX} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: DURATION.slow }}>
      <motion.div
        className="absolute inset-x-0 top-0"
        style={{ height: REPLAY_HEIGHT }}
        initial={{ y: COUNTING_OFFSET }}
        animate={{ y: clock.landed && best ? 0 : COUNTING_OFFSET }}
        transition={{ ...TWEEN.screen, delay: STAMP_DELAY }}
      >
        <div className="absolute left-0 top-0 overflow-hidden rounded-3xl border border-line bg-black/40" style={{ width: REPLAY_WIDTH, height: REPLAY_HEIGHT }}>
          <div className="absolute" style={{ left: REPLAY_PAD, top: REPLAY_PAD }}>
            {countStartsAt > 0 && (
              <LightCanvas
                testId="count-replay"
                seed={reveal.seed}
                count={reveal.count}
                width={Math.round(STAGE_WIDTH * REPLAY_SCALE)}
                height={Math.round(STAGE_HEIGHT * REPLAY_SCALE)}
                bleed={REPLAY_PAD}
                startAt={countStartsAt}
                durationMs={COUNT_COUNTUP_MS}
                lit
              />
            )}
          </div>
        </div>

        <div className="absolute right-0 top-0 flex flex-col items-center justify-center" style={{ width: STAGE_WIDTH - REPLAY_WIDTH - 16, height: REPLAY_HEIGHT }}>
          <CountNumber count={reveal.count} startAt={countStartsAt} landed={clock.landed} />
          <p className="text-5xl font-bold text-ink-2">{t("count.lights")}</p>
          {/* Yer baştan ayrılır: mühür inince sayı oynamaz. */}
          <div className="mt-8 flex h-20 items-center justify-center whitespace-nowrap" data-testid={best ? undefined : "count-no-guesses"}>
            <NeonStamp
              text={clock.landed ? stamp : null}
              stampKey={`${reveal.seed}-stamp`}
              tone={best?.exact ? "accent" : "muted"}
              delay={STAMP_DELAY}
              className="!px-5 !text-4xl"
            />
          </div>
        </div>
      </motion.div>

      {clock.landed && best && (
        <ol
          className="absolute inset-x-0 bottom-0 flex flex-wrap content-center justify-center gap-4"
          style={{ height: GUESS_ROW_HEIGHT }}
          data-testid="count-chips"
        >
          {chips.map((chip, index) => (
            <motion.li
              key={chip.id}
              data-testid={`count-chip-${chip.id}`}
              data-guess={chip.guess}
              data-gain={chip.gain}
              data-closest={chip.closest}
              data-exact={chip.exact}
              className={`flex items-center gap-4 rounded-2xl border-2 ${oneRow ? "px-4" : "px-2"} ${cell} ${chip.closest ? "border-accent bg-surface-2" : "border-line bg-surface"}`}
              {...enter(index)}
            >
              <span
                className={`flex shrink-0 items-center justify-center rounded-xl font-extrabold tabular-nums ${
                  oneRow ? "h-[116px]" : "h-[60px]"
                } ${wide ? "w-[128px] text-7xl" : oneRow ? "w-[108px] text-6xl" : "w-[76px] text-5xl"} ${chip.exact ? "bg-accent text-bg" : "bg-bg text-ink"}`}
              >
                {chip.guess}
              </span>
              <span className="flex min-w-0 flex-1 flex-col">
                <span className={`truncate font-bold leading-tight text-ink ${wide ? "text-4xl" : oneRow ? "text-3xl" : "text-[28px]"}`}>{nameOf(chip.id)}</span>
                {/* Kazanç tabloda iner; kart yalnız ne kadar yaklaştığını söyler. */}
                <span className={`truncate font-semibold leading-tight ${wide ? "text-3xl" : "text-2xl"} ${chip.closest ? "text-accent" : "text-ink-2"}`}>
                  {chip.exact ? t("count.exactTitle") : t("count.offBy", chip.error)}
                </span>
              </span>
            </motion.li>
          ))}
          {more > 0 && (
            <motion.li
              className={`flex items-center justify-center rounded-2xl border-2 border-line text-4xl font-bold text-ink-2 ${cell}`}
              data-testid="count-chips-more"
              {...enter(chips.length)}
            >
              {t("neon.more", more)}
            </motion.li>
          )}
        </ol>
      )}
    </motion.div>
  );
}
