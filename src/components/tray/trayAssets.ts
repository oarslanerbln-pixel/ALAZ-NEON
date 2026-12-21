import type { TrayGlass } from "../../lib/tray";
import { trayDrink } from "./trayDrinks";
import { TRAY_LAYERS as layers } from "./trayLayers";
import { sceneImage, type TrayScene } from "./trayScenes";

/**
 * SON BARDAK TV sahnesinin önceden çizilmiş parçaları (garson: Blender,
 * `scripts/blender/tepsi_sahne.py` → `katman`). Konumlar `trayLayers.ts`'ten
 * gelir, çizimle birlikte üretilir. Telefon yalnız `trayDrinks`'i kullanır.
 */
export const STAGE_WIDTH = layers.width;
export const STAGE_HEIGHT = layers.height;
/** Tepsinin dönme merkezi (px). */
export const STAGE_PIVOT = layers.pivot as [number, number];
/** Garson karesinin sahnedeki kutusu: sol, üst, sağ, alt (px). */
export const WAITER_BOX = layers.waiter as [number, number, number, number];
/** Oyun sırasında tepsi en çok bu kadar sallanır (derece). */
export const MAX_TILT = 8;

/** Garsonun çizilmiş eğimleri: -8…8 birer, devrilmede 32'ye kadar ikişer derece. */
const TILTS: readonly number[] = [...Array.from({ length: 2 * MAX_TILT + 1 }, (_, i) => i - MAX_TILT), ...layers.tips];

/** Eğime en yakın iki kare ve ikincinin payı (0–1). */
export function waiterFrames(tilt: number): { low: number; high: number; mix: number } {
  const last = TILTS.length - 1;
  const t = Math.max(TILTS[0], Math.min(TILTS[last], tilt));
  const next = TILTS.findIndex((v) => v >= t);
  if (TILTS[next] === t) return { low: t, high: t, mix: 0 };
  const [low, high] = [TILTS[next - 1], TILTS[next]];
  return { low, high, mix: (t - low) / (high - low) };
}

export function waiterAsset(tilt: number): string {
  return `/tray/garson${tilt < 0 ? "m" : "p"}${Math.abs(tilt)}.webp`;
}

export interface PlacedGlass {
  slot: number;
  url: string;
  steam: boolean;
  /** Tepsiye değdiği nokta ve boyu (px). */
  base: [number, number];
  height: number;
  color: string;
}

/**
 * Bardakların tepsideki yeri, arkadan öne. Yer sayısından fazlası çizilmez:
 * on beşten çok bardak yalnız herkes hep hafif koyarsa olur.
 */
export function placeGlasses(glasses: readonly TrayGlass[]): PlacedGlass[] {
  return glasses
    .slice(0, layers.slots.length)
    .map((glass, slot) => {
      const s = layers.slots[slot];
      const drink = trayDrink(slot, glass);
      return {
        slot,
        url: drink.url,
        steam: drink.steam,
        base: s.base as [number, number],
        height: drink.size * s.unit,
        color: drink.color,
        depth: s.depth,
      };
    })
    .sort((a, b) => b.depth - a.depth);
}

const cache = new Map<string, HTMLImageElement>();

/** Görseli bir kez ister; hazır değilse `complete` false döner ve çizim onu atlar. */
export function trayImage(url: string): HTMLImageElement {
  let img = cache.get(url);
  if (!img) {
    img = new Image();
    img.decoding = "async";
    img.src = url;
    cache.set(url, img);
  }
  return img;
}

export function preloadTrayAssets(scene: TrayScene): void {
  trayImage(sceneImage(scene));
  for (const tilt of TILTS) trayImage(waiterAsset(tilt));
  for (let slot = 0; slot < 3; slot++) {
    trayImage(trayDrink(slot, "light").url);
    trayImage(trayDrink(slot, "heavy").url);
  }
}
