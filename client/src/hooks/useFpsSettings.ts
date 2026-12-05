import { useCallback, useRef, useState } from "react";
import { DEFAULT_FPS_SETTINGS } from "../constants/fpsSettings";
import type { FpsSettings } from "../types/fpsSettings";
import {
    sensToRadiansPerCount,
    loadFpsSettings,
    saveFpsSettings,
    sanitizeFpsSettings,
} from "../utils/fpsSettings";

export function useFpsSettings() {
    const [settings, setSettings] = useState<FpsSettings>(loadFpsSettings);
    // Bản mới nhất để update() gộp đúng khi gọi liên tiếp trong cùng một lượt render
    const latest = useRef(settings);

    const apply = useCallback((next: FpsSettings) => {
        latest.current = next;
        setSettings(next);
        saveFpsSettings(next);
    }, []);

    const update = useCallback(
        (patch: Partial<FpsSettings>) => {
            apply(sanitizeFpsSettings({ ...latest.current, ...patch }));
        },
        [apply],
    );

    const reset = useCallback(() => {
        apply({ ...DEFAULT_FPS_SETTINGS });
    }, [apply]);

    return {
        settings,
        update,
        reset,
        radiansPerCount: sensToRadiansPerCount(settings.sensitivity, settings.sensGame),
    };
}
