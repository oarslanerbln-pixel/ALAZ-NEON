import { useEffect, useRef } from "react";
import { useReducedMotion } from "framer-motion";

import type { TrayGlass } from "../../lib/tray";
import { restingGlass, stepGlass, toppleTilt, TOPPLE_CRASH_MS, type ToppleGlass } from "../../lib/trayTopple";
import {
  MAX_TILT,
  STAGE_HEIGHT,
  STAGE_PIVOT,
  STAGE_WIDTH,
  WAITER_BOX,
  placeGlasses,
  trayImage,
  waiterAsset,
  waiterFrames,
  type PlacedGlass,
} from "./trayAssets";
import { SCENE_WAITER_FILTER, sceneImage, type TrayScene } from "./trayScenes";

/** Yeni bardağın tepsiye inme süresi (ms). */
export const DROP_MS = 420;
/** Zayıf TV'de ısınmasın: saniyede en çok 30 çizim. */
const FRAME_MS = 1000 / 30;
/** Üstteki başlığa yer kalsın: garson biraz küçük, ekranın altına oturur. */
const SCALE = 0.88;
/** Tuval garsondan geniş: dökülen bardaklar sağda yere düşer. */
const LEFT = WAITER_BOX[0];
const RIGHT = 1760;
/** Bardakların kırıldığı yer, ekranın alt kenarı. */
const FLOOR = STAGE_HEIGHT + 40;

interface TrayStageProps {
  glasses: readonly TrayGlass[];
  /** 0–1: herkese açık devrilme riski; sallanmanın genliği. */
  risk: number;
  /** Son bardak yeni kondu: düşüşü ve sarsıntıyı oynat. */
  dropping: boolean;
  /** Tepsi sallansın mı (yalnız oyun sürerken). */
  swaying: boolean;
  /** Tepsi devriliyor: bardaklar kayar, düşer, kırılır. */
  toppling: boolean;
  /** Garson konuşuyor: gövde konuşma ritmiyle hafifçe yaylanır. */
  speaking?: boolean;
  scene: TrayScene;
}

interface Splash {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  spin: number;
  color: string;
  shard: boolean;
}

function drawShadow(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, strength: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1, 0.36);
  const shade = ctx.createRadialGradient(0, 0, r * 0.2, 0, 0, r);
  shade.addColorStop(0, `rgba(10,5,0,${strength})`);
  shade.addColorStop(1, "rgba(10,5,0,0)");
  ctx.fillStyle = shade;
  ctx.fillRect(-r, -r, 2 * r, 2 * r);
  ctx.restore();
}

/** Taban noktası (x, y) olan bardak; `squash` inişte yaylanma. */
function drawGlass(ctx: CanvasRenderingContext2D, g: PlacedGlass, x: number, y: number, squash = 0) {
  const img = trayImage(g.url);
  if (!img.complete || img.naturalWidth === 0) return;
  const h = g.height * (1 - squash);
  const w = ((g.height * img.naturalWidth) / img.naturalHeight) * (1 + squash);
  ctx.drawImage(img, x - w / 2, y - h + g.height * 0.07, w, h);
}

function drawSteam(ctx: CanvasRenderingContext2D, x: number, top: number, s: number) {
  for (let i = 0; i < 3; i++) {
    const k = (s * 0.35 + i / 3) % 1;
    const r = 7 + 12 * k;
    const px = x + Math.sin(s * 1.3 + i * 2.1 + k * 4) * 7 * k;
    const py = top - 8 - 58 * k;
    const mist = ctx.createRadialGradient(px, py, 0, px, py, r);
    mist.addColorStop(0, `rgba(255,240,220,${0.2 * Math.sin(Math.PI * k)})`);
    mist.addColorStop(1, "rgba(255,240,220,0)");
    ctx.fillStyle = mist;
    ctx.fillRect(px - r, py - r, 2 * r, 2 * r);
  }
}

/** Kırılan bardaktan sıçrayanlar: cam parçası ve içecek damlası. */
function splashOf(x: number, color: string): Splash[] {
  return Array.from({ length: 24 }, (_, i) => ({
    x: x + (Math.random() - 0.5) * 40,
    y: STAGE_HEIGHT,
    vx: (Math.random() - 0.4) * 620,
    vy: -420 - Math.random() * 760,
    size: 8 + Math.random() * 16,
    spin: Math.random() * 6,
    color: i % 3 === 0 ? "#f4efe6" : color,
    shard: i % 3 === 0,
  }));
}

