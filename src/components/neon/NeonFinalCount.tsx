import { useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";

import { useFinalSeconds } from "../../hooks/useFinalSeconds";
import { SoundManager, sounds } from "../../lib/audio";
import { SPRING } from "../../lib/motion";

interface Props {
  /** Turun bitiş anı; süresiz anlarda null (hiçbir şey çizilmez). */
  endsAt: number | null;
  /** Her saniyede kısa bir tık (yalnızca TV). */
  sound?: boolean;
  /** Konum: varsayılan sahnenin tamamı, rakam ortada. */
  className?: string;
}

/**
 * TV'de son üç saniye: dev, yarı saydam "3 · 2 · 1".
 * Oyunun önüne geçmez (yarı saydam, dokunulmaz); süre bitince kendiliğinden kaybolur.
 */
export function NeonFinalCount({ endsAt, sound = true, className = "absolute inset-0" }: Props) {
  const left = useFinalSeconds(endsAt);

  useEffect(() => {
    if (left !== null && sound) SoundManager.getInstance().playSFX(sounds.TICK_URGENT, 0.45);
  }, [left, sound]);

  return (
    <div aria-hidden className={`pointer-events-none flex items-center justify-center ${className}`}>
      <AnimatePresence>
        {left !== null && (
          <motion.span
            key={left}
            data-testid="neon-final-count"
            className="absolute text-[380px] font-extrabold leading-none tabular-nums text-ink"
            initial={{ opacity: 0, scale: 1.3 }}
            animate={{ opacity: 0.32, scale: 1 }}
            exit={{ opacity: 0, scale: 0.92 }}
            transition={SPRING.snappy}
          >
            {left}
          </motion.span>
        )}
      </AnimatePresence>
    </div>
  );
}
