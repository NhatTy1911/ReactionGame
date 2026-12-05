import type { ShotEvent, ShotRecord, ShotSummary } from "../types/fpsGame";
import { angleBetweenTargets } from "./targetUtils";

const round1 = (value: number) => Math.round(value * 10) / 10;

/** Nhật ký các phát bắn của một lượt. Mutable store (không phải React state), reset đầu mỗi lượt. */
export class ShotLog {
    private records: ShotRecord[] = [];
    private startedAt = 0;

    /** Gọi khi lượt chơi thật sự bắt đầu (hết đếm ngược): xoá log cũ và đặt mốc 0 ms. */
    start(now: number): void {
        this.records = [];
        this.startedAt = now;
    }

    /** Xoá log (đầu lượt mới, trước cả đếm ngược). */
    reset(): void {
        this.records = [];
    }

    record(shot: ShotEvent): ShotRecord {
        const entry: ShotRecord = {
            index: this.records.length,
            timeMs: round1(Math.max(0, shot.timestamp - this.startedAt)),
            hit: shot.hit,
            reactionMs: round1(Math.max(0, shot.reactionMs)),
            offsetDeg: Math.round(shot.offsetDeg * 100) / 100,
            target: shot.target,
        };

        this.records.push(entry);

        return entry;
    }

    get shots(): readonly ShotRecord[] {
        return this.records;
    }
}

function average(values: number[]): number | null {
    return values.length > 0 ? values.reduce((sum, value) => sum + value, 0) / values.length : null;
}

function median(values: number[]): number | null {
    if (values.length === 0) return null;

    const sorted = [...values].sort((a, b) => a - b);
    const mid = Math.floor(sorted.length / 2);

    return sorted.length % 2 === 1 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

/** Góc giữa các quả bóng liên tiếp (chỉ tính khi bóng thật sự đổi chỗ, tránh đếm các phát trượt trên cùng một quả). */
function flickAngles(records: readonly ShotRecord[]): number[] {
    const angles: number[] = [];

    for (let i = 1; i < records.length; i += 1) {
        const angle = angleBetweenTargets(records[i - 1].target, records[i].target);

        if (angle > 0.01) angles.push(angle);
    }

    return angles;
}

export function summarizeShots(records: readonly ShotRecord[]): ShotSummary {
    const hitShots = records.filter((shot) => shot.hit);
    const missShots = records.filter((shot) => !shot.hit);
    const reactions = hitShots.map((shot) => shot.reactionMs);

    return {
        shots: records.length,
        hits: hitShots.length,
        misses: missShots.length,
        avgReactionMs: average(reactions),
        medianReactionMs: median(reactions),
        bestReactionMs: reactions.length > 0 ? Math.min(...reactions) : null,
        avgMissOffsetDeg: average(missShots.map((shot) => shot.offsetDeg)),
        avgFlickDeg: average(flickAngles(records)),
    };
}
