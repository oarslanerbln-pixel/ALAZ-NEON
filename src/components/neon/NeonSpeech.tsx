import { AnimatePresence, motion } from "framer-motion";

import { DURATION, EASE } from "../../lib/motion";

/** Sunucunun konuşma balonu (TV'nin üst ortası). `speechKey` yokken görünmez. */
export function NeonSpeech({ speechKey, text }: { speechKey: string | null; text: string }) {
  return (
    <div className="pointer-events-none absolute inset-x-0 top-7 z-30 flex justify-center">
      <AnimatePresence>
        {speechKey && (
          <motion.p
            key={speechKey}
            data-testid="neon-speech"
            className="relative max-w-[900px] rounded-3xl bg-ink px-8 py-4 text-center text-3xl font-bold text-bg"
            initial={{ opacity: 0, y: -16, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            transition={{ duration: DURATION.fast, ease: EASE.out }}
          >
            {text}
            <span aria-hidden className="absolute -bottom-2.5 left-1/2 h-6 w-6 -translate-x-1/2 rotate-45 bg-ink" />
          </motion.p>
        )}
      </AnimatePresence>
    </div>
  );
}
