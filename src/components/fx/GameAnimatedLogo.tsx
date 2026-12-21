import type { ReactElement } from "react";
import type { GameType } from "../../types/database";

interface GameAnimatedLogoProps {
  game: GameType;
  size?: "sm" | "md" | "lg" | "xl" | "watermark";
  className?: string;
  /** Eski API uyumluluğu için duruyor; amblemler artık parlama çizmiyor. */
  glow?: boolean;
}

const SIZE_MAP = {
  sm: "w-8 h-8",
  md: "w-14 h-14",
  lg: "w-20 h-20",
  xl: "w-28 h-28",
  watermark: "w-80 h-80",
};

/**
 * HENGAME oyun modları için sade, tek renkli (vurgu rengi) amblem sistemi.
 * Düz SVG; sürekli animasyon ve parlama yok.
 */
export function GameAnimatedLogo({
  game,
  size = "lg",
  className = "",
}: GameAnimatedLogoProps) {
  const sizeClass = SIZE_MAP[size];

  return (
    <div
      className={`relative flex items-center justify-center shrink-0 select-none ${sizeClass} ${className}`}
    >
      {renderGameEmblem(game)}
    </div>
  );
}

/** Dönüş tipi açık: amblemi olmayan yeni oyun derleme hatası verir, boş kutu çizmez. */
function renderGameEmblem(game: GameType): ReactElement {
  switch (game) {
    case "scattegories":
      return <ArenaLogo />;
    case "quiz":
      return <QuizLogo />;
    case "bomb":
      return <BombLogo />;
    case "race":
      return <NovaLogo />;
    case "tray":
      return <TrayLogo />;
    case "slice":
      return <SliceLogo />;
    case "count":
      return <CountLogo />;
    case "memory":
      return <MemoryLogo />;
    case "odd":
      return <OddLogo />;
    case "slingshot":
      return <SlingshotLogo />;
  }
}

/* ─────────────────────────────────────────────────────────────
   1. HENGAME ARENA (Kelime Arenası) - Alev
   ───────────────────────────────────────────────────────────── */
function ArenaLogo() {
  return (
    <svg viewBox="0 0 100 100" className="w-full h-full overflow-visible text-accent">
      <circle
        cx="50"
        cy="50"
        r="44"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeDasharray="6 8"
        strokeOpacity="0.5"
      />
      <path
        d="M50 16 C53 28, 66 32, 66 48 C66 62, 58 72, 50 78 C42 72, 34 62, 34 48 C34 32, 47 28, 50 16 Z"
        fill="currentColor"
      />
      <path
        d="M50 36 C52 44, 60 48, 60 58 C60 66, 55 72, 50 75 C45 72, 40 66, 40 58 C40 48, 48 44, 50 36 Z"
        fill="#ffffff"
        fillOpacity="0.9"
      />
    </svg>
  );
}

/* ─────────────────────────────────────────────────────────────
   2. HENGAME QUIZ - Ampul
   ───────────────────────────────────────────────────────────── */
function QuizLogo() {
  return (
    <svg viewBox="0 0 100 100" className="w-full h-full overflow-visible text-accent">
      <circle
        cx="50"
        cy="50"
        r="42"
        fill="none"
        stroke="currentColor"
        strokeWidth="1"
        strokeDasharray="4 10"
        strokeOpacity="0.4"
      />

      {/* Ampul gövdesi */}
      <path
        d="M50 18 C37 18 28 27 28 40 C28 49 34 56 37 62 L63 62 C66 56 72 49 72 40 C72 27 63 18 50 18 Z"
        fill="currentColor"
        fillOpacity="0.2"
        stroke="currentColor"
        strokeWidth="2.5"
      />

      {/* Filament */}
      <path
        d="M42 45 Q46 32 50 45 Q54 58 58 45"
        fill="none"
        stroke="#ffffff"
        strokeWidth="2.5"
        strokeLinecap="round"
      />

      {/* Ampul dibi */}
      <rect x="42" y="66" width="16" height="4" rx="2" fill="currentColor" />
      <rect x="44" y="72" width="12" height="4" rx="2" fill="currentColor" fillOpacity="0.7" />
      <ellipse cx="50" cy="78" rx="4" ry="2" fill="currentColor" fillOpacity="0.5" />
    </svg>
  );
}

/* ─────────────────────────────────────────────────────────────
   3. HENGAME BOMB - Bomba & fitil
   ───────────────────────────────────────────────────────────── */
function BombLogo() {
  return (
    <svg viewBox="0 0 100 100" className="w-full h-full overflow-visible text-accent">
      {/* Bomba gövdesi */}
      <circle
        cx="46"
        cy="56"
        r="32"
        fill="#1f2937"
        stroke="currentColor"
        strokeWidth="2.5"
      />

      {/* Bomba başlığı */}
      <rect
        x="54"
        y="24"
        width="12"
        height="8"
        rx="1.5"
        fill="#4b5563"
        stroke="currentColor"
        strokeWidth="1"
        transform="rotate(35 60 28)"
      />

      {/* Fitil */}
      <path
        d="M62 25 Q70 16 80 18 T88 28"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      <circle cx="88" cy="28" r="4" fill="currentColor" />

      <text
        x="46"
        y="63"
        textAnchor="middle"
        fill="currentColor"
        fontSize="20"
        fontWeight="900"
        fontFamily="monospace"
        className="tabular-nums"
      >
        !
      </text>
    </svg>
  );
}

