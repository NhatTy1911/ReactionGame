import { FPS_BEST_SCORE_KEY, MISS_PENALTY, ROUND_SECONDS, SCORE_PER_HIT } from "../constants/fps";
import type { GameMode } from "../types/fpsGame";
import { getRandomTargetPosition } from "../utils/targetUtils";

/** Một quả bóng gần tâm, bắn trúng thì nó nhảy sang chỗ khác. Dùng lại khoá điểm cao cũ. */
export const CLICK_TARGET_MODE: GameMode = {
    id: "click-target",
    name: "Click Target",
    description: "Hit as many targets as you can.",
    roundSeconds: ROUND_SECONDS,
    showFlickStat: true,
    bestScoreKey: FPS_BEST_SCORE_KEY,
    nextTargetPosition: (previous) => getRandomTargetPosition(previous),
    scoreShot: (shot) => (shot.hit ? SCORE_PER_HIT : -MISS_PENALTY),
};
