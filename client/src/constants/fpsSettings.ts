import type { CrosshairStyle, FpsSettings, SensGame } from "../types/fpsSettings";

export const FPS_SETTINGS_KEY = "fps-settings-v2";

export const FPS_SETTINGS_LIMITS = {
    dpi: { min: 100, max: 32000 },
    sensitivity: { min: 0.001, max: 100 },
    horizontalFov: { min: 60, max: 130 },
    crosshairSize: { min: 2, max: 60 },
    crosshairThickness: { min: 1, max: 8 },
    crosshairGap: { min: 0, max: 30 },
    crosshairDotSize: { min: 2, max: 12 },
    volume: { min: 0, max: 100 },
} as const;

/** Độ yaw (độ) mỗi count ở sens = 1 của từng game. */
export const SENS_GAMES: { value: SensGame; label: string; yawDegrees: number }[] = [
    { value: "valorant", label: "Valorant", yawDegrees: 0.07 },
    { value: "cs2", label: "CS2 / CS:GO", yawDegrees: 0.022 },
    { value: "overwatch", label: "Overwatch 2", yawDegrees: 0.0066 },
];

/**
 * Valorant 1.6 ở 800 DPI ≈ 0.002 rad/count, đúng độ nhạy cũ của game nên không bị lệch tay.
 * FOV ngang 103° là mức phổ biến của các aim trainer.
 */
export const DEFAULT_FPS_SETTINGS: FpsSettings = {
    dpi: 800,
    sensGame: "valorant",
    sensitivity: 1.6,
    horizontalFov: 103,
    crosshairStyle: "cross",
    crosshairColor: "#ffffff",
    crosshairSize: 9,
    crosshairThickness: 2,
    crosshairGap: 3,
    crosshairDotSize: 4,
    volume: 50,
};

export const CROSSHAIR_STYLES: { value: CrosshairStyle; label: string }[] = [
    { value: "cross", label: "Cross" },
    { value: "dot", label: "Dot" },
    { value: "cross-dot", label: "Cross + dot" },
];

export const CROSSHAIR_COLORS = ["#ffffff", "#caff45", "#4ade80", "#22d3ee", "#f472b6", "#ff4d4d"];
