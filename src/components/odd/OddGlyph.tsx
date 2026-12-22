import { useEffect, useRef } from "react";

import type { OddKind } from "../../lib/odd";
import { ODD_CORE_STROKE, ODD_GLYPH_SHARE, ODD_SHAPES, ODD_STROKE, drawOddGlow } from "./oddShapes";

interface GlyphProps {
  kind: OddKind;
  color: string;
  /** Dönüş (derece, saat yönünde). */
  angle?: number;
  className?: string;
}

/** Tek şekil: renkli tüp ve içinde beyaz çekirdek. Durağan; dönüş yalnız yön bildirir. */
export function OddGlyph({ kind, color, angle = 0, className = "h-full w-full" }: GlyphProps) {
  const { path } = ODD_SHAPES[kind];
  return (
    <svg viewBox="-50 -50 100 100" className={className} style={{ transform: `rotate(${angle}deg)` }} aria-hidden="true">
      <path d={path} fill="none" stroke={color} strokeWidth={ODD_STROKE} strokeLinecap="round" strokeLinejoin="round" />
      <path d={path} fill="none" stroke="#ffffff" strokeOpacity={0.85} strokeWidth={ODD_CORE_STROKE} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

interface LitProps extends Omit<GlyphProps, "className"> {
  /** Kutunun kenarı (piksel). */
  size: number;
  /** Parıltının gücü (0–1). */
  power?: number;
}

/** Parıltısıyla tek şekil (açılıştaki farklı olan, bitişteki kupa). Parıltı bir kez çizilir. */
export function OddLitGlyph({ kind, color, angle = 0, size, power = 0.5 }: LitProps) {
  const canvas = useRef<HTMLCanvasElement | null>(null);
  useEffect(() => {
    const ctx = canvas.current?.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, size, size);
    drawOddGlow(ctx, kind, size / 2, size / 2, size * ODD_GLYPH_SHARE, angle, color, power);
  }, [kind, color, angle, size, power]);
  return (
    <div className="relative" style={{ width: size, height: size }}>
      <canvas ref={canvas} width={size} height={size} className="absolute inset-0" aria-hidden="true" />
      <div className="absolute" style={{ inset: (size * (1 - ODD_GLYPH_SHARE)) / 2 }}>
        <OddGlyph kind={kind} color={color} angle={angle} />
      </div>
    </div>
  );
}
