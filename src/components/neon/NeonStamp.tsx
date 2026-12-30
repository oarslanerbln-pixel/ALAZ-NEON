import { AnimatePresence, motion } from "framer-motion";

import { SPRING } from "../../lib/motion";

interface Props {
  /** Hüküm ("TAM İSABET!", "KİMSE BULAMADI"); null ise damga yok. */
  text: string | null;
  /** Aynı metin yeni turda yeniden vurulsun diye. */
  stampKey: string;
  /** `accent`: sevinç; `muted`: boş geçen tur. */
  tone?: "accent" | "muted";
  /** Vuruş gecikmesi (saniye): önce cevap görünür, sonra hüküm iner. */
  delay?: number;
  className?: string;
}

/** Tur sonucunun tek kelimelik hükmü: mühür gibi tek vuruşla iner. */
export function NeonStamp({ text, stampKey, tone = "accent", delay = 0, className = "" }: Props) {
  return (
    <AnimatePresence>
      {text && (
        <motion.p
          key={stampKey}
          data-testid="neon-stamp"
          className={`inline-block rounded-2xl border-4 px-8 py-2 text-5xl font-extrabold uppercase tracking-tight ${tone === "accent" ? "border-accent text-accent" : "border-ink-2 text-ink-2"} ${className}`}
          initial={{ opacity: 0, scale: 1.6, rotate: -10 }}
          animate={{ opacity: 1, scale: 1, rotate: -4 }}
          exit={{ opacity: 0 }}
          transition={{ ...SPRING.bouncy, delay }}
        >
          {text}
        </motion.p>
      )}
    </AnimatePresence>
  );
}
