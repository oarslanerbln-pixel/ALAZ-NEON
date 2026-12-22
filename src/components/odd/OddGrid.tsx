import { useEffect, useRef } from "react";
import { motion } from "framer-motion";

import { DURATION, EASE, SPRING } from "../../lib/motion";
import { cellAngle, oddCellLabel, oddColumnLabel, type OddLayout, type OddSecret } from "../../lib/odd";
import { NEON, type NeonTone } from "../neon/neonArt";
import { OddGlyph, OddLitGlyph } from "./OddGlyph";
import { ODD_GLYPH_SHARE, ODD_GRID, drawOddGlow, oddGridPitch } from "./oddShapes";

interface Props {
  layout: OddLayout;
  /** Turun gizlisi; TV yenilenip yeniden okunurken null (ızgara boş bekler). */
  secret: OddSecret | null;
  tone: NeonTone;
  /** Açılış: ötekiler söner, farklı olan halkanın içinde parlar. */
  revealed: boolean;
}

/** Bütün şekillerin parıltısı: tek tuval, tur başına tek çizim. */
function GridGlow({ layout, secret, color, pitch }: { layout: OddLayout; secret: OddSecret; color: string; pitch: number }) {
  const canvas = useRef<HTMLCanvasElement | null>(null);
  const { rows, cols, kind } = layout;
  useEffect(() => {
    const ctx = canvas.current?.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, cols * pitch, rows * pitch);
    for (let cell = 0; cell < rows * cols; cell++) {
      const x = ((cell % cols) + 0.5) * pitch;
      const y = (Math.floor(cell / cols) + 0.5) * pitch;
      drawOddGlow(ctx, kind, x, y, pitch * ODD_GLYPH_SHARE, cellAngle(secret, layout, cell), color, 0.3);
    }
  }, [layout, rows, cols, kind, secret, color, pitch]);
  return <canvas ref={canvas} width={cols * pitch} height={rows * pitch} className="absolute inset-0" aria-hidden="true" />;
}

/**
 * TV'deki ızgara: her hücrede aynı şekil, aynı renk, aynı boy; tek fark
 * dönüş. Üstte sütun harfleri, solda satır numaraları: misafir aynı hücreyi
 * telefonda bu adla bulur. Bütün ızgara tek seferde belirir (herkes eşit başlar).
 */
export function OddGrid({ layout, secret, tone, revealed }: Props) {
  const { rows, cols, kind } = layout;
  const pitch = oddGridPitch(rows, cols);
  const color = NEON[tone];
  const cells = Array.from({ length: rows * cols }, (_, cell) => cell);
  const oddCol = revealed && secret ? secret.cell % cols : -1;
  const oddRow = revealed && secret ? Math.floor(secret.cell / cols) : -1;
  const inset = (pitch * (1 - ODD_GLYPH_SHARE)) / 2;

  return (
    <div
      className="relative"
      style={{ width: ODD_GRID.labelWidth + cols * pitch, height: ODD_GRID.labelHeight + rows * pitch }}
      data-testid="odd-grid"
    >
      {Array.from({ length: cols }, (_, col) => (
        <span
          key={`col-${col}`}
          className={`absolute flex items-center justify-center text-4xl font-extrabold ${col === oddCol ? "" : "text-ink-2"}`}
          style={{ left: ODD_GRID.labelWidth + col * pitch, top: 0, width: pitch, height: ODD_GRID.labelHeight, color: col === oddCol ? color : undefined }}
        >
          {oddColumnLabel(col)}
        </span>
      ))}
      {Array.from({ length: rows }, (_, row) => (
        <span
          key={`row-${row}`}
          className={`absolute flex items-center justify-center text-4xl font-extrabold tabular-nums ${row === oddRow ? "" : "text-ink-2"}`}
          style={{ left: 0, top: ODD_GRID.labelHeight + row * pitch, width: ODD_GRID.labelWidth, height: pitch, color: row === oddRow ? color : undefined }}
        >
          {row + 1}
        </span>
      ))}

      <div className="absolute" style={{ left: ODD_GRID.labelWidth, top: ODD_GRID.labelHeight, width: cols * pitch, height: rows * pitch }}>
        {cells.map((cell) => (
          <div
            key={`tile-${cell}`}
            className="absolute rounded-2xl border border-line bg-surface/70"
            style={{ left: (cell % cols) * pitch + 5, top: Math.floor(cell / cols) * pitch + 5, width: pitch - 10, height: pitch - 10 }}
          />
        ))}

        {secret && (
          <motion.div
            className="absolute inset-0"
            initial={{ opacity: 0 }}
            animate={{ opacity: revealed ? 0.16 : 1 }}
            transition={{ duration: DURATION.slow, ease: EASE.out }}
            data-testid="odd-shapes"
          >
            <GridGlow layout={layout} secret={secret} color={color} pitch={pitch} />
            {cells.map((cell) => {
              const angle = cellAngle(secret, layout, cell);
              return (
                <div
                  key={cell}
                  className="absolute"
                  data-testid={`odd-cell-${cell}`}
                  data-label={oddCellLabel(cell, cols)}
                  data-angle={angle}
                  style={{
                    left: (cell % cols) * pitch + inset,
                    top: Math.floor(cell / cols) * pitch + inset,
                    width: pitch - inset * 2,
                    height: pitch - inset * 2,
                  }}
                >
                  <OddGlyph kind={kind} color={color} angle={angle} />
                </div>
              );
            })}
          </motion.div>
        )}

        {revealed && secret && (
          <motion.div
            className="absolute"
            style={{ left: oddCol * pitch, top: oddRow * pitch, width: pitch, height: pitch }}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: DURATION.slow, ease: EASE.out }}
            data-testid="odd-marker"
            data-cell={secret.cell}
          >
            <OddLitGlyph kind={kind} color={color} angle={cellAngle(secret, layout, secret.cell)} size={pitch} power={0.6} />
            <motion.span
              aria-hidden="true"
              className="absolute -inset-1 rounded-full border-[6px] border-ink"
              initial={{ scale: 1.7, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={SPRING.snappy}
            />
          </motion.div>
        )}
      </div>
    </div>
  );
}
