import type { TrayGlass } from "../../lib/tray";

/**
 * Tepsiye konan içecekler (`public/tray/<ad>.webp`, kaynak:
 * `scripts/blender/bardak_isle.py`; hepsi alkolsüz). TV ve telefon aynı görselleri kullanır:
 * telefonda seçilen bardak TV'de tepsiye inen bardaktır.
 */
export interface TrayDrink {
  url: string;
  /** Tepsideki boyu (sahne birimi; 1 birim ≈ 10 cm). */
  size: number;
  /** Döküldüğünde sıçrayan damlaların rengi (görseldeki içecek). */
  color: string;
  steam: boolean;
}

const drink = (name: string, size: number, color: string, steam = false): TrayDrink => ({ url: `/tray/${name}.webp`, size, color, steam });

const DRINKS: Record<TrayGlass, readonly TrayDrink[]> = {
  light: [drink("cay", 1.0, "#c8201a", true), drink("kahve", 0.78, "#8a5a2c", true), drink("limonata", 1.0, "#ecd36a")],
  heavy: [drink("milkshake", 1.75, "#f2a6bd"), drink("smoothie", 1.85, "#f0a020"), drink("cikolata", 1.4, "#5a3018", true)],
};

/** `slot` numaralı yere konacak içecek (0'dan başlar = tepsideki bardak sayısı). */
export function trayDrink(slot: number, glass: TrayGlass): TrayDrink {
  return DRINKS[glass][slot % 3];
}