/**
 * Garson ve tepsi: önceden çizilmiş kareler tek tuvalde birleşir. Eğim bir
 * sayı; en yakın iki garson karesi harmanlanır, bardaklar aynı açıyla döner.
 * Devrilme de burada oynar (`lib/trayTopple`): tepside duran bardaklar dökülür,
 * ayrı bir video yoktur ki açılmadığında görüntü kaybolsun.
 */
export function TrayStage({ glasses, risk, dropping, swaying, toppling, speaking = false, scene }: TrayStageProps) {
  // Konuşma çizim döngüsünü yeniden başlatmasın (düşüş ve devrilme saati sıfırlanırdı).
  const speakingRef = useRef(speaking);
  useEffect(() => {
    speakingRef.current = speaking;
  }, [speaking]);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const shakeRef = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion() ?? false;
  const glassKey = glasses.join("");

  useEffect(() => {
    const ctx = canvasRef.current?.getContext("2d");
    const shaker = shakeRef.current;
    if (!ctx) return;
    const [left, , right, height] = WAITER_BOX;
    const newest = dropping && !reduced ? glasses.length - 1 : -1;
    const placed = placeGlasses(glasses);
    const amplitude = reduced ? 0 : 1.4 + 6 * risk;
    const started = performance.now();
    let raf = 0;
    let last = -Infinity;
    let simulated = 0;
    let moving: ToppleGlass[] = placed.map((g) => restingGlass(g.base[0], g.base[1]));
    let splashes: Splash[] = [];
    let talk = 0;

    const waiter = (tilt: number, alpha: number) => {
      const img = trayImage(waiterAsset(tilt));
      if (!img.complete || img.naturalWidth === 0) return;
      ctx.globalAlpha = alpha;
      ctx.drawImage(img, left, 0, right - left, height);
      ctx.globalAlpha = 1;
    };

    /** Dökülmeyi gerçek saate kadar sabit adımlarla yürütür (sekme uyusa da yetişir). */
    const simulate = (t: number) => {
      const dt = 1 / 60;
      while (simulated < t) {
        simulated += dt;
        const tilt = toppleTilt(simulated);
        moving = moving.map((g, i) => {
          const next = stepGlass(g, tilt, STAGE_PIVOT, FLOOR, dt);
          if (next.broken && !g.broken && !reduced) splashes.push(...splashOf(next.x, placed[i].color));
          return next;
        });
        splashes = splashes
          .map((p) => ({ ...p, x: p.x + p.vx * dt, y: p.y + p.vy * dt, vy: p.vy + 2300 * dt, spin: p.spin + 9 * dt }))
          .filter((p) => p.y < STAGE_HEIGHT + 60);
      }
    };

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      if (now - last < FRAME_MS - 2) return;
      last = now;
      const t = (now - started) / 1000;
      // Salınım performans saatine bağlı: adım değişince açı sıçramaz.
      const s = now / 1000;
      const calm = toppling ? Math.max(0, 1 - t / 0.9) : 1;
      const sway = swaying ? amplitude * calm * (0.72 * Math.sin(s * 1.9) + 0.28 * Math.sin(s * 4.3)) : 0;
      const sinceLanding = t - DROP_MS / 1000;
      const landed = newest >= 0 && sinceLanding > 0 ? Math.exp(-4 * sinceLanding) : 0;
      const jolt = landed * (1.6 + 3 * risk) * Math.sin(sinceLanding * 14);
      let tilt = Math.max(-MAX_TILT, Math.min(MAX_TILT, sway + jolt));
      if (toppling) {
        simulate(t);
        tilt += toppleTilt(t);
      }

      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, RIGHT - LEFT, height);
      // Nefes ve inişte diz kırma: ayaklar ekranın altında, gövde yaylanır.
      // Konuşurken hece ritminde küçük bir yaylanma; yumuşak girer ve çıkar.
      talk += ((speakingRef.current && !toppling ? 1 : 0) - talk) * 0.18;
      const chat = 0.0065 * talk * Math.abs(Math.sin(s * 9.5)) * (0.65 + 0.35 * Math.sin(s * 2.7));
      const breath = reduced ? 1 : 1 + 0.004 * Math.sin(s * 1.5) + chat - 0.014 * landed * Math.cos(sinceLanding * 11);
      ctx.setTransform(1, 0, 0, breath, -LEFT, height * (1 - breath));

      // "lighter" + ters oranlı saydamlık = tam ara kare; kenarda hayalet kalmaz.
      const { low, high, mix } = waiterFrames(tilt);
      ctx.globalCompositeOperation = "lighter";
      waiter(low, 1 - mix);
      if (mix > 0) waiter(high, mix);
      ctx.globalCompositeOperation = "source-over";

      ctx.save();
      ctx.translate(STAGE_PIVOT[0], STAGE_PIVOT[1]);
      ctx.rotate((tilt * Math.PI) / 180);
      ctx.translate(-STAGE_PIVOT[0], -STAGE_PIVOT[1]);
      placed.forEach((g, i) => {
        const m = moving[i];
        if (m.falling || m.broken) return;
        const fall = g.slot === newest ? Math.min(1, (t * 1000) / DROP_MS) : 1;
        const lift = 0.34 * STAGE_HEIGHT * (1 - fall * fall);
        drawShadow(ctx, m.x, m.y, g.height * 0.42, 0.72 * Math.max(0, 1 - lift / 200));
        ctx.save();
        ctx.translate(m.x, m.y - lift);
        ctx.rotate((m.spin * Math.PI) / 180);
        const squash = g.slot === newest && fall === 1 ? 0.07 * landed * Math.cos(sinceLanding * 22) : 0;
        drawGlass(ctx, g, 0, 0, squash);
        ctx.restore();
        if (g.steam && swaying && !toppling && !reduced && lift === 0) drawSteam(ctx, m.x, m.y - g.height * 0.9, s + g.slot);
      });
      ctx.restore();

      if (toppling) {
        placed.forEach((g, i) => {
          const m = moving[i];
          if (!m.falling || m.broken) return;
          ctx.save();
          // Boşlukta kendi ortası çevresinde döner.
          ctx.translate(m.x, m.y - g.height / 2);
          ctx.rotate((m.spin * Math.PI) / 180);
          drawGlass(ctx, g, 0, g.height / 2);
          ctx.restore();
        });
        for (const p of splashes) {
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.fillStyle = p.color;
          if (p.shard) {
            ctx.rotate(p.spin);
            ctx.globalAlpha = 0.8;
            ctx.beginPath();
            ctx.moveTo(-p.size, p.size * 0.5);
            ctx.lineTo(0, -p.size);
            ctx.lineTo(p.size * 0.7, p.size * 0.6);
            ctx.fill();
          } else {
            ctx.beginPath();
            ctx.arc(0, 0, p.size * 0.55, 0, 2 * Math.PI);
            ctx.fill();
          }
          ctx.restore();
        }
        if (shaker && !reduced) {
          const hit = t - TOPPLE_CRASH_MS / 1000;
          const power = hit > 0 && hit < 0.6 ? 14 * (1 - hit / 0.6) : 0;
          shaker.style.transform = power ? `translate(${Math.sin(hit * 70) * power}px, ${Math.cos(hit * 85) * power * 0.6}px)` : "";
        }
      }
    };
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      if (shaker) shaker.style.transform = "";
    };
    // glassKey: dizi her oda güncellemesinde yeni nesne, içeriği aynı kalabilir.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [glassKey, risk, dropping, swaying, toppling, reduced]);

  return (
    <div className="absolute inset-0 overflow-hidden" data-testid="tray-stage" data-glasses={glasses.length}>
      <div ref={shakeRef} className="absolute inset-0">
        {/* Gerilim arttıkça salon yavaşça yaklaşır. */}
        <img
          src={sceneImage(scene)}
          alt=""
          draggable={false}
          className="absolute inset-0 h-full w-full object-cover transition-transform duration-[2500ms] ease-out"
          style={{ transform: `scale(${(1.03 + (reduced ? 0 : 0.09 * Math.min(1, risk))).toFixed(3)})` }}
        />
        {/* Üst satırdaki oda kodu ışıkların üstünde de okunsun. */}
        <div className="absolute inset-x-0 top-0 h-44 bg-gradient-to-b from-black/75 to-transparent" />
        <canvas
          ref={canvasRef}
          width={RIGHT - LEFT}
          height={STAGE_HEIGHT}
          aria-hidden="true"
          className="absolute bottom-0"
          style={{
            left: `${(LEFT / STAGE_WIDTH) * 100}%`,
            width: `${((RIGHT - LEFT) / STAGE_WIDTH) * 100}%`,
            height: "100%",
            transform: `scale(${SCALE})`,
            transformOrigin: `${((STAGE_WIDTH / 2 - LEFT) / (RIGHT - LEFT)) * 100}% 100%`,
            filter: SCENE_WAITER_FILTER[scene],
          }}
        />
      </div>
    </div>
  );
}
