import { useState } from "react";
import { motion } from "framer-motion";

/**
 * Kalan süre: açıldığı andaki kalandan sıfıra iner (ekranın kendi saati).
 * Yeni tur için `key` değiştir.
 */
export function NeonTimerBar({ endsAt, totalMs, className = "h-3" }: { endsAt: number; totalMs: number; className?: string }) {
  const [left] = useState(() => Math.min(totalMs, Math.max(0, endsAt - Date.now())));
  return (
    <div className={`overflow-hidden rounded-full bg-surface-2 ${className}`}>
      <motion.div
        className="h-full w-full origin-left rounded-full bg-accent"
        initial={{ scaleX: totalMs > 0 ? left / totalMs : 0 }}
        animate={{ scaleX: 0 }}
        transition={{ duration: left / 1000, ease: "linear" }}
      />
    </div>
  );
}
