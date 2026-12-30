import { useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";

import { useFinalSeconds } from "../../hooks/useFinalSeconds";
import { useLocale } from "../../hooks/useLocale";
import { haptics } from "../../lib/haptics";
import { SPRING } from "../../lib/motion";
import { NeonTimerBar } from "./NeonTimerBar";

interface Props {
  round: number;
  rounds: number;
  score: number;
  /** Süre çubuğu; süresiz anlarda null (yer boş kalır, düzen oynamaz). */
  timer: { key: string; endsAt: number; totalMs: number } | null;
  /** Son saniyelerde hafif titreşim: yalnızca oyuncu hâlâ cevap vermediyse aç. */
  tickHaptics?: boolean;
}

/** Telefonun üst şeridi: süre, tur, son saniyeler ve oyuncunun puanı. */
export function NeonPhoneHeader({ round, rounds, score, timer, tickHaptics = false }: Props) {
  const { t } = useLocale();
  const final = useFinalSeconds(timer?.endsAt ?? null);

  useEffect(() => {
    if (final !== null && tickHaptics) haptics.tap();
  }, [final, tickHaptics]);

  return (
    <header className="flex flex-col gap-3">
      <div className="h-1.5">{timer && <NeonTimerBar key={timer.key} endsAt={timer.endsAt} totalMs={timer.totalMs} className="h-1.5" />}</div>
      <div className="relative flex items-center justify-between">
        <p className="text-sm font-bold tabular-nums text-accent">{t("neon.round", round + 1, rounds)}</p>
        <div aria-hidden className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <AnimatePresence>
            {final !== null && (
              <motion.span
                key={final}
                data-testid="neon-phone-final"
                className="absolute text-3xl font-extrabold leading-none tabular-nums text-accent"
                initial={{ opacity: 0, scale: 1.6 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.8 }}
                transition={SPRING.snappy}
              >
                {final}
              </motion.span>
            )}
          </AnimatePresence>
        </div>
        <p className="surface rounded-full px-4 py-1.5 text-sm font-bold tabular-nums text-ink" data-testid="neon-my-score" data-score={score}>
          {t("neon.points", score)}
        </p>
      </div>
    </header>
  );
}
