import { useEffect, useRef } from "react";

import { lightLayout, lightRadius, lightTones, litCount } from "../../lib/count";
import { drawGlow } from "../neon/neonArt";
import { STAGE_ASPECT, TONE_COUNT, toneColor } from "./stageLayout";

interface Props {
  seed: number;
  count: number;
  /** Işıkların dizildiği alan (px). Oranı `STAGE_ASPECT` olmalı. */
  width: number;
  height: number;
  /** Alanın çevresindeki pay: haleler tuvalin kenarında kesilmesin. */
  bleed: number;
  /** İlk ışığın yanmaya başladığı an (ekranın kendi saati). */
  startAt: number;
  /** Bütün ışıkların yanması bu kadar sürer. */
  durationMs: number;
  /** false: ışıklar söner (tuval solar). */
  lit: boolean;
  testId?: string;
}

/**
 * Işıklar. Her ışık sırası gelince tuvale BİR KEZ çizilir ve orada kalır:
 * kare başına yeniden boyama yok, hepsi yanınca döngü durur. Sönme tek bir
 * opaklık geçişidir.
 */
export function LightCanvas({ seed, count, width, height, bleed, startAt, durationMs, lit, testId }: Props) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    canvas.dataset.lit = "0";
    if (count <= 0) return;

    const lights = lightLayout(seed, count, STAGE_ASPECT);
    const tones = lightTones(seed, count, TONE_COUNT);
    const radius = lightRadius(lights, STAGE_ASPECT) * height;
    let drawn = 0;
    let frame = 0;
    const step = () => {
      const due = litCount(count, Date.now() - startAt, durationMs);
      for (; drawn < due; drawn++) {
        const light = lights[drawn];
        drawGlow(ctx, bleed + light.x * width, bleed + light.y * height, radius * light.size, toneColor(tones[drawn]));
      }
      canvas.dataset.lit = String(drawn);
      if (drawn < count) frame = requestAnimationFrame(step);
    };
    step();
    return () => cancelAnimationFrame(frame);
  }, [seed, count, width, height, bleed, startAt, durationMs]);

  return (
    <canvas
      ref={ref}
      width={width + bleed * 2}
      height={height + bleed * 2}
      data-testid={testId}
      className={`pointer-events-none absolute transition-opacity duration-300 ${lit ? "opacity-100" : "opacity-0"}`}
      style={{ left: -bleed, top: -bleed, width: width + bleed * 2, height: height + bleed * 2 }}
    />
  );
}
