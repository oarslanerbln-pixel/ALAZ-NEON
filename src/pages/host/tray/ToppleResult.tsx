import { useEffect } from "react";
import { motion } from "framer-motion";

import { SoundManager, sounds } from "../../../lib/audio";
import { DURATION, EASE } from "../../../lib/motion";
import { TOPPLE_CRASH_MS, TOPPLE_RESULT_MS } from "../../../lib/trayTopple";

interface ToppleResultProps {
  /** Sonuç zamanı geldi: puanlar ve yazı görünür. */
  shown: boolean;
  onReveal: () => void;
  title: string;
  lost: string | null;
  keep: string;
}

/** Devrilmenin sesi ve sonuç yazısı; görüntüyü `TrayStage` oynatır. */
export function ToppleResult({ shown, onReveal, title, lost, keep }: ToppleResultProps) {
  useEffect(() => {
    const crash = setTimeout(() => SoundManager.getInstance().playSFX(sounds.BURN, 0.8), TOPPLE_CRASH_MS);
    const result = setTimeout(onReveal, TOPPLE_RESULT_MS);
    return () => {
      clearTimeout(crash);
      clearTimeout(result);
    };
  }, [onReveal]);

  if (!shown) return null;
  return (
    <motion.div
      data-testid="tray-toppled"
      className="absolute inset-x-0 top-6 z-40 flex justify-center px-24"
      initial={{ opacity: 0, y: -24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: DURATION.slow, ease: EASE.out }}
    >
      <div className="surface max-w-[880px] rounded-3xl px-10 py-4 text-center">
        <h2 className="text-5xl font-extrabold text-accent text-balance">{title}</h2>
        {lost && <p className="mt-2 text-3xl font-semibold text-ink">{lost}</p>}
        <p className="mt-1 text-2xl text-ink-2">{keep}</p>
      </div>
    </motion.div>
  );
}
