import { AnimatePresence, motion, type Transition } from "framer-motion";

import { useLocale } from "../../hooks/useLocale";
import { DURATION, EASE, SPRING, STAGGER } from "../../lib/motion";
import { sliceOutcome, type SliceDessertId, type SliceOutcome, type SlicePlate, type SliceRevealStep } from "../../lib/slice";
import { DessertImage } from "./SliceArt";

/** Bir tabağın üstünde gösterilen en fazla isim; fazlası "+N" olur. */
const CHIP_MAX = 6;

/** Tabak sayısına göre dizilim: 5'e kadar tek sıra, sonrası iki sıra. */
function showcaseLayout(count: number): { rows: number[]; width: number; height: number } {
  if (count <= 3) return { rows: [count], width: 380, height: 270 };
  if (count === 4) return { rows: [4], width: 300, height: 225 };
  if (count === 5) return { rows: [5], width: 244, height: 190 };
  const top = Math.ceil(count / 2);
  return { rows: [top, count - top], width: 240, height: 168 };
}

/** Tek başına uzananın tabağı puan tablosuna doğru kayar; çarpışan tabak sarsılıp tezgâhın altına düşer. */
const PLATE_MOTION: Record<SliceOutcome | "idle", { x: number | number[]; y: number | number[]; rotate: number | number[]; scale: number; opacity: number | number[] }> = {
  idle: { x: 0, y: 0, rotate: 0, scale: 1, opacity: 1 },
  none: { x: 0, y: 0, rotate: 0, scale: 1, opacity: 1 },
  solo: { x: 460, y: -200, rotate: 8, scale: 0.35, opacity: 0 },
  clash: { x: [0, -14, 14, -10, 10, 0, 0], y: [0, 0, 0, 0, 0, 0, 260], rotate: [0, -3, 3, -2, 2, 0, 24], scale: 1, opacity: [1, 1, 1, 1, 1, 1, 0] },
};
const PLATE_TRANSITION: Record<SliceOutcome | "idle", Transition> = {
  idle: { duration: DURATION.fast },
  none: { duration: DURATION.fast },
  solo: { duration: 0.6, ease: EASE.in, delay: 0.2 },
  clash: { duration: 0.9, ease: EASE.in, times: [0, 0.08, 0.16, 0.24, 0.32, 0.4, 1] },
};

interface PlateProps {
  plate: SlicePlate;
  index: number;
  width: number;
  height: number;
  /** Az tabakta yer bol: tatlının adı daha büyük yazılır. */
  roomy: boolean;
  step: SliceRevealStep;
  /** Açılışta bu tabağa uzananların adları; seçim sürerken null. */
  names: readonly string[] | null;
}

