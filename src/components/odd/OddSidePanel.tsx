import { AnimatePresence, motion } from "framer-motion";

import { useFinalSeconds } from "../../hooks/useFinalSeconds";
import { useLocale } from "../../hooks/useLocale";
import { DURATION, EASE } from "../../lib/motion";
import {
  ODD_FINDER_STEP_MS,
  ODD_FINDERS_AT_MS,
  ODD_SPEED_BONUS,
  ODD_VISIBLE_FINDERS,
  oddCellLabel,
  oddGainAt,
  oddPointsLandAt,
  oddWrongCount,
  type OddReveal,
} from "../../lib/odd";
import { NeonFinalCount } from "../neon/NeonFinalCount";
import { NEON, type NeonTone } from "../neon/neonArt";

interface Props {
  /** Açılış sonucu; tur sürerken null. */
  reveal: OddReveal | null;
  /** Turun bitiş anı; açılışta null. */
  endsAt: number | null;
  cols: number;
  /** Son turda 2. */
  multiplier: number;
  tone: NeonTone;
  nameOf: (id: string) => string;
}

/**
 * Izgaranın yanındaki, sahneyle aynı boydaki pano. Tur sürerken kaçıncı bulanın
 * ne alacağını söyler; son üç saniyede yerini dev geri sayıma bırakır (şekiller
 * aranırken ızgaranın üstüne bir şey gelmez). Açılışta farklı olanın
 * koordinatı, sırayla bulanlar ve yanlış hücreye dokunanların sayısı gelir.
 */
export function OddSidePanel({ reveal, endsAt, cols, multiplier, tone, nameOf }: Props) {
  const { t } = useLocale();
  const counting = useFinalSeconds(endsAt) !== null;
  const fade = { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 }, transition: { duration: DURATION.fast } };
  const enterAt = (ms: number) => ({
    initial: { opacity: 0, x: 24 },
    animate: { opacity: 1, x: 0 },
    transition: { duration: DURATION.base, ease: EASE.out, delay: ms / 1000 },
  });

  return (
    <div className="surface relative h-full overflow-hidden rounded-3xl">
      <NeonFinalCount endsAt={endsAt} />
      <AnimatePresence mode="wait" initial={false}>
        {reveal ? (
          <motion.div key="reveal" className="absolute inset-0 flex flex-col justify-center px-4 py-5" data-testid="odd-result-panel" {...fade}>
            <p className="px-3 text-3xl font-semibold text-ink-2">{t("odd.answerLabel")}</p>
            <p className="mt-1 px-3 text-9xl font-extrabold leading-none tabular-nums" style={{ color: NEON[tone] }} data-testid="odd-answer">
              {oddCellLabel(reveal.cell, cols)}
            </p>

            {reveal.finders.length === 0 ? (
              <motion.p className="mt-6 px-3 text-4xl font-extrabold leading-tight text-ink" data-testid="odd-nobody" {...enterAt(ODD_FINDERS_AT_MS)}>
                {t("odd.nobodyFound")}
              </motion.p>
            ) : (
              <ol className="mt-4 flex flex-col gap-1">
                {reveal.finders.slice(0, ODD_VISIBLE_FINDERS).map((id, place) => (
                  <motion.li
                    key={id}
                    className={`flex items-center gap-2 rounded-2xl px-3 py-1.5 text-3xl ${place === 0 ? "surface-2" : ""}`}
                    data-testid={`odd-finder-${id}`}
                    data-place={place + 1}
                    data-gain={reveal.gains[id] ?? 0}
                    {...enterAt(ODD_FINDERS_AT_MS + place * ODD_FINDER_STEP_MS)}
                  >
                    <span className="shrink-0 font-extrabold tabular-nums text-ink-2">{place + 1}.</span>
                    <span className="min-w-0 flex-1 truncate font-semibold text-ink">{nameOf(id)}</span>
                    <span className="shrink-0 font-extrabold tabular-nums text-accent">+{reveal.gains[id] ?? 0}</span>
                  </motion.li>
                ))}
              </ol>
            )}
            <motion.div className="px-3 text-2xl font-semibold text-ink-2" {...enterAt(oddPointsLandAt(reveal.finders.length))}>
              {reveal.finders.length > ODD_VISIBLE_FINDERS && <p className="mt-1">{t("neon.more", reveal.finders.length - ODD_VISIBLE_FINDERS)}</p>}
              {oddWrongCount(reveal) > 0 && (
                <p className="mt-3" data-testid="odd-wrong-count" data-count={oddWrongCount(reveal)}>
                  {t("odd.wrongCount", oddWrongCount(reveal))}
                </p>
              )}
            </motion.div>
          </motion.div>
        ) : (
          <motion.div key="play" className="absolute inset-0" data-testid="odd-legend" {...fade}>
            {/* Süre dolunca açılış gelene kadar liste geri yanıp sönmesin: dönüşü gecikmeli. */}
            <motion.div
              className="flex h-full flex-col px-4 py-6"
              initial={false}
              animate={{ opacity: counting ? 0 : 1 }}
              transition={{ duration: DURATION.base, delay: counting ? 0 : 1.5 }}
            >
              <h3 className="px-3 text-4xl font-extrabold leading-tight text-ink">{t("odd.speedTitle")}</h3>
              <ol className="mt-5 flex min-h-0 flex-1 flex-col gap-2">
                {ODD_SPEED_BONUS.map((_, place) => (
                  <li key={place} className={`flex flex-1 items-center justify-between rounded-2xl px-4 ${place === 0 ? "surface-2" : ""}`}>
                    <span className="text-4xl font-extrabold tabular-nums text-ink-2">
                      {place + 1}.{place === ODD_SPEED_BONUS.length - 1 ? "+" : ""}
                    </span>
                    <span className={`text-3xl font-extrabold tabular-nums ${place === 0 ? "text-accent" : "text-ink"}`}>
                      {t("neon.gain", oddGainAt(place, multiplier))}
                    </span>
                  </li>
                ))}
              </ol>
              <p className="mt-5 px-3 text-2xl font-semibold text-ink-2">{t("odd.wrongZero")}</p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
