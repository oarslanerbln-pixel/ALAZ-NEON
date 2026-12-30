import { NEON, NEON_TONES } from "../neon/neonArt";

/**
 * KAÇ IŞIK? sahnesinin ölçüleri (TV tuvali 1920×1080; tur şeridinin altı,
 * puan tablosunun solu). Işıkların yerleşimi en/boy oranına bağlıdır: gösterim
 * ve açılıştaki küçük tekrar aynı oranı kullanır ki ışıklar aynı yerde yansın.
 */
export const STAGE_WIDTH = 1300;
export const STAGE_HEIGHT = 696;
export const STAGE_ASPECT = STAGE_WIDTH / STAGE_HEIGHT;
/** Tur şeridinin altında sahnenin başladığı yer. */
export const STAGE_TOP = 184;

/** Açılıştaki tekrar: sahnenin küçültülmüş hâli ve çerçeve payı. Kalan en, 260 px'lik iki haneye tam yeter. */
export const REPLAY_SCALE = 0.66;
export const REPLAY_PAD = 20;
export const REPLAY_WIDTH = Math.round(STAGE_WIDTH * REPLAY_SCALE) + REPLAY_PAD * 2;
export const REPLAY_HEIGHT = Math.round(STAGE_HEIGHT * REPLAY_SCALE) + REPLAY_PAD * 2;

/** Tahmin kartlarının alt şeridi. Sayım sürerken boş kalmasın diye ışıklar ve sayı ortada durur, sonra yukarı kayar. */
export const GUESS_ROW_HEIGHT = STAGE_HEIGHT - REPLAY_HEIGHT - 20;
export const COUNTING_OFFSET = Math.round((STAGE_HEIGHT - REPLAY_HEIGHT) / 2);

export const TONE_COUNT = NEON_TONES.length;
export const toneColor = (index: number): string => NEON[NEON_TONES[index % NEON_TONES.length]];
