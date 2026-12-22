import { AnimatePresence, motion } from "framer-motion";

import { useLocale } from "../../hooks/useLocale";
import { DURATION, EASE, STAGGER } from "../../lib/motion";
import { ODD_SPEED_BONUS, oddCellLabel, oddGainAt, oddWrongCount, type OddReveal } from "../../lib/odd";
import { NEON, type NeonTone } from "../neon/neonArt";

/** Açılışta adıyla görünen bulan sayısı; fazlası "+N" olur. */
const VISIBLE_FINDERS = 6;

interface Props {
  /** Açılış sonucu; tur sürerken null. */
  reveal: OddReveal | null;
  cols: number;
  /** Son turda 2. */
  multiplier: number;
  tone: NeonTone;
  nameOf: (id: string) => string;
}

/**
 * Izgaranın yanındaki pano. Tur sürerken kaçıncı bulanın ne alacağını söyler;
 * açılışta aynı sıralar adlarla dolar: farklı olanın koordinatı, bulanlar ve
 * yanlış hücreye dokunanların sayısı.
 */
export function OddSidePanel({ reveal, cols, multiplier, tone, nameOf }: Props) {
  const { t } = useLocale();
  const enter = { initial: { opacity: 0, y: 16 }, animate: { opacity: 1, y: 0 }, exit: { opacity: 0 }, transition: { duration: DURATION.base, ease: EASE.out } };

  return (
    <AnimatePresence mode="wait">
      {reveal ? (
        <motion.div key="reveal" className="surface rounded-3xl px-6 py-6" data-testid="odd-result-panel" {...enter}>
          <p className="text-2xl font-semibold text-ink-2">{t("odd.answerLabel")}</p>
          <p className="mt-1 text-8xl font-extrabold leading-none tabular-nums" style={{ color: NEON[tone] }} data-testid="odd-answer">
            {oddCellLabel(reveal.cell, cols)}
          </p>

          {reveal.finders.length === 0 ? (
            <p className="mt-6 text-4xl font-extrabold leading-tight text-ink" data-testid="odd-nobody">
              {t("odd.nobodyFound")}
            </p>
          ) : (
            <ol className="mt-5 flex flex-col gap-1.5">
              {reveal.finders.slice(0, VISIBLE_FINDERS).map((id, place) => (
                <motion.li
                  key={id}
                  className={`flex items-center gap-2 rounded-2xl px-3 py-2 ${place === 0 ? "surface-2" : ""}`}
                  initial={{ opacity: 0, x: 24 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: DURATION.base, ease: EASE.out, delay: 0.25 + place * STAGGER.loose }}
                  data-testid={`odd-finder-${id}`}
                  data-place={place + 1}
                  data-gain={reveal.gains[id] ?? 0}
                >
                  <span className="w-8 shrink-0 text-3xl font-extrabold tabular-nums text-ink-2">{place + 1}.</span>
                  <span className="min-w-0 flex-1 truncate text-3xl font-semibold text-ink">{nameOf(id)}</span>
                  <span className="shrink-0 text-2xl font-extrabold tabular-nums text-accent">{t("neon.gain", reveal.gains[id] ?? 0)}</span>
                </motion.li>
              ))}
            </ol>
          )}
          {reveal.finders.length > VISIBLE_FINDERS && (
            <p className="mt-2 px-4 text-2xl font-semibold text-ink-2">{t("neon.more", reveal.finders.length - VISIBLE_FINDERS)}</p>
          )}
          {oddWrongCount(reveal) > 0 && (
            <p className="mt-4 px-1 text-2xl font-semibold text-ink-2" data-testid="odd-wrong-count" data-count={oddWrongCount(reveal)}>
              {t("odd.wrongCount", oddWrongCount(reveal))}
            </p>
          )}
        </motion.div>
      ) : (
        <motion.div key="play" className="surface rounded-3xl px-7 py-6" data-testid="odd-legend" {...enter}>
          <h3 className="text-3xl font-extrabold text-ink">{t("odd.speedTitle")}</h3>
          <ol className="mt-4 flex flex-col gap-1.5">
            {ODD_SPEED_BONUS.map((_, place) => (
              <li key={place} className={`flex items-center justify-between rounded-2xl px-4 py-2.5 text-3xl ${place === 0 ? "surface-2" : ""}`}>
                <span className="font-extrabold tabular-nums text-ink-2">
                  {place + 1}.{place === ODD_SPEED_BONUS.length - 1 ? "+" : ""}
                </span>
                <span className={`font-extrabold tabular-nums ${place === 0 ? "text-accent" : "text-ink"}`}>{t("neon.gain", oddGainAt(place, multiplier))}</span>
              </li>
            ))}
          </ol>
          <p className="mt-4 px-1 text-2xl font-semibold text-ink-2">{t("odd.wrongZero")}</p>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
