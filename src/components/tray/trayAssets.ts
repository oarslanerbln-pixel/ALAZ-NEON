import type { TrayGlass } from "../../lib/tray";
import { TRAY_LAYERS as layers } from "./trayLayers";

/**
 * SON BARDAK sahnesinin önceden çizilmiş parçaları (Blender; kaynak
 * `scripts/blender/tepsi_sahne.py` → `katman`, çıktı `public/tray/`). Yalnız
 * TV indirir. Konumlar `trayLayers.ts`'ten gelir, çizimle birlikte üretilir.
 */
export const STAGE_WIDTH = layers.width;
export const STAGE_HEIGHT = layers.height;
/** Tepsinin dönme merkezi (px). */
export const STAGE_PIVOT = layers.pivot as [number, number];
/** Garson karesinin sahnedeki kutusu: sol, üst, sağ, alt (px). */
export const WAITER_BOX = layers.waiter as [number, number, number, number];
/** Garson bu eğimler (derece) için çizildi: -8…8, birer derece. */
export const MAX_TILT = 8;

export const TOPPLE_VIDEO = "/tray/devril.mp4";
export const LOUNGE_IMAGE = "/tray/mekan.webp";

export function waiterAsset(tilt: number): string {
  return `/tray/garson${tilt < 0 ? "m" : "p"}${Math.abs(tilt)}.webp`;
}

export function glassAsset(slot: number, glass: TrayGlass): string {
  return `/tray/bardak-${slot}-${glass}.webp`;
}

export interface PlacedGlass {
  slot: number;
  glass: TrayGlass;
  box: [number, number, number, number];
  base: [number, number];
  depth: number;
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
      return { slot, glass, box: s[glass] as PlacedGlass["box"], base: s.base as [number, number], depth: s.depth };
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

export function preloadTrayAssets(): void {
  trayImage(LOUNGE_IMAGE);
  for (let tilt = -MAX_TILT; tilt <= MAX_TILT; tilt++) trayImage(waiterAsset(tilt));
  layers.slots.forEach((_, slot) => {
    trayImage(glassAsset(slot, "light"));
    trayImage(glassAsset(slot, "heavy"));
  });
}
