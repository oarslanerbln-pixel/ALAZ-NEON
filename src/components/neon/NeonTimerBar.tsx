import { useState } from "react";
import { motion } from "framer-motion";

import { useFinalSeconds } from "../../hooks/useFinalSeconds";

/**
 * Kalan süre: açıldığı andaki kalandan sıfıra iner (ekranın kendi saati).
 * Son üç saniyede her saniye bir kez nabız atar. Yeni tur için `key` değiştir.
 */
export function NeonTimerBar({ endsAt, totalMs, className = "h-3" }: { endsAt: number; totalMs: number; className?: string }) {
  const final = useFinalSeconds(endsAt);
  return (
    <motion.div
      // Saniye değişince nabız yeniden başlar; çubuk kalan süreden devam eder.
      key={final ?? "calm"}
      className={`overflow-hidden rounded-full bg-surface-2 ${className}`}
      data-urgent={final !== null}
      // `false` olsaydı her yeniden kurulumda nabız atlanırdı.
      initial={{ opacity: 1 }}
      animate={{ opacity: final === null ? 1 : [1, 0.45, 1] }}
      transition={{ duration: 0.5, ease: "easeOut" }}
    >
      <TimerFill endsAt={endsAt} totalMs={totalMs} />
    </motion.div>
  );
}

function TimerFill({ endsAt, totalMs }: { endsAt: number; totalMs: number }) {
  const [left] = useState(() => Math.min(totalMs, Math.max(0, endsAt - Date.now())));
  return (
    <motion.div
      className="h-full w-full origin-left rounded-full bg-accent"
      initial={{ scaleX: totalMs > 0 ? left / totalMs : 0 }}
      animate={{ scaleX: 0 }}
      transition={{ duration: left / 1000, ease: "linear" }}
    />
  );
}
