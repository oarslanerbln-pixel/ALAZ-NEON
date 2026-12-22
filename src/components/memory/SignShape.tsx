import { memorySign } from "./memoryArt";

interface Props {
  pad: number;
  /**
   * `dim`: sönük tabela (ince çerçeve). `lit`: yanan tabela (dolu, kendi tonunda).
   * `solid`: yazı rengiyle dolu (parlak zeminin üstünde, bkz. `neonSurface`).
   */
  mode: "dim" | "lit" | "solid";
  className?: string;
}

/** Tabelanın şekli: tuvalsiz, düz SVG (telefon tuşları, yuvalar, küçük simgeler). */
export function SignShape({ pad, mode, className = "" }: Props) {
  const sign = memorySign(pad);
  return (
    <svg viewBox="0 0 100 100" className={className} aria-hidden="true">
      {mode === "dim" && (
        <path d={sign.path} fill={sign.color} fillOpacity={0.1} stroke={sign.color} strokeOpacity={0.7} strokeWidth={3.5} strokeLinejoin="round" />
      )}
      {mode === "lit" && <path d={sign.path} fill={sign.color} stroke="#ffffff" strokeOpacity={0.9} strokeWidth={3} strokeLinejoin="round" />}
      {mode === "solid" && <path d={sign.path} fill="currentColor" stroke="currentColor" strokeWidth={3} strokeLinejoin="round" />}
    </svg>
  );
}