function ShowcasePlate({ plate, index, width, height, roomy, step, names }: PlateProps) {
  const { t } = useLocale();
  const focused = step.focus === index;
  const dimmed = step.focus !== null && !focused;
  const outcome = names !== null && index < step.resolved ? sliceOutcome(names.length) : null;
  const chips = names !== null && focused ? names.slice(0, CHIP_MAX) : [];
  const hidden = names !== null && focused ? names.length - chips.length : 0;
  const chipTone = outcome === "solo" ? "bg-accent text-bg" : outcome === "clash" ? "bg-surface-2 text-ink-3 line-through" : "bg-ink text-bg";

  return (
    <motion.li
      className="relative list-none"
      style={{ width, zIndex: focused ? 30 : 1 }}
      initial={{ opacity: 0, y: 40, scale: 0.7 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ ...SPRING.bouncy, delay: index * STAGGER.loose }}
    >
      <motion.div
        data-testid={`slice-plate-${index}`}
        data-points={plate.points}
        data-result={outcome ?? undefined}
        className="relative flex flex-col items-center"
        initial={false}
        animate={{ opacity: dimmed ? 0.45 : 1, scale: focused ? 1.1 : 1 }}
        transition={{ duration: DURATION.slow, ease: EASE.out }}
      >
        {/* Uzananlar: tabağın üstüne uçar. */}
        <div className="absolute bottom-full left-1/2 mb-5 flex w-[400px] -translate-x-1/2 flex-wrap-reverse items-end justify-center gap-2">
          <AnimatePresence>
            {chips.map((name, i) => (
              <motion.span
                key={`${i}-${name}`}
                className={`max-w-[190px] truncate rounded-full px-5 py-1.5 text-2xl font-bold shadow-lg transition-colors duration-200 ${chipTone}`}
                initial={{ opacity: 0, y: 60, scale: 0.5 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, transition: { duration: DURATION.fast } }}
                transition={{ ...SPRING.bouncy, delay: i * STAGGER.base }}
              >
                {name}
              </motion.span>
            ))}
            {hidden > 0 && (
              <motion.span
                key="more"
                className="rounded-full bg-surface px-5 py-1.5 text-2xl font-bold text-ink-2 shadow-lg"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0, transition: { duration: DURATION.fast } }}
                transition={{ duration: DURATION.base, delay: CHIP_MAX * STAGGER.base }}
              >
                {t("slice.more", hidden)}
              </motion.span>
            )}
          </AnimatePresence>
        </div>

        <div className="relative w-full" style={{ height }}>
          {/* Tabağın tezgâha değdiği yerdeki gölge. */}
          <span
            aria-hidden="true"
            className="absolute -bottom-3 left-1/2 h-10 w-[88%] -translate-x-1/2 rounded-[50%]"
            style={{ background: "radial-gradient(closest-side, rgb(0 0 0 / 0.45), transparent)" }}
          />
          <motion.div className="absolute inset-0" initial={false} animate={PLATE_MOTION[outcome ?? "idle"]} transition={PLATE_TRANSITION[outcome ?? "idle"]}>
            <DessertImage dessert={plate.dessert} className="h-full w-full" />
            <span className="absolute -right-2 -top-3 rotate-6 rounded-xl border-2 border-accent bg-bg px-4 py-0.5 text-5xl font-extrabold tabular-nums text-accent shadow-lg">
              {plate.points}
            </span>
          </motion.div>

          {outcome === "solo" && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-2">
              <motion.span
                className="max-w-full truncate rounded-full bg-accent px-6 py-1.5 text-3xl font-extrabold text-bg shadow-lg"
                initial={{ opacity: 0, scale: 0.6 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ ...SPRING.bouncy, delay: 0.45 }}
              >
                {names?.[0]}
              </motion.span>
              <motion.span
                className="rounded-full bg-bg px-6 py-1 text-5xl font-extrabold tabular-nums text-accent shadow-lg"
                initial={{ opacity: 0, y: 70, scale: 0.6 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={SPRING.bouncy}
              >
                +{plate.points}
              </motion.span>
            </div>
          )}
          {outcome === "clash" && (
            <div className="absolute inset-0 flex items-center justify-center">
              <motion.p
                className="whitespace-nowrap rounded-2xl border-4 border-bad bg-bg px-5 py-1.5 text-4xl font-extrabold text-bad shadow-lg"
                initial={{ opacity: 0, scale: 1.9, rotate: -8 }}
                animate={{ opacity: 1, scale: 1, rotate: -8 }}
                transition={SPRING.snappy}
              >
                {t("slice.clash")}
              </motion.p>
            </div>
          )}
        </div>

        <p
          className={`mt-3 max-w-full truncate rounded-full bg-bg/85 px-5 py-1 font-semibold ${roomy ? "text-3xl" : "text-2xl"} ${outcome === "none" ? "text-accent" : "text-ink"}`}
        >
          {outcome === "none" ? t("slice.nobody") : t(`slice.dessert.${plate.dessert as SliceDessertId}`)}
        </p>
      </motion.div>
    </motion.li>
  );
}

interface ShowcaseProps {
  plates: readonly SlicePlate[];
  /** Tur değişince tabaklar yeniden dizilir. */
  roundKey: string;
  step: SliceRevealStep;
  /** Açılışta tabak başına uzananların adları; seçim sürerken null. */
  reachers: readonly (readonly string[])[] | null;
}

/** Tezgâhtaki tabaklar: seçimde durur, açılışta ucuzdan pahalıya tek tek sonuçlanır. */
export function SliceShowcase({ plates, roundKey, step, reachers }: ShowcaseProps) {
  const { rows, width, height } = showcaseLayout(plates.length);
  return (
    <div className="absolute left-0 top-[348px] z-10 flex h-[460px] w-[1300px] flex-col items-center justify-center gap-7">
      {rows.map((count, row) => {
        const start = row === 0 ? 0 : rows[0];
        return (
          <ul key={`${roundKey}-${row}`} className="flex items-end justify-center gap-3">
            {plates.slice(start, start + count).map((plate, i) => (
              <ShowcasePlate
                key={start + i}
                plate={plate}
                index={start + i}
                width={width}
                height={height}
                roomy={plates.length <= 4}
                step={step}
                names={reachers ? (reachers[start + i] ?? []) : null}
              />
            ))}
          </ul>
        );
      })}
    </div>
  );
}
