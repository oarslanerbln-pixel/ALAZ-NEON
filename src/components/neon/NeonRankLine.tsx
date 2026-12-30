import { motion } from "framer-motion";

import { useLocale } from "../../hooks/useLocale";
import { SPRING } from "../../lib/motion";

interface Props {
  /** Oyuncunun şu anki sırası (1 tabanlı). */
  rank: number;
  /** Bu turda yükseldiği basamak sayısı; yükselmediyse 0. */
  climb?: number;
  /** Puanı olan var mı: herkes sıfırdaysa "lider" denmez. */
  anyPoints: boolean;
}

/** Telefonda tur sonucu: "Şu an 2. sıradasın" ve varsa yükseliş. */
export function NeonRankLine({ rank, climb = 0, anyPoints }: Props) {
  const { t } = useLocale();
  if (!anyPoints) return null;
  return (
    <motion.div
      className="flex flex-col items-center gap-1"
      data-testid="neon-rank-line"
      data-rank={rank}
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ ...SPRING.snappy, delay: 0.5 }}
    >
      <p className="text-base font-bold text-ink">{rank === 1 ? t("neon.rankLead") : t("neon.rankNow", rank)}</p>
      {climb > 0 && <p className="text-sm font-bold text-accent">▲ {t("neon.climb", climb)}</p>}
    </motion.div>
  );
}
