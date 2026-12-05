import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import {
    CROSSHAIR_COLORS,
    CROSSHAIR_STYLES,
    FPS_SETTINGS_LIMITS,
    SENS_GAMES,
} from "../../constants/fpsSettings";
import { calibratedCountScale, sensToCm360 } from "../../utils/fpsSettings";
import type { FpsSettings, SensGame } from "../../types/fpsSettings";
import FpsCrosshair from "./FpsCrosshair";

interface FpsSettingsPanelProps {
    settings: FpsSettings;
    onChange: (patch: Partial<FpsSettings>) => void;
    onReset: () => void;
    onClose: () => void;
}

const CALIBRATION_CM = 10;

interface CalibrationRowProps {
    dpi: number;
    countScale: number;
    onApply: (countScale: number) => void;
}

/**
 * Đo số count mà trình duyệt thực nhận khi kéo chuột đúng 10 cm (dùng thước),
 * rồi hiệu chỉnh để độ nhạy khớp với game thật bất kể DPI hay độ scale của hệ điều hành.
 */
function CalibrationRow({ dpi, countScale, onApply }: CalibrationRowProps) {
    const padRef = useRef<HTMLDivElement>(null);
    const [active, setActive] = useState(false);
    const [counts, setCounts] = useState(0);
    const [message, setMessage] = useState("");
    // Tổng count ngang (có dấu) của lần đo hiện tại; ref để cộng dồn trong event không cần render
    const sum = useRef(0);

    const finish = () => {
        const measured = Math.abs(sum.current);
        const scale = calibratedCountScale(dpi, measured, CALIBRATION_CM);

        if (document.pointerLockElement === padRef.current) document.exitPointerLock();

        setActive(false);

        if (measured < 50) {
            setMessage("Chưa đo được chuyển động nào, thử lại.");
            return;
        }

        onApply(scale);
        setMessage(
            `Trình duyệt nhận ${Math.round(measured)} count / ${CALIBRATION_CM} cm ` +
                `(≈ ${Math.round((measured / CALIBRATION_CM) * 2.54)} DPI). Hệ số hiệu chỉnh: ${scale.toFixed(3)}.`,
        );
    };

    const finishRef = useRef(finish);

    useEffect(() => {
        finishRef.current = finish;
    });

    useEffect(() => {
        if (!active) return;

        const pad = padRef.current;

        const handleMove = (event: MouseEvent) => {
            if (document.pointerLockElement !== pad) return;

            sum.current += event.movementX;
            setCounts(Math.abs(sum.current));
        };

        const handleKey = (event: globalThis.KeyboardEvent) => {
            if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                finishRef.current();
            }
        };

        const handleLockChange = () => {
            // Người chơi bấm ESC: huỷ phép đo
            if (document.pointerLockElement !== pad) {
                setActive(false);
                setMessage("Đã huỷ đo.");
            }
        };

        document.addEventListener("mousemove", handleMove);
        document.addEventListener("keydown", handleKey);
        document.addEventListener("pointerlockchange", handleLockChange);

        return () => {
            document.removeEventListener("mousemove", handleMove);
            document.removeEventListener("keydown", handleKey);
            document.removeEventListener("pointerlockchange", handleLockChange);
        };
    }, [active]);

    const start = () => {
        const pad = padRef.current;

        if (!pad) return;

        sum.current = 0;
        setCounts(0);
        setMessage("");
        setActive(true);

        const fallback = () => {
            try {
                void pad.requestPointerLock();
            } catch {
                setActive(false);
            }
        };

        try {
            const result = pad.requestPointerLock({ unadjustedMovement: true }) as unknown as Promise<void> | undefined;

            if (result && typeof result.catch === "function") result.catch(fallback);
        } catch {
            fallback();
        }
    };

    return (
        <div className="fps-calibrate">
            <div ref={padRef} className={active ? "fps-calibrate-pad is-active" : "fps-calibrate-pad"}>
                {active ? (
                    <>
                        <strong>{Math.round(counts)}</strong> count
                        <span>
                            Kéo chuột sang phải đúng {CALIBRATION_CM} cm rồi nhấn Enter. ESC để huỷ.
                        </span>
                    </>
                ) : (
                    <span>
                        Nếu cảm giác chưa giống Valorant: bấm Calibrate, kéo chuột sang phải đúng {CALIBRATION_CM} cm
                        (dùng thước) rồi nhấn Enter.
                    </span>
                )}
            </div>
            <div className="fps-calibrate-actions">
                <button type="button" onClick={start} disabled={active}>
                    Calibrate
                </button>
                <button type="button" onClick={() => onApply(1)} disabled={active || countScale === 1}>
                    Reset scale
                </button>
                <span className="fps-setting-hint">Hệ số hiện tại: {countScale.toFixed(3)}</span>
            </div>
            {message && <p className="fps-setting-hint">{message}</p>}
        </div>
    );
}

