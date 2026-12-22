import { AnimatePresence, motion } from "framer-motion";

import { useLocale } from "../../hooks/useLocale";
import { DURATION, EASE } from "../../lib/motion";
import { NeonTimerBar } from "./NeonTimerBar";

interface Props {
  /** 0 tabanlı tur. */
  round: number;
  rounds: number;
  /** Son tur: çift puan rozeti. */
  double: boolean;
  /** Sağdaki sayaç ("3 / 5 cevapladı"); yoksa boş. */
  counter?: string;
  /** Ekranın o anki tek cümlesi; değişince `promptKey` de değişmeli. */
  prompt: string;
  promptKey: string;
  /** Süre çubuğu; açılış gibi süresiz anlarda null. */
  timer: { key: string; endsAt: number; totalMs: number } | null;
  /** `data-testid` öneki ("count" → count-round, count-counter, count-double). */
  testId: string;
}

/** TV'nin solundaki tur şeridi: tur, çift puan, sayaç, yönerge ve süre. */
export function NeonRoundBar({ round, rounds, double, counter, prompt, promptKey, timer, testId }: Props) {
  const { t } = useLocale();
  return (
    <div className="surface absolute left-0 top-0 w-[1300px] rounded-3xl px-8 py-5">
      <div className="flex items-center gap-6">
        <p className="shrink-0 text-5xl font-extrabold tabular-nums text-ink" data-testid={`${testId}-round`}>
          {t("neon.round", round + 1, rounds)}
        </p>
        {double && (
          <span className="shrink-0 rounded-full bg-accent px-6 py-1.5 text-3xl font-extrabold text-bg" data-testid={`${testId}-double`}>
            {t("neon.double")}
          </span>
        )}
        {counter && (
          <p className="ml-auto shrink-0 text-4xl font-extrabold tabular-nums text-accent" data-testid={`${testId}-counter`}>
            {counter}
          </p>
        )}
      </div>
      <AnimatePresence mode="wait">
        <motion.p
          key={promptKey}
          className="mt-2 truncate text-3xl font-semibold text-ink-2"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0 }}
          transition={{ duration: DURATION.fast, ease: EASE.out }}
        >
          {prompt}
        </motion.p>
      </AnimatePresence>
      <div className="mt-4 h-3">{timer && <NeonTimerBar key={timer.key} endsAt={timer.endsAt} totalMs={timer.totalMs} />}</div>
    </div>
  );
}
