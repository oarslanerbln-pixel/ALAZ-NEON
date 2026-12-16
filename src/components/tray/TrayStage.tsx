import { useEffect, useRef } from "react";
import { useReducedMotion } from "framer-motion";

import type { TrayGlass } from "../../lib/tray";
import {
  LOUNGE_IMAGE,
  MAX_TILT,
  STAGE_HEIGHT,
  STAGE_PIVOT,
  STAGE_WIDTH,
  WAITER_BOX,
  glassAsset,
  placeGlasses,
  trayImage,
  waiterAsset,
  type PlacedGlass,
} from "./trayAssets";

/** Yeni bardağın tepsiye inme süresi (ms). */
const DROP_MS = 380;
/** Zayıf TV'de ısınmasın: saniyede en çok 30 çizim. */
const FRAME_MS = 1000 / 30;
/** Üstteki başlığa yer kalsın: garson biraz küçük, ekranın altına oturur. */
const SCALE = 0.88;

interface TrayStageProps {
  glasses: readonly TrayGlass[];
  /** 0–1: herkese açık devrilme riski; sallanmanın genliği. */
  risk: number;
  /** Son bardak yeni kondu: düşüşü ve sarsıntıyı oynat. */
  dropping: boolean;
  /** Tepsi sallansın mı (yalnız oyun sürerken). */
  swaying: boolean;
}

function drawGlass(ctx: CanvasRenderingContext2D, g: PlacedGlass, lift = 0) {
  const img = trayImage(glassAsset(g.slot, g.glass));
  const [x0, y0, x1, y1] = g.box;
  const r = STAGE_WIDTH * 0.026;
  ctx.save();
  ctx.translate(g.base[0], g.base[1]);
  ctx.scale(1, 0.36);
  const shade = ctx.createRadialGradient(0, 0, r * 0.3, 0, 0, r);
  shade.addColorStop(0, `rgba(10,5,0,${0.6 * (1 - Math.min(1, lift * 4))})`);
  shade.addColorStop(1, "rgba(10,5,0,0)");
  ctx.fillStyle = shade;
  ctx.fillRect(-r, -r, 2 * r, 2 * r);
  ctx.restore();
  if (img.complete && img.naturalWidth > 0) ctx.drawImage(img, x0, y0 - lift * STAGE_HEIGHT, x1 - x0, y1 - y0);
}

/**
 * Garson ve tepsi: önceden çizilmiş kareler tek tuvalde birleşir. Eğim bir
 * sayı; en yakın iki garson karesi harmanlanır, bardaklar aynı açıyla döner.
 */
export function TrayStage({ glasses, risk, dropping, swaying }: TrayStageProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const reduced = useReducedMotion() ?? false;
  const glassKey = glasses.join("");

  useEffect(() => {
    const ctx = canvasRef.current?.getContext("2d");
    if (!ctx) return;
    const [left, , right, height] = WAITER_BOX;
    const newest = dropping && !reduced ? glasses.length - 1 : -1;
    const placed = placeGlasses(glasses);
    const amplitude = reduced ? 0 : 0.8 + 6.4 * risk;
    const started = performance.now();
    let raf = 0;
    let last = -Infinity;

    const waiter = (tilt: number, alpha: number) => {
      const img = trayImage(waiterAsset(tilt));
      if (!img.complete || img.naturalWidth === 0) return;
      ctx.globalAlpha = alpha;
      ctx.drawImage(img, left, 0, right - left, height);
      ctx.globalAlpha = 1;
    };

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      if (now - last < FRAME_MS - 2) return;
      last = now;
      const t = (now - started) / 1000;
      // Salınım performans saatine bağlı: adım değişince açı sıçramaz.
      const s = now / 1000;
      const sway = swaying ? amplitude * (0.8 * Math.sin(s * 2.1) + 0.2 * Math.sin(s * 3.7)) : 0;
      const sinceLanding = t - DROP_MS / 1000;
      const jolt = newest >= 0 && sinceLanding > 0 ? (1.2 + 3 * risk) * Math.exp(-3 * sinceLanding) * Math.sin(sinceLanding * 14) : 0;
      const tilt = Math.max(-MAX_TILT, Math.min(MAX_TILT, sway + jolt));
      const low = Math.floor(tilt);

      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, right - left, height);
      ctx.setTransform(1, 0, 0, 1, -left, 0);
      // "lighter" + ters oranlı saydamlık = tam ara kare; kenarda hayalet kalmaz.
      const mix = tilt - low;
      ctx.globalCompositeOperation = "lighter";
      waiter(low, 1 - mix);
      if (mix > 0) waiter(low + 1, mix);
      ctx.globalCompositeOperation = "source-over";

      ctx.translate(STAGE_PIVOT[0], STAGE_PIVOT[1]);
      ctx.rotate((tilt * Math.PI) / 180);
      ctx.translate(-STAGE_PIVOT[0], -STAGE_PIVOT[1]);
      for (const g of placed) {
        const fall = g.slot === newest ? Math.min(1, (t * 1000) / DROP_MS) : 1;
        drawGlass(ctx, g, 0.3 * (1 - fall * fall));
      }
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
    // glassKey: dizi her oda güncellemesinde yeni nesne, içeriği aynı kalabilir.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [glassKey, risk, dropping, swaying, reduced]);

  return (
    <div className="absolute inset-0 overflow-hidden" data-testid="tray-stage" data-glasses={glasses.length}>
      <img src={LOUNGE_IMAGE} alt="" className="absolute inset-0 h-full w-full object-cover" draggable={false} />
      {/* Üst satırdaki oda kodu ışıkların üstünde de okunsun. */}
      <div className="absolute inset-x-0 top-0 h-44 bg-gradient-to-b from-black/75 to-transparent" />
      <canvas
        ref={canvasRef}
        width={WAITER_BOX[2] - WAITER_BOX[0]}
        height={WAITER_BOX[3]}
        aria-hidden="true"
        className="absolute bottom-0 origin-bottom"
        style={{
          left: `${(WAITER_BOX[0] / STAGE_WIDTH) * 100}%`,
          width: `${((WAITER_BOX[2] - WAITER_BOX[0]) / STAGE_WIDTH) * 100}%`,
          height: "100%",
          transform: `scale(${SCALE})`,
        }}
      />
    </div>
  );
}