interface NumberFieldProps {
    id: string;
    label: string;
    value: number;
    min: number;
    max: number;
    step: number;
    unit?: string;
    onCommit: (value: number) => void;
}

/** Ô nhập số: chỉ áp dụng khi rời ô hoặc nhấn Enter, nên gõ dở "8" trên đường tới "800" không bị kẹp lại giữa chừng. */
function NumberField({ id, label, value, min, max, step, unit, onCommit }: NumberFieldProps) {
    const [draft, setDraft] = useState<string | null>(null);

    const commit = () => {
        if (draft !== null) {
            const parsed = Number(draft);

            if (draft.trim() !== "" && Number.isFinite(parsed)) onCommit(parsed);

            setDraft(null);
        }
    };

    return (
        <div className="fps-setting-row">
            <label htmlFor={id}>{label}</label>
            <div className="fps-setting-control">
                <input
                    id={id}
                    type="number"
                    inputMode="decimal"
                    min={min}
                    max={max}
                    step={step}
                    value={draft ?? String(value)}
                    onChange={(event) => setDraft(event.target.value)}
                    onBlur={commit}
                    onKeyDown={(event) => {
                        if (event.key === "Enter") event.currentTarget.blur();
                    }}
                />
                {unit && <span className="fps-setting-unit">{unit}</span>}
            </div>
        </div>
    );
}

interface SliderFieldProps {
    id: string;
    label: string;
    value: number;
    min: number;
    max: number;
    unit?: string;
    onChange: (value: number) => void;
}

function SliderField({ id, label, value, min, max, unit = "", onChange }: SliderFieldProps) {
    return (
        <div className="fps-setting-row">
            <label htmlFor={id}>{label}</label>
            <div className="fps-setting-control">
                <input
                    id={id}
                    type="range"
                    min={min}
                    max={max}
                    step={1}
                    value={value}
                    onChange={(event) => onChange(Number(event.target.value))}
                />
                <span className="fps-setting-value">
                    {value}
                    {unit}
                </span>
            </div>
        </div>
    );
}

