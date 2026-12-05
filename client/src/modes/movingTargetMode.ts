import { MISS_PENALTY, ROUND_SECONDS } from "../constants/fps";
import type { GameMode } from "../types/fpsGame";
import { createStrafeMotion, type StrafeConfig } from "../utils/targetMotion";

/** Mức Normal: bóng chạy 18-30°/giây (khoảng 4-7 m/s ở khoảng cách 14 m), đổi hướng sau 0.5-1.4 giây. */
export const MOVING_TARGET_CONFIG: StrafeConfig = {
    yawLimit: 45,
    pitchMin: 0,
    pitchMax: 14,
    minSpeed: 18,
    maxSpeed: 30,
    minTurnSec: 0.5,
    maxTurnSec: 1.4,
    minSeparation: 15,
};

/** Bắn trúng bóng đang chạy khó hơn bóng đứng yên nên điểm mỗi phát cao hơn. */
export const MOVING_HIT_SCORE = 150;

const motion = createStrafeMotion(MOVING_TARGET_CONFIG);

export const MOVING_TARGET_MODE: GameMode = {
    id: "moving-target",
    name: "Moving Target",
    description: "Hit the moving target as it strafes left and right.",
    roundSeconds: ROUND_SECONDS,
    bestScoreKey: "fps-best-score-moving",
    showFlickStat: false,
    motion,
    nextTargetPosition: (previous) => motion.toPosition(motion.spawn(previous)),
    scoreShot: (shot) => (shot.hit ? MOVING_HIT_SCORE : -MISS_PENALTY),
};
