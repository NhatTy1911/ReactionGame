import {
    DEFAULT_FPS_SETTINGS,
    FPS_SETTINGS_KEY,
    FPS_SETTINGS_LIMITS,
    SENS_GAMES,
} from "../constants/fpsSettings";
import type { CrosshairStyle, FpsSettings, SensGame } from "../types/fpsSettings";

const CM_PER_INCH = 2.54;
const COLOR_PATTERN = /^#[0-9a-f]{6}$/i;
const STYLES: readonly CrosshairStyle[] = ["cross", "dot", "cross-dot"];

function yawDegreesOf(game: SensGame): number {
    return (SENS_GAMES.find((item) => item.value === game) ?? SENS_GAMES[0]).yawDegrees;
}

/** Độ nhạy kiểu Valorant/CS (sens x hệ số yaw của game) đổi ra radian mỗi count, là đơn vị MouseLook dùng. */
export function sensToRadiansPerCount(sensitivity: number, game: SensGame): number {
    return (sensitivity * yawDegreesOf(game) * Math.PI) / 180;
}

/** Số cm cần di chuột để quay đủ 360° (chỉ để hiển thị cho người chơi so sánh). */
export function sensToCm360(sensitivity: number, game: SensGame, dpi: number): number {
    const countsPerTurn = 2 * Math.PI / sensToRadiansPerCount(sensitivity, game);

    return (countsPerTurn / dpi) * CM_PER_INCH;
}

/**
 * Hệ số hiệu chỉnh từ phép đo: người chơi kéo chuột đúng distanceCm trên bàn,
 * trình duyệt nhận measuredCounts. Kỳ vọng với DPI khai báo là dpi * distanceCm / 2.54 count.
 * Trả về 1 nếu phép đo không hợp lệ (không đo được gì).
 */
export function calibratedCountScale(dpi: number, measuredCounts: number, distanceCm: number): number {
    if (!Number.isFinite(measuredCounts) || measuredCounts <= 0 || distanceCm <= 0) return 1;

    return (dpi * distanceCm) / CM_PER_INCH / measuredCounts;
}

/** FOV ngang → FOV dọc (độ) theo tỉ lệ khung hình, vì three.js chỉ nhận FOV dọc. */
export function horizontalToVerticalFov(horizontalDeg: number, aspect: number): number {
    const half = (horizontalDeg * Math.PI) / 360;

    return (2 * Math.atan(Math.tan(half) / aspect) * 180) / Math.PI;
}

function readNumber(
    source: Record<string, unknown>,
    key: keyof FpsSettings,
    limits: { min: number; max: number },
    decimals: number,
): number {
    const value = source[key];
    const fallback = DEFAULT_FPS_SETTINGS[key] as number;

    if (typeof value !== "number" || !Number.isFinite(value)) return fallback;

    const clamped = Math.min(limits.max, Math.max(limits.min, value));
    const factor = 10 ** decimals;

    return Math.round(clamped * factor) / factor;
}

/**
 * Biến dữ liệu bất kỳ (từ localStorage, từ ô nhập) thành một FpsSettings hợp lệ:
 * sai kiểu thì dùng mặc định, ngoài khoảng cho phép thì kẹp lại, khoá lạ bị bỏ.
 */
export function sanitizeFpsSettings(raw: unknown): FpsSettings {
    const source = typeof raw === "object" && raw !== null ? (raw as Record<string, unknown>) : {};
    const style = source.crosshairStyle;
    const color = source.crosshairColor;

    return {
        dpi: readNumber(source, "dpi", FPS_SETTINGS_LIMITS.dpi, 0),
        sensGame: SENS_GAMES.some((item) => item.value === source.sensGame)
            ? (source.sensGame as SensGame)
            : DEFAULT_FPS_SETTINGS.sensGame,
        sensitivity: readNumber(source, "sensitivity", FPS_SETTINGS_LIMITS.sensitivity, 3),
        countScale: readNumber(source, "countScale", FPS_SETTINGS_LIMITS.countScale, 4),
        horizontalFov: readNumber(source, "horizontalFov", FPS_SETTINGS_LIMITS.horizontalFov, 0),
        crosshairStyle: STYLES.includes(style as CrosshairStyle)
            ? (style as CrosshairStyle)
            : DEFAULT_FPS_SETTINGS.crosshairStyle,
        crosshairColor:
            typeof color === "string" && COLOR_PATTERN.test(color)
                ? color.toLowerCase()
                : DEFAULT_FPS_SETTINGS.crosshairColor,
        crosshairSize: readNumber(source, "crosshairSize", FPS_SETTINGS_LIMITS.crosshairSize, 0),
        crosshairThickness: readNumber(source, "crosshairThickness", FPS_SETTINGS_LIMITS.crosshairThickness, 0),
        crosshairGap: readNumber(source, "crosshairGap", FPS_SETTINGS_LIMITS.crosshairGap, 0),
        crosshairDotSize: readNumber(source, "crosshairDotSize", FPS_SETTINGS_LIMITS.crosshairDotSize, 0),
        volume: readNumber(source, "volume", FPS_SETTINGS_LIMITS.volume, 0),
    };
}

export function loadFpsSettings(): FpsSettings {
    try {
        const raw = localStorage.getItem(FPS_SETTINGS_KEY);

        return sanitizeFpsSettings(raw === null ? null : JSON.parse(raw));
    } catch {
        // localStorage bị chặn hoặc JSON hỏng: dùng mặc định
        return { ...DEFAULT_FPS_SETTINGS };
    }
}

export function saveFpsSettings(settings: FpsSettings): void {
    try {
        localStorage.setItem(FPS_SETTINGS_KEY, JSON.stringify(settings));
    } catch {
        // Không lưu được thì thôi, thiết lập vẫn áp dụng trong phiên này.
    }
}
