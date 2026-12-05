import type { GameMode } from "../types/fpsGame";
import { CLICK_TARGET_MODE } from "./clickTargetMode";
import { FLICK_MODE } from "./flickMode";
import { MOVING_TARGET_MODE } from "./movingTargetMode";

export const GAME_MODES: readonly GameMode[] = [CLICK_TARGET_MODE, FLICK_MODE, MOVING_TARGET_MODE];

/** id không hợp lệ (dữ liệu cũ/hỏng) thì dùng chế độ mặc định. */
export function getModeById(id: string | null): GameMode {
    return GAME_MODES.find((mode) => mode.id === id) ?? CLICK_TARGET_MODE;
}
