import { lazy, type ComponentType } from "react";

import type { RoutedGame } from "../../lib/gameRouting";
import type { Player, Room } from "../../types/database";

/** PlayerGame'in her oyun kumandasına verdiği ortak prop seti. */
export interface PlayerGameProps {
  room: Room;
  player: Player;
}

/**
 * Mod → oyuncu kumandası. Host tarafındaki HOST_GAME_DISPLAYS ile aynı
 * anahtar kümesi; eksik mod derleme hatası verir.
 */
export const PLAYER_GAME_CONTROLLERS: Record<RoutedGame, ComponentType<PlayerGameProps>> = {
  quiz: lazy(() => import("./quiz/PlayerQuizController").then((m) => ({ default: m.PlayerQuizController }))),
  bomb: lazy(() => import("./bomb/PlayerBombController").then((m) => ({ default: m.PlayerBombController }))),
  race: lazy(() => import("./race/PlayerRaceController").then((m) => ({ default: m.PlayerRaceController }))),
  tray: lazy(() => import("./tray/PlayerTrayController").then((m) => ({ default: m.PlayerTrayController }))),
  slice: lazy(() => import("./slice/PlayerSliceController").then((m) => ({ default: m.PlayerSliceController }))),
  count: lazy(() => import("./count/PlayerCountController").then((m) => ({ default: m.PlayerCountController }))),
  memory: lazy(() => import("./memory/PlayerMemoryController").then((m) => ({ default: m.PlayerMemoryController }))),
  odd: lazy(() => import("./odd/PlayerOddController").then((m) => ({ default: m.PlayerOddController }))),
  slingshot: lazy(() => import("./slingshot/PlayerSlingshotController").then((m) => ({ default: m.PlayerSlingshotController }))),
};
