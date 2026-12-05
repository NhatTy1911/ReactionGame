import type { RefObject } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import type { TargetMotion, TargetMotionState } from "../../types/fpsGame";

interface TargetMotionDriverProps {
    targetRef: RefObject<THREE.Mesh | null>;
    /** Trạng thái chuyển động của bóng hiện tại (FpsCanvas đặt lại mỗi lần bóng mới xuất hiện). */
    motionRef: RefObject<TargetMotionState | null>;
    motion: TargetMotion | undefined;
    /** Chỉ di chuyển khi đang trong giờ chơi (bóng đứng yên lúc chờ và đếm ngược). */
    active: boolean;
}

/** Khung hình bị đứng lâu (đổi tab...) thì không để bóng nhảy một đoạn dài. */
const MAX_STEP_SECONDS = 0.05;

/** Dời quả bóng mỗi frame theo TargetMotion của mode, ghi thẳng vào mesh (không qua React state). */
export default function TargetMotionDriver({ targetRef, motionRef, motion, active }: TargetMotionDriverProps) {
    useFrame((_, delta) => {
        const target = targetRef.current;
        const state = motionRef.current;

        if (!active || !motion || !target || !state) return;

        motion.step(state, Math.min(delta, MAX_STEP_SECONDS));

        const [x, y, z] = motion.toPosition(state);

        target.position.set(x, y, z);
    });

    return null;
}
