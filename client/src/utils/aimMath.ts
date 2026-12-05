interface Vec3 {
    x: number;
    y: number;
    z: number;
}

const DEG = Math.PI / 180;

/** Góc (độ) giữa hướng nhìn `forward` (không cần chuẩn hoá) và hướng từ `eye` tới `target`. */
export function angleToTargetDeg(eye: Vec3, forward: Vec3, target: Vec3): number {
    const tx = target.x - eye.x;
    const ty = target.y - eye.y;
    const tz = target.z - eye.z;

    const lengths = Math.hypot(forward.x, forward.y, forward.z) * Math.hypot(tx, ty, tz);

    if (lengths === 0) return 0;

    const dot = forward.x * tx + forward.y * ty + forward.z * tz;

    return Math.acos(Math.min(1, Math.max(-1, dot / lengths))) / DEG;
}
