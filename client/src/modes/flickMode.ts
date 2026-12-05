import { MISS_PENALTY, ROUND_SECONDS, SCORE_PER_HIT } from "../constants/fps";
import type { GameMode } from "../types/fpsGame";
import { getRandomTargetPosition, type TargetZone } from "../utils/targetUtils";

/** Bóng vẫn ở phía trước người chơi nhưng rải rộng hơn, và luôn cách bóng vừa bắn ít nhất 40°. */
export const FLICK_ZONE: TargetZone = {
    yawLimit: 50,
    pitchMin: -2,
    pitchMax: 16,
    minSeparation: 40,
};

/** Bắn trúng trong thời gian này (ms) kể từ lúc bóng hiện ra thì có điểm thưởng tốc độ. */
export const SPEED_BONUS_WINDOW_MS = 1000;
export const MAX_SPEED_BONUS = 100;

/** Điểm thưởng tốc độ: tuyến tính từ MAX_SPEED_BONUS (phản ứng 0 ms) xuống 0 (từ SPEED_BONUS_WINDOW_MS trở đi). */
export function speedBonus(reactionMs: number): number {
    const factor = 1 - Math.max(0, reactionMs) / SPEED_BONUS_WINDOW_MS;

    return Math.round(MAX_SPEED_BONUS * Math.max(0, factor));
}

export const FLICK_MODE: GameMode = {
    id: "flick",
    name: "Flick",
    description: "Flick to each target as fast as you can. Faster hits score more.",
    roundSeconds: ROUND_SECONDS,
    showFlickStat: true,
    bestScoreKey: "fps-best-score-flick",
    nextTargetPosition: (previous) => getRandomTargetPosition(previous, Math.random, FLICK_ZONE),
    scoreShot: (shot) => (shot.hit ? SCORE_PER_HIT + speedBonus(shot.reactionMs) : -MISS_PENALTY),
};
