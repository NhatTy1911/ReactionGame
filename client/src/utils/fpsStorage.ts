import { FPS_BEST_SCORE_KEY } from "../constants/fps";

export function loadBestScore(key: string = FPS_BEST_SCORE_KEY): number {
    try {
        const raw = localStorage.getItem(key);
        const value = Number(raw);

        return raw !== null && Number.isFinite(value) && value >= 0 ? Math.floor(value) : 0;
    } catch {
        return 0;
    }
}

export function saveBestScore(score: number, key: string = FPS_BEST_SCORE_KEY): void {
    try {
        localStorage.setItem(key, String(Math.floor(score)));
    } catch {
        // localStorage bị chặn (chế độ riêng tư...), bỏ qua.
    }
}

const MODE_KEY = "fps-mode";

export function loadModeId(): string | null {
    try {
        return localStorage.getItem(MODE_KEY);
    } catch {
        return null;
    }
}

export function saveModeId(id: string): void {
    try {
        localStorage.setItem(MODE_KEY, id);
    } catch {
        // localStorage bị chặn, bỏ qua.
    }
}
