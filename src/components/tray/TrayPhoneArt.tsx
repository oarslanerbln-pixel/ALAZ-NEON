import { motion, useReducedMotion } from "framer-motion";

import type { TrayGlass } from "../../lib/tray";
import { trayDrink } from "./trayDrinks";
import { scenePhoneImage, type TrayScene } from "./trayScenes";

/** Telefon arka planı: oyunun mekânı; yazının oturduğu alt yarı koyulaşır. */
export function SceneBackdrop({ scene }: { scene: TrayScene }) {
  return (
    <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-bg" aria-hidden="true">
      <img src={scenePhoneImage(scene)} alt="" decoding="async" className="h-full w-full object-cover" />
      <div className="absolute inset-0 bg-gradient-to-b from-bg/30 via-bg/60 to-bg" />
    </div>
  );
}

/** Tepsili garson: bekleme ekranlarının karşılayıcısı. */
export function WaiterHero({ className = "h-72" }: { className?: string }) {
  const reduced = useReducedMotion() ?? false;
  return (
    <motion.img
      src="/tray/telefon-garson.webp"
      alt=""
      draggable={false}
      className={`w-auto origin-bottom object-contain ${className}`}
      style={{ maskImage: "linear-gradient(to bottom, black 88%, transparent)" }}
      initial={reduced ? false : { opacity: 0, y: 24, rotate: -3 }}
      animate={{ opacity: 1, y: 0, rotate: [null, 2, -1, 0] }}
      transition={{ duration: 1.4, ease: "easeOut" }}
    />
  );
}

/** Tek içecek; `slot` tepside konacağı yer, TV'deki ile aynı bardak çıkar. */
export function DrinkImage({ slot, glass, className }: { slot: number; glass: TrayGlass; className: string }) {
  return <img src={trayDrink(slot, glass).url} alt="" draggable={false} className={`object-contain object-bottom drop-shadow-lg ${className}`} />;
}

/** Tepsinin o anki hâli: bardaklar konma sırasıyla, son konan yukarıdan iner. */
export function PhoneTray({ glasses, label, empty }: { glasses: readonly TrayGlass[]; label: string; empty: string }) {
  const reduced = useReducedMotion() ?? false;
  // Çok bardakta küçülür; tepsi iki sıradan fazlasını göstermez.
  const unit = glasses.length > 10 ? 30 : glasses.length > 5 ? 38 : 50;
  return (
    <div className="w-full" data-testid="phone-tray" data-glasses={glasses.length}>
      <p className="mb-2 text-center text-sm font-semibold text-ink-2">{glasses.length === 0 ? empty : label}</p>
      <div className="relative mx-auto flex min-h-32 max-w-sm flex-wrap items-end justify-center gap-x-1 px-12 pb-9">
        <img src="/tray/tepsi.webp" alt="" className="absolute bottom-0 left-1/2 w-full -translate-x-1/2 translate-y-[18%]" />
        {glasses.map((glass, slot) => (
          <motion.img
            key={slot}
            src={trayDrink(slot, glass).url}
            alt=""
            className="relative w-auto"
            style={{ height: unit * trayDrink(slot, glass).size }}
            initial={reduced || slot < glasses.length - 1 ? false : { opacity: 0, y: -70 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ type: "spring", stiffness: 320, damping: 18 }}
          />
        ))}
      </div>
    </div>
  );
}