/* ─────────────────────────────────────────────────────────────
   4. HENGAME NOVA - Çember tahta, dört takım biçimi, yıldız
   ───────────────────────────────────────────────────────────── */
function NovaLogo() {
  return (
    <svg viewBox="0 0 100 100" className="w-full h-full overflow-visible text-accent" fill="currentColor">
      <circle cx="50" cy="50" r="38" fill="none" stroke="currentColor" strokeWidth="2.5" strokeOpacity="0.45" />
      <polygon points="50,3 60,20 40,20" />
      <rect x="80" y="42" width="16" height="16" rx="2" />
      <circle cx="50" cy="88" r="9" />
      <polygon points="12,39 22,50 12,61 2,50" />
      <path d="M50 32 L55 45 L68 50 L55 55 L50 68 L45 55 L32 50 L45 45 Z" fill="#ffffff" />
    </svg>
  );
}

/* ─────────────────────────────────────────────────────────────
   5. SON BARDAK - Eğilen tepside iki bardak
   ───────────────────────────────────────────────────────────── */
function TrayLogo() {
  return (
    <svg viewBox="0 0 100 100" className="w-full h-full overflow-visible text-accent" fill="currentColor">
      <g transform="rotate(-9 50 70)">
        <rect x="6" y="68" width="88" height="8" rx="4" />
        <path d="M24 66 L20 34 H42 L38 66 Z" fill="#ffffff" />
        <path d="M54 66 L50 18 H78 L74 66 Z" fillOpacity="0.55" />
      </g>
      <path d="M50 78 V92 M36 92 H64" stroke="currentColor" strokeWidth="6" strokeLinecap="round" fill="none" />
    </svg>
  );
}

/* ─────────────────────────────────────────────────────────────
   SON DİLİM - Tabakta tek dilim
   ───────────────────────────────────────────────────────────── */
function SliceLogo() {
  return (
    <svg viewBox="0 0 100 100" className="w-full h-full overflow-visible text-accent" fill="currentColor">
      <ellipse cx="50" cy="80" rx="44" ry="9" fillOpacity="0.55" />
      <path d="M14 74 L80 74 L80 40 Z" />
      <path d="M14 74 L80 40 L80 30 Z" fill="#ffffff" />
      <circle cx="74" cy="24" r="7" fill="#ffffff" />
    </svg>
  );
}

/* ─────────────────────────────────────────────────────────────
   KAÇ IŞIK? - Dağınık ışıklar
   ───────────────────────────────────────────────────────────── */
function CountLogo() {
  return (
    <svg viewBox="0 0 100 100" className="w-full h-full overflow-visible text-accent" fill="currentColor">
      <circle cx="26" cy="30" r="9" />
      <circle cx="62" cy="20" r="6" fill="#ffffff" />
      <circle cx="80" cy="48" r="10" fillOpacity="0.55" />
      <circle cx="44" cy="56" r="7" fill="#ffffff" />
      <circle cx="20" cy="74" r="6" fillOpacity="0.55" />
      <circle cx="66" cy="80" r="9" />
    </svg>
  );
}

/* ─────────────────────────────────────────────────────────────
   AKLINDA TUT - Dört ışık, biri yanıyor
   ───────────────────────────────────────────────────────────── */
function MemoryLogo() {
  return (
    <svg viewBox="0 0 100 100" className="w-full h-full overflow-visible text-accent" fill="currentColor">
      <rect x="10" y="10" width="36" height="36" rx="10" fill="#ffffff" />
      <rect x="54" y="10" width="36" height="36" rx="10" fillOpacity="0.4" />
      <rect x="10" y="54" width="36" height="36" rx="10" fillOpacity="0.4" />
      <rect x="54" y="54" width="36" height="36" rx="10" />
    </svg>
  );
}

/* ─────────────────────────────────────────────────────────────
   FARKLI OLAN - Biri başka yöne bakan oklar
   ───────────────────────────────────────────────────────────── */
function OddLogo() {
  return (
    <svg viewBox="0 0 100 100" className="w-full h-full overflow-visible text-accent" fill="none" stroke="currentColor" strokeWidth="9" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 34 L26 18 L40 34" strokeOpacity="0.55" />
      <path d="M60 34 L74 18 L88 34" strokeOpacity="0.55" />
      <path d="M12 66 L26 82 L40 66" stroke="#ffffff" />
      <path d="M60 82 L74 66 L88 82" strokeOpacity="0.55" />
    </svg>
  );
}

/* ─────────────────────────────────────────────────────────────
   6. YÖRÜNGE SAPANI - Sapan
   ───────────────────────────────────────────────────────────── */
function SlingshotLogo() {
  return (
    <svg viewBox="0 0 100 100" className="w-full h-full overflow-visible text-accent" fill="none" stroke="currentColor" strokeLinecap="round">
      <path d="M50 90 V58 M50 58 C32 52 26 38 26 18 M50 58 C68 52 74 38 74 18" strokeWidth="8" />
      <path d="M26 22 Q50 46 74 22" strokeWidth="3" strokeOpacity="0.6" />
      <circle cx="50" cy="32" r="8" fill="#ffffff" stroke="none" />
    </svg>
  );
}
