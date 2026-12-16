import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";

import { TOPPLE_VIDEO } from "../../../components/tray/trayAssets";
import { SoundManager, sounds } from "../../../lib/audio";
import { DURATION, EASE } from "../../../lib/motion";

/** Son bardak iner ve tepsi sarsılır; sonra videoya kesilir (ms). */
const CUT_MS = 900;
/** Sonuç yazısı, dökülme bittiğinde gelir (ms). */
const RESULT_MS = CUT_MS + 2300;
/** Devrilme gösteriminin tamamı; oyun akışı bunu bekler, videoyu değil. */
export const TOPPLE_TOTAL_MS = 7200;

type Step = "idle" | "video" | "result";

interface ToppleSceneProps {
  active: boolean;
  title: string;
  lost: string | null;
  keep: string;
}

/**
 * Devrilme: tam ekran, gerçek fizikle önceden çizilmiş video ve sonuç yazısı.
 * Oyun boyunca DOM'da bekler ki video ilk devrilmede hazır olsun; açılmazsa
 * garsonun canlı sahnesi görünür kalır, yazı yine gelir.
 */
export function ToppleScene({ active, title, lost, keep }: ToppleSceneProps) {
  const [step, setStep] = useState<Step>("idle");
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (!active) return;
    const video = videoRef.current;
    const cut = setTimeout(() => {
      SoundManager.getInstance().playSFX(sounds.BURN, 0.8);
      if (!video) return;
      video.currentTime = 0;
      video.play().then(
        () => setStep((s) => (s === "idle" ? "video" : s)),
        () => undefined,
      );
    }, CUT_MS);
    const result = setTimeout(() => setStep("result"), RESULT_MS);
    return () => {
      clearTimeout(cut);
      clearTimeout(result);
      video?.pause();
      setStep("idle");
    };
  }, [active]);

  return (
    <>
      <video
        ref={videoRef}
        src={TOPPLE_VIDEO}
        muted
        playsInline
        preload="auto"
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 z-30 h-full w-full object-cover ${active && step !== "idle" ? "opacity-100" : "opacity-0"}`}
      />
      {active && step === "result" && (
        <motion.div
          data-testid="tray-toppled"
          className="absolute inset-x-0 top-6 z-40 flex justify-center px-24"
          initial={{ opacity: 0, y: -24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: DURATION.slow, ease: EASE.out }}
        >
          <div className="surface rounded-3xl px-12 py-5 text-center">
            <h2 className="text-6xl font-extrabold text-accent">{title}</h2>
            <p className="mt-3 text-3xl text-ink-2">
              {lost && <span className="font-semibold text-ink">{lost} · </span>}
              {keep}
            </p>
          </div>
        </motion.div>
      )}
    </>
  );
}
