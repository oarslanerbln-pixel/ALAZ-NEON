import { useState } from "react";

import { dessertImage } from "../../lib/slice";

/**
 * Tabaktaki dilim. Görsel yüklenemezse (dosya eksik, bağlantı koptu) yerine
 * sade bir tabak çizilir: yerleşim bozulmaz, kırık resim simgesi görünmez.
 */
export function DessertImage({ dessert, className = "" }: { dessert: number; className?: string }) {
  const [failedSrc, setFailedSrc] = useState("");
  const src = dessertImage(dessert);
  if (failedSrc === src) {
    return (
      <span className={`flex items-end justify-center ${className}`} aria-hidden="true">
        <span className="relative block aspect-[5/2] w-[86%] rounded-[50%] bg-ink">
          <span className="absolute inset-[14%] rounded-[50%] border-2 border-ink-2/40" />
        </span>
      </span>
    );
  }
  return (
    <img
      src={src}
      alt=""
      draggable={false}
      decoding="async"
      onError={() => setFailedSrc(src)}
      className={`object-contain object-bottom ${className}`}
    />
  );
}

/** Arka plan görseli; yüklenemezse düz zemin kalır. */
function Backdrop({ src, className }: { src: string; className: string }) {
  const [failed, setFailed] = useState(false);
  if (failed) return null;
  return <img src={src} alt="" decoding="async" draggable={false} onError={() => setFailed(true)} className={className} />;
}

/** TV: pastane vitrini. Mermer tezgâh görselin alt yarısında, tabaklar onun üstüne dizilir. */
export function ShowcaseBackdrop({ dimmed = false }: { dimmed?: boolean }) {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden bg-bg" aria-hidden="true">
      <Backdrop src="/dilim/vitrin.webp" className="h-full w-full object-cover" />
      {/* Üst çubuk ve başlık okunsun diye yalnız üst kenar koyulaşır. */}
      <div className="absolute inset-x-0 top-0 h-80 bg-gradient-to-b from-bg/85 to-transparent" />
      {dimmed && <div className="absolute inset-0 bg-bg/75" />}
    </div>
  );
}

/** Telefon: aynı pastane, yazının oturduğu alan koyulaşır. */
export function PhoneBackdrop() {
  return (
    <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-bg" aria-hidden="true">
      <Backdrop src="/dilim/telefon.webp" className="h-full w-full object-cover" />
      <div className="absolute inset-0 bg-gradient-to-b from-bg/70 via-bg/80 to-bg" />
    </div>
  );
}
