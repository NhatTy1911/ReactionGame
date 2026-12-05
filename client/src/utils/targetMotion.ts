import type { TargetMotion, TargetMotionState } from "../types/fpsGame";
import {
    angleBetweenTargets,
    targetPositionFromAngles,
    type TargetPosition,
} from "./targetUtils";

export interface StrafeConfig {
    /** Bóng chạy qua lại trong ±yawLimit độ. */
    yawLimit: number;
    pitchMin: number;
    pitchMax: number;
    /** Tốc độ (độ/giây) được chọn ngẫu nhiên trong khoảng này mỗi lần đổi hướng. */
    minSpeed: number;
    maxSpeed: number;
    /** Khoảng thời gian (giây) giữa hai lần đổi hướng, chọn ngẫu nhiên. */
    minTurnSec: number;
    maxTurnSec: number;
    /** Bóng mới xuất hiện cách vị trí bóng vừa bắn ít nhất góc này. */
    minSeparation: number;
}

const MAX_SPAWN_TRIES = 24;

type Random = () => number;

function between(random: Random, min: number, max: number): number {
    return min + random() * (max - min);
}

/**
 * Bóng chạy ngang (trái-phải) ở độ cao cố định, trên mặt cầu quanh mắt người chơi
 * (nên kích thước hiện trên màn hình không đổi). Chạm biên thì bật lại, và thỉnh thoảng
 * đổi hướng ngẫu nhiên kèm đổi tốc độ để không đoán trước được.
 */
export function createStrafeMotion(config: StrafeConfig, random: Random = Math.random): TargetMotion {
    const {
        yawLimit, pitchMin, pitchMax, minSpeed, maxSpeed, minTurnSec, maxTurnSec, minSeparation,
    } = config;

    const newSpeed = () => between(random, minSpeed, maxSpeed);
    const newTurnTime = () => between(random, minTurnSec, maxTurnSec);

    return {
        spawn(previous?: TargetPosition): TargetMotionState {
            let best: TargetMotionState | null = null;
            let bestAngle = -1;

            for (let i = 0; i < MAX_SPAWN_TRIES; i += 1) {
                const candidate: TargetMotionState = {
                    // Cách biên một đoạn để bóng không bật lại ngay khi vừa hiện
                    yawDeg: between(random, -yawLimit * 0.85, yawLimit * 0.85),
                    pitchDeg: between(random, pitchMin, pitchMax),
                    velocityDegPerSec: (random() < 0.5 ? -1 : 1) * newSpeed(),
                    turnInSec: newTurnTime(),
                };

                if (!previous) return candidate;

                const angle = angleBetweenTargets(
                    previous,
                    targetPositionFromAngles(candidate.yawDeg, candidate.pitchDeg),
                );

                if (angle >= minSeparation) return candidate;

                if (angle > bestAngle) {
                    best = candidate;
                    bestAngle = angle;
                }
            }

            return best as TargetMotionState;
        },

        step(state, dtSec) {
            state.yawDeg += state.velocityDegPerSec * dtSec;

            // Bật lại ở biên (phản xạ phần vượt quá)
            if (state.yawDeg > yawLimit) {
                state.yawDeg = Math.max(-yawLimit, 2 * yawLimit - state.yawDeg);
                state.velocityDegPerSec = -Math.abs(state.velocityDegPerSec);
            } else if (state.yawDeg < -yawLimit) {
                state.yawDeg = Math.min(yawLimit, -2 * yawLimit - state.yawDeg);
                state.velocityDegPerSec = Math.abs(state.velocityDegPerSec);
            }

            state.turnInSec -= dtSec;

            if (state.turnInSec <= 0) {
                const direction = state.velocityDegPerSec >= 0 ? -1 : 1;

                state.velocityDegPerSec = direction * newSpeed();
                state.turnInSec = newTurnTime();
            }
        },

        toPosition(state) {
            return targetPositionFromAngles(state.yawDeg, state.pitchDeg);
        },
    };
}
