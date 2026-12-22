import { useEffect, useRef } from "react";
import { motion } from "framer-motion";

import { drawGlow } from "../neon/neonArt";
import { memorySign } from "./memoryArt";

/** Parıltının şeklin dışına taştığı pay (tabela boyunun oranı). */
const HALO = 0.42;

interface Props {
  pad: number;
  /** Şeklin kenarı (px, TV tuvalinde). */
  size: number;
  lit: boolean;
  /** Yanma/sönme geçişi; durağan simgelerde false. */
  animated?: boolean;
}

/**
 * Neon tabela: sönükken ince çerçeve, yanınca şeklin hattı boyunca parlayan tüp.
 *
 * Parıltı bir kez tuvale çizilir (hat boyunca dizilen `drawGlow` damgaları ve
 * üstüne ince beyaz çekirdek);
 * yanıp sönerken yalnız tuvalin opaklığı değişir. Kare döngüsü, CSS gölgesi ve
 * blur yok (bkz. docs/motion-system.md §6).
 */
export function NeonSign({ pad, size, lit, animated = true }: Props) {
  const sign = memorySign(pad);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const pathRef = useRef<SVGPathElement>(null);
  const margin = Math.round(size * HALO);
  const box = size + margin * 2;

  useEffect(() => {
    const canvas = canvasRef.current;
    const path = pathRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !path || !ctx || typeof path.getTotalLength !== "function") return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const scale = size / 100;
    const total = path.getTotalLength();
    const at = (distance: number) => {
      const point = path.getPointAtLength(distance);
      return { x: margin + point.x * scale, y: margin + point.y * scale };
    };
    // Geniş, soluk hale: şeklin çevresindeki ortam ışığı.
    const haloStep = Math.max(3, size * 0.06) / scale;
    for (let d = 0; d < total; d += haloStep) {
      const p = at(d);
      drawGlow(ctx, p.x, p.y, size * 0.085, sign.color, 0.07);
    }
    // Tüpün kendisi: sık dizilmiş küçük ışıklar.
    const tube = Math.max(2.2, size * 0.024);
    const tubeStep = Math.max(1, tube * 0.5) / scale;
    for (let d = 0; d < total; d += tubeStep) {
      const p = at(d);
      drawGlow(ctx, p.x, p.y, tube, sign.color, 1);
    }
    // Tüpün akkor çekirdeği: üst üste binen damgalar beyazı örttüğü için ayrıca çizilir.
    const core = new Path2D(sign.path);
    ctx.save();
    ctx.translate(margin, margin);
    ctx.scale(scale, scale);
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    ctx.strokeStyle = "rgba(255, 255, 255, 0.35)";
    ctx.lineWidth = (tube * 1.2) / scale;
    ctx.stroke(core);
    ctx.strokeStyle = "rgba(255, 255, 255, 0.95)";
    ctx.lineWidth = (tube * 0.5) / scale;
    ctx.stroke(core);
    ctx.restore();
  }, [sign, size, margin]);

  const fade = animated ? { duration: lit ? 0.08 : 0.18 } : { duration: 0 };
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg viewBox="0 0 100 100" className="absolute inset-0 h-full w-full overflow-visible" aria-hidden="true">
        <path ref={pathRef} d={sign.path} fill={sign.color} fillOpacity={0.06} stroke={sign.color} strokeOpacity={0.5} strokeWidth={2.4} strokeLinejoin="round" />
        <motion.path d={sign.path} fill={sign.color} initial={false} animate={{ opacity: lit ? 0.45 : 0 }} transition={fade} />
      </svg>
      <motion.canvas
        ref={canvasRef}
        width={box}
        height={box}
        aria-hidden="true"
        className="pointer-events-none absolute max-w-none"
        style={{ left: -margin, top: -margin, width: box, height: box }}
        initial={false}
        animate={{ opacity: lit ? 1 : 0 }}
        transition={fade}
      />
    </div>
  );
}
