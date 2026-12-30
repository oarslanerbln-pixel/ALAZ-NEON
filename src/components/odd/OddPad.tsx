import { motion } from "framer-motion";

import { SPRING } from "../../lib/motion";
import { oddCellLabel, oddColumnLabel } from "../../lib/odd";

interface Props {
  rows: number;
  cols: number;
  /** İşaretli hücre (seçili ya da gönderilmiş). */
  selected: number | null;
  /** Gönderildi ya da süre doldu: dokunulmaz. */
  closed: boolean;
  onSelect: (cell: number) => void;
}

/**
 * Telefondaki boş ızgara: TV'dekiyle aynı satır, sütun, harf ve numaralar.
 * Şekiller yalnız TV'dedir; hücreler düz tuşlardır. En büyük ızgara 5×7 olduğu
 * için boşluklar ve etiketler daralır (360 px ekranda hücre en az 44 px): dokunuş yalnız işaretler, gönderme ayrı düğmededir.
 */
export function OddPad({ rows, cols, selected, closed, onSelect }: Props) {
  const selectedCol = selected === null ? -1 : selected % cols;
  const selectedRow = selected === null ? -1 : Math.floor(selected / cols);
  const wide = cols >= 6;
  return (
    <div
      className="mx-auto grid w-full max-w-[26rem]"
      style={{ gridTemplateColumns: `${wide ? 14 : 20}px repeat(${cols}, minmax(0, 1fr))`, gap: wide ? 3 : 6 }}
      data-testid="odd-pad"
      data-rows={rows}
      data-cols={cols}
    >
      <span aria-hidden="true" />
      {Array.from({ length: cols }, (_, col) => (
        <span key={`col-${col}`} className={`text-center text-sm font-extrabold ${col === selectedCol ? "text-accent" : "text-ink-2"}`} aria-hidden="true">
          {oddColumnLabel(col)}
        </span>
      ))}
      {Array.from({ length: rows }, (_, row) => [
        <span
          key={`row-${row}`}
          className={`flex items-center justify-center text-sm font-extrabold tabular-nums ${row === selectedRow ? "text-accent" : "text-ink-2"}`}
          aria-hidden="true"
        >
          {row + 1}
        </span>,
        ...Array.from({ length: cols }, (_, col) => {
          const cell = row * cols + col;
          const on = cell === selected;
          return (
            <motion.button
              key={cell}
              type="button"
              data-testid={`odd-pad-${cell}`}
              aria-label={oddCellLabel(cell, cols)}
              aria-pressed={on}
              disabled={closed}
              onClick={() => onSelect(cell)}
              whileTap={closed ? undefined : { scale: 0.96 }}
              transition={SPRING.stiff}
              className={`aspect-square rounded-lg border-2 ${on ? "border-accent bg-accent" : "border-line bg-surface"} ${closed && !on ? "opacity-40" : ""}`}
            />
          );
        }),
      ])}
    </div>
  );
}
