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
  tombala: lazy(() => import("./tombala/PlayerTombalaController").then((m) => ({ default: m.PlayerTombalaController }))),
  slice: lazy(() => import("./slice/PlayerSliceController").then((m) => ({ default: m.PlayerSliceController }))),
  slingshot: lazy(() => import("./slingshot/PlayerSlingshotController").then((m) => ({ default: m.PlayerSlingshotController }))),
};