/** Bảng chỉnh thiết lập, nằm trong arena nên đánh dấu data-no-lock để bấm vào không bắt đầu game. */
export default function FpsSettingsPanel({
    settings,
    onChange,
    onReset,
    onClose,
}: FpsSettingsPanelProps) {
    const limits = FPS_SETTINGS_LIMITS;
    const cm360 = sensToCm360(settings.sensitivity, settings.sensGame, settings.dpi);

    const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
        if (event.key === "Escape") {
            event.stopPropagation();
            onClose();
        }
    };

    return (
        <div
            className="fps-settings-backdrop"
            data-no-lock
            onClick={(event) => {
                if (event.target === event.currentTarget) onClose();
            }}
            onKeyDown={handleKeyDown}
        >
            <div className="fps-settings-card" role="dialog" aria-label="FPS settings">
                <div className="fps-settings-header">
                    <h2>Settings</h2>
                    <button type="button" className="fps-settings-close" onClick={onClose} aria-label="Close settings">
                        ×
                    </button>
                </div>

                <section>
                    <h3>Mouse</h3>
                    <NumberField
                        id="fps-dpi"
                        label="Mouse DPI"
                        value={settings.dpi}
                        min={limits.dpi.min}
                        max={limits.dpi.max}
                        step={50}
                        onCommit={(dpi) => onChange({ dpi })}
                    />
                    <div className="fps-setting-row">
                        <label htmlFor="fps-sens-game">Game</label>
                        <div className="fps-setting-control">
                            <select
                                id="fps-sens-game"
                                value={settings.sensGame}
                                onChange={(event) => onChange({ sensGame: event.target.value as SensGame })}
                            >
                                {SENS_GAMES.map((game) => (
                                    <option key={game.value} value={game.value}>
                                        {game.label}
                                    </option>
                                ))}
                            </select>
                        </div>
                    </div>
                    <NumberField
                        id="fps-sensitivity"
                        label="Sensitivity"
                        value={settings.sensitivity}
                        min={limits.sensitivity.min}
                        max={limits.sensitivity.max}
                        step={0.01}
                        onCommit={(sensitivity) => onChange({ sensitivity })}
                    />
                    <CalibrationRow
                        dpi={settings.dpi}
                        countScale={settings.countScale}
                        onApply={(countScale) => onChange({ countScale })}
                    />
                    <p className="fps-setting-hint">
                        eDPI {Math.round(settings.sensitivity * settings.dpi)} · một vòng quay 360° cần{" "}
                        {cm360.toFixed(1)} cm ({(cm360 / 2.54).toFixed(1)} inch) di chuột.
                    </p>
                </section>

                <section>
                    <h3>View</h3>
                    <SliderField
                        id="fps-fov"
                        label="Field of view"
                        value={settings.horizontalFov}
                        min={limits.horizontalFov.min}
                        max={limits.horizontalFov.max}
                        unit="°"
                        onChange={(horizontalFov) => onChange({ horizontalFov })}
                    />
                </section>

                <section>
                    <h3>Crosshair</h3>
                    <div className="fps-crosshair-preview">
                        <FpsCrosshair settings={settings} />
                    </div>

                    <div className="fps-setting-row">
                        <span className="fps-setting-label">Style</span>
                        <div className="fps-segmented" role="group" aria-label="Crosshair style">
                            {CROSSHAIR_STYLES.map((option) => (
                                <button
                                    key={option.value}
                                    type="button"
                                    className={settings.crosshairStyle === option.value ? "is-active" : ""}
                                    aria-pressed={settings.crosshairStyle === option.value}
                                    onClick={() => onChange({ crosshairStyle: option.value })}
                                >
                                    {option.label}
                                </button>
                            ))}
                        </div>
                    </div>

                    <div className="fps-setting-row">
                        <span className="fps-setting-label">Color</span>
                        <div className="fps-swatches" role="group" aria-label="Crosshair color">
                            {CROSSHAIR_COLORS.map((color) => (
                                <button
                                    key={color}
                                    type="button"
                                    className={settings.crosshairColor === color ? "is-active" : ""}
                                    style={{ background: color }}
                                    aria-label={`Color ${color}`}
                                    aria-pressed={settings.crosshairColor === color}
                                    onClick={() => onChange({ crosshairColor: color })}
                                />
                            ))}
                            <input
                                type="color"
                                value={settings.crosshairColor}
                                aria-label="Custom crosshair color"
                                onChange={(event) => onChange({ crosshairColor: event.target.value })}
                            />
                        </div>
                    </div>

                    {settings.crosshairStyle !== "dot" && (
                        <>
                            <SliderField
                                id="fps-ch-size"
                                label="Length"
                                value={settings.crosshairSize}
                                min={limits.crosshairSize.min}
                                max={limits.crosshairSize.max}
                                unit="px"
                                onChange={(crosshairSize) => onChange({ crosshairSize })}
                            />
                            <SliderField
                                id="fps-ch-gap"
                                label="Gap"
                                value={settings.crosshairGap}
                                min={limits.crosshairGap.min}
                                max={limits.crosshairGap.max}
                                unit="px"
                                onChange={(crosshairGap) => onChange({ crosshairGap })}
                            />
                            <SliderField
                                id="fps-ch-thickness"
                                label="Thickness"
                                value={settings.crosshairThickness}
                                min={limits.crosshairThickness.min}
                                max={limits.crosshairThickness.max}
                                unit="px"
                                onChange={(crosshairThickness) => onChange({ crosshairThickness })}
                            />
                        </>
                    )}

                    {settings.crosshairStyle !== "cross" && (
                        <SliderField
                            id="fps-ch-dot"
                            label="Dot size"
                            value={settings.crosshairDotSize}
                            min={limits.crosshairDotSize.min}
                            max={limits.crosshairDotSize.max}
                            unit="px"
                            onChange={(crosshairDotSize) => onChange({ crosshairDotSize })}
                        />
                    )}
                </section>

                <section>
                    <h3>Audio</h3>
                    <SliderField
                        id="fps-volume"
                        label="Effects volume"
                        value={settings.volume}
                        min={limits.volume.min}
                        max={limits.volume.max}
                        unit="%"
                        onChange={(volume) => onChange({ volume })}
                    />
                </section>

                <div className="fps-settings-footer">
                    <button type="button" onClick={onReset}>
                        Reset to default
                    </button>
                    <button type="button" className="fps-settings-done" onClick={onClose}>
                        Done
                    </button>
                </div>
            </div>
        </div>
    );
}
