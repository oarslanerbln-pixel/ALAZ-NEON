import type { CSSProperties } from "react";

/**
 * Neon oyunların (KAÇ IŞIK?, AKLINDA TUT, FARKLI OLAN) ortak ışık dili.
 *
 * Parıltı bir kez küçük bir tuvale çizilir, karede yalnız `drawImage` çalışır:
 * CSS gölgesi, blur ve sonsuz döngü yok (bkz. docs/motion-system.md §6; eski
 * neon katmanı TV'yi 13 fps'e düşürmüştü). Arayüz (başlık, tablo, düğmeler)
 * mekânın tek vurgu rengiyle kalır; bu renkler yalnız sahnedeki ışıklar içindir.
 */
export const NEON = { amber: "#ffb648", cyan: "#48dcff", pink: "#ff5c9d", lime: "#b4f84c" } as const;
export type NeonTone = keyof typeof NEON;
export const NEON_TONES: readonly NeonTone[] = ["amber", "cyan", "pink", "lime"];

/** Sprite yarıçapının çekirdeğe düşen payı; kalanı hale. */
const CORE = 0.26;
const SPRITE_PX = 256;
const sprites = new Map<string, HTMLCanvasElement>();

const withAlpha = (hex: string, alpha: number) =>
  `${hex}${Math.round(alpha * 255).toString(16).padStart(2, "0")}`;

/** Rengin önceden çizilmiş parıltısı (bir kez üretilir). */
export function glowSprite(color: string): HTMLCanvasElement {
  const cached = sprites.get(color);
  if (cached) return cached;
  const sprite = document.createElement("canvas");
  sprite.width = sprite.height = SPRITE_PX;
  const ctx = sprite.getContext("2d");
  if (ctx) {
    const half = SPRITE_PX / 2;
    const glow = ctx.createRadialGradient(half, half, 0, half, half, half);
    glow.addColorStop(0, "#ffffff");
    glow.addColorStop(CORE * 0.5, "#ffffff");
    glow.addColorStop(CORE, color);
    glow.addColorStop(CORE + 0.12, withAlpha(color, 0.4));
    glow.addColorStop(0.62, withAlpha(color, 0.11));
    glow.addColorStop(1, withAlpha(color, 0));
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, SPRITE_PX, SPRITE_PX);
  }
  sprites.set(color, sprite);
  return sprite;
}

/** (x, y) merkezli, çekirdeği `radius` olan ışık. `power` 0–1: sönükten tam parlağa. */
export function drawGlow(ctx: CanvasRenderingContext2D, x: number, y: number, radius: number, color: string, power = 1): void {
  if (power <= 0) return;
  const half = radius / CORE;
  ctx.globalAlpha = Math.min(1, power);
  ctx.drawImage(glowSprite(color), x - half, y - half, half * 2, half * 2);
  ctx.globalAlpha = 1;
}

/**
 * DOM'daki neon yüzey (telefon tuşu, TV tabelası): gölgesiz, tek boyamalık.
 * `lit` yanarken içi renkle dolar, sönükken yalnız ince çerçeve kalır.
 */
export function neonSurface(color: string, lit: boolean): CSSProperties {
  return {
    borderColor: withAlpha(color, lit ? 1 : 0.45),
    color: lit ? "#0b0b11" : color,
    background: lit
      ? `radial-gradient(circle at 50% 38%, #ffffff 0%, ${color} 46%, ${withAlpha(color, 0.82)} 100%)`
      : `radial-gradient(circle at 50% 38%, ${withAlpha(color, 0.16)} 0%, ${withAlpha(color, 0.04)} 70%)`,
  };
}
