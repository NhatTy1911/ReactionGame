import type { TargetPosition } from "../utils/targetUtils";

/** Một phát bắn do FpsShooting đo được ngay lúc bấm chuột. */
export interface ShotInfo {
    /** event.timeStamp của lần bấm chuột (cùng gốc thời gian với performance.now()). */
    timestamp: number;
    hit: boolean;
    /** Góc lệch (độ) giữa tâm ngắm và tâm quả bóng lúc bắn. */
    offsetDeg: number;
    /** Vị trí thế giới của quả bóng lúc bắn. */
    target: TargetPosition;
}

/** ShotInfo + thời gian phản ứng, do FpsCanvas bổ sung vì chỉ nó biết bóng xuất hiện lúc nào. */
export interface ShotEvent extends ShotInfo {
    /** ms từ lúc quả bóng hiện ra tới lúc bắn. */
    reactionMs: number;
}

/** Bản ghi đã chuẩn hoá trong ShotLog (thời gian tính từ đầu lượt). */
export interface ShotRecord {
    index: number;
    /** ms kể từ lúc lượt chơi bắt đầu. */
    timeMs: number;
    hit: boolean;
    reactionMs: number;
    offsetDeg: number;
    target: TargetPosition;
}

export interface ShotSummary {
    shots: number;
    hits: number;
    misses: number;
    /** Trung bình / trung vị / nhanh nhất của thời gian phản ứng ở các phát TRÚNG; null nếu chưa trúng phát nào. */
    avgReactionMs: number | null;
    medianReactionMs: number | null;
    bestReactionMs: number | null;
    /** Trung bình góc lệch (độ) của các phát TRƯỢT; null nếu chưa trượt phát nào. */
    avgMissOffsetDeg: number | null;
    /** Trung bình góc (độ) giữa hai quả bóng liên tiếp, tức quãng phải flick; null nếu chưa có lần đổi bóng. */
    avgFlickDeg: number | null;
}

/** Trạng thái chuyển động của quả bóng (đơn vị độ, theo hướng nhìn thẳng từ mắt người chơi). */
export interface TargetMotionState {
    yawDeg: number;
    pitchDeg: number;
    /** độ/giây theo yaw, dương là sang phải. */
    velocityDegPerSec: number;
    /** giây còn lại tới lần đổi hướng kế tiếp. */
    turnInSec: number;
}

/** Cách một quả bóng di chuyển. step() sửa trực tiếp `state` (chạy mỗi frame, không qua React). */
export interface TargetMotion {
    /** Tạo trạng thái cho quả bóng mới; `previous` là vị trí bóng vừa bị bắn. */
    spawn(previous?: TargetPosition): TargetMotionState;
    step(state: TargetMotionState, dtSec: number): void;
    toPosition(state: TargetMotionState): TargetPosition;
}

/**
 * Luật của một chế độ chơi. Trang và canvas chỉ biết interface này,
 * nên thêm Flick / Moving Target / Tracking là thêm một file trong modes/.
 */
export interface GameMode {
    id: string;
    name: string;
    description: string;
    roundSeconds: number;
    /** Khoá localStorage lưu điểm cao riêng của chế độ. */
    bestScoreKey: string;
    /** Có thì bóng di chuyển (FpsCanvas cập nhật mỗi frame khi đang chơi); không có thì bóng đứng yên. */
    motion?: TargetMotion;
    /** Hiện chỉ số AVG FLICK ở màn kết quả (vô nghĩa khi bóng tự di chuyển). */
    showFlickStat: boolean;
    /** Vị trí bóng kế tiếp; `previous` là vị trí bóng vừa bị bắn (không có ở bóng đầu tiên). */
    nextTargetPosition(previous?: TargetPosition): TargetPosition;
    /** Điểm (có thể âm) của MỘT phát bắn; tổng điểm hiển thị là max(0, tổng các phát). */
    scoreShot(shot: ShotEvent): number;
}
