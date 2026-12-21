/**
 * SON BARDAK mekânları: TV arka planı, telefon arka planı ve ayar
 * penceresindeki küçük görsel (`scripts/blender/mekan_isle.py`, kaynak:
 * Google Flow). Hiçbirinde alkol yok. Mekân oyun başlarken seçilir
 * (`rooms.tray_scene`).
 */
export const TRAY_SCENES = ["cati", "cay", "tatli", "otel"] as const;
export type TrayScene = (typeof TRAY_SCENES)[number];
export const DEFAULT_TRAY_SCENE: TrayScene = "cati";

export function isTrayScene(value: unknown): value is TrayScene {
  return typeof value === "string" && (TRAY_SCENES as readonly string[]).includes(value);
}

export function sceneOf(value: unknown): TrayScene {
  return isTrayScene(value) ? value : DEFAULT_TRAY_SCENE;
}

export const sceneImage = (scene: TrayScene) => `/tray/mekan-${scene}.webp`;
export const scenePhoneImage = (scene: TrayScene) => `/tray/telefon-${scene}.webp`;
export const sceneThumb = (scene: TrayScene) => `/tray/mekan-${scene}-kucuk.webp`;

/**
 * Garson tek ışıkla çizildi; mekânın ışığına yaklaşsın diye tuvale hafif bir
 * renk süzgeci (GPU'da, kare başına maliyeti yok).
 */
export const SCENE_WAITER_FILTER: Record<TrayScene, string> = {
  cati: "brightness(0.94) saturate(1.04) hue-rotate(-6deg)",
  cay: "sepia(0.14) saturate(1.1) brightness(0.98)",
  tatli: "brightness(1.05) saturate(0.96)",
  otel: "brightness(1.04) sepia(0.08)",
};
