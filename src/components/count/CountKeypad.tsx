import { motion } from "framer-motion";
import { Delete } from "lucide-react";

import { useLocale } from "../../hooks/useLocale";
import { SPRING } from "../../lib/motion";
import { NEON, neonSurface } from "../neon/neonArt";

/** Telefondaki sayı kutusu: tahmin, gerçek sayı. `lit` yanan tabela gibi dolar. */
export function CountTile({ label, value, lit = false, tone = "amber" }: { label?: string; value: string; lit?: boolean; tone?: keyof typeof NEON }) {
  return (
    <div className="flex flex-col items-center gap-2">
      {label && <span className="text-sm font-semibold text-ink-2">{label}</span>}
      <span
        className="flex h-28 w-28 items-center justify-center rounded-3xl border-2 text-6xl font-extrabold tabular-nums"
        style={neonSurface(NEON[tone], lit)}
      >
        {value}
      </span>
    </div>
  );
}

const KEYS = ["1", "2", "3", "4", "5", "6", "7", "8", "9"] as const;
const KEY_CLASS =
  "surface flex min-h-12 items-center justify-center rounded-2xl text-3xl font-extrabold tabular-nums text-ink active:bg-surface-2";
/** Dokunuşun anında görülen karşılığı. */
const PRESS = { whileTap: { scale: 0.96 }, transition: SPRING.stiff } as const;

interface Props {
  /** O ana kadar yazılan haneler ("" – "99"). */
  text: string;
  onKey: (key: string) => void;
}

/** İki haneli gösterge ve büyük tuş takımı (0–9, sil). */
export function CountKeypad({ text, onKey }: Props) {
  const { t } = useLocale();
  const slots = text.padStart(2, " ");
  return (
    <>
      <div className="flex justify-center gap-3" data-testid="count-display" data-value={text} aria-live="polite" aria-label={text}>
        {[0, 1].map((slot) => (
          <span
            key={slot}
            className="flex h-20 w-[4.5rem] items-center justify-center rounded-2xl border-2 text-5xl font-extrabold tabular-nums"
            style={neonSurface(NEON.amber, false)}
          >
            {/* Yazılan hane yerine "basılır"; silinince sessizce boşalır. */}
            <motion.span key={slots[slot]} initial={{ opacity: 0, scale: 1.25 }} animate={{ opacity: 1, scale: 1 }} transition={SPRING.snappy}>
              {slots[slot].trim()}
            </motion.span>
          </span>
        ))}
      </div>
      <div className="grid min-h-0 flex-1 auto-rows-fr grid-cols-3 gap-2">
        {KEYS.map((key) => (
          <motion.button key={key} type="button" data-testid={`count-key-${key}`} className={KEY_CLASS} onClick={() => onKey(key)} {...PRESS}>
            {key}
          </motion.button>
        ))}
        <motion.button type="button" data-testid="count-key-0" className={`${KEY_CLASS} col-span-2`} onClick={() => onKey("0")} {...PRESS}>
          0
        </motion.button>
        <motion.button type="button" data-testid="count-key-del" aria-label={t("count.delete")} className={KEY_CLASS} onClick={() => onKey("del")} {...PRESS}>
          <Delete className="h-8 w-8" aria-hidden="true" />
        </motion.button>
      </div>
    </>
  );
}
