import { lazy, type ComponentType, type LazyExoticComponent } from "react";

import type { RoutedGame } from "../../lib/gameRouting";
import type { Player, Room } from "../../types/database";

/** HostDisplay'in her oyun ekranına verdiği ortak prop seti. */
export interface HostGameProps {
  room: Room;
  players: Player[];
  updateRoomStatus: (status: Room["status"], extra?: Partial<Room>) => Promise<void>;
  updatePlayerScore: (playerId: string, totalScore: number) => Promise<void>;
}

type Loader = () => Promise<{ default: ComponentType<HostGameProps> }>;

/**
 * Mod → host ekranı yükleyicisi. `Record<RoutedGame, …>` olduğu için
 * GameType'a eklenen bir modun ekranı burada yoksa derleme kırılır.
 */
const HOST_GAME_LOADERS: Record<RoutedGame, Loader> = {
  quiz: () => import("./quiz/HostQuizDisplay").then((m) => ({ default: m.HostQuizDisplay })),
  bomb: () => import("./bomb/HostBombDisplay").then((m) => ({ default: m.HostBombDisplay })),
  race: () => import("./race/HostRaceDisplay").then((m) => ({ default: m.HostRaceDisplay })),
  tray: () => import("./tray/HostTrayDisplay").then((m) => ({ default: m.HostTrayDisplay })),
  slice: () => import("./slice/HostSliceDisplay").then((m) => ({ default: m.HostSliceDisplay })),
  count: () => import("./count/HostCountDisplay").then((m) => ({ default: m.HostCountDisplay })),
  memory: () => import("./memory/HostMemoryDisplay").then((m) => ({ default: m.HostMemoryDisplay })),
  odd: () => import("./odd/HostOddDisplay").then((m) => ({ default: m.HostOddDisplay })),
  slingshot: () => import("./slingshot/HostSlingshotDisplay").then((m) => ({ default: m.HostSlingshotDisplay })),
};

/**
 * Ekranlar tembel yükleniyor, böylece TV'nin ilk açılışı hafif kalıyor.
 * Yayın sonrası eski chunk'ın 404 vermesi main.tsx'teki
 * `vite:preloadError` dinleyicisiyle karşılanıyor.
 */
export const HOST_GAME_DISPLAYS = Object.fromEntries(
  Object.entries(HOST_GAME_LOADERS).map(([game, load]) => [game, lazy(load)]),
) as Record<RoutedGame, LazyExoticComponent<ComponentType<HostGameProps>>>;

/**
 * TV boştayken tüm oyun ekranlarını önceden indirir. Oyun değişiminde
 * bekleme olmuyor ve gece boyunca açık kalan sekme, gece yarısı bir yayın
 * sonrası artık var olmayan bir chunk'ı istemek zorunda kalmıyor. Yalnızca
 * host'ta: misafir telefonunun mobil verisini harcamaya değmez.
 */
export function preloadHostGameDisplays() {
  for (const load of Object.values(HOST_GAME_LOADERS)) {
    load().catch(() => {
      // Asıl yükleme sırasında tekrar denenir; burada sessiz geçiyoruz.
    });
  }
}
