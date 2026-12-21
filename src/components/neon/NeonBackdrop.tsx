/** Neon oyunların sahnesi: koyu, durağan zemin ve belli belirsiz bir ızgara. */
export function NeonBackdrop({ dimmed = false, className = "absolute inset-0" }: { dimmed?: boolean; className?: string }) {
  return (
    <div
      aria-hidden
      className={`pointer-events-none ${className}`}
      style={{ background: "radial-gradient(120% 90% at 50% 16%, #1b1b2c 0%, #0e0e16 55%, #08080c 100%)" }}
    >
      <div
        className="absolute inset-0"
        style={{
          backgroundImage:
            "linear-gradient(rgba(255,255,255,.035) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.035) 1px, transparent 1px)",
          backgroundSize: "96px 96px",
          opacity: dimmed ? 0.4 : 1,
        }}
      />
    </div>
  );
}
