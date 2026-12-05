import type { CSSProperties } from "react";
import type { FpsSettings } from "../../types/fpsSettings";

interface FpsCrosshairProps {
    settings: FpsSettings;
}

/** Tâm ngắm dựng bằng CSS: các thông số chỉ là biến CSS nên đổi tức thì, không tốn hiệu năng. */
export default function FpsCrosshair({ settings }: FpsCrosshairProps) {
    const style = {
        "--ch-color": settings.crosshairColor,
        "--ch-size": `${settings.crosshairSize}px`,
        "--ch-thickness": `${settings.crosshairThickness}px`,
        "--ch-gap": `${settings.crosshairGap}px`,
        "--ch-dot": `${settings.crosshairDotSize}px`,
    } as CSSProperties;

    const showCross = settings.crosshairStyle !== "dot";
    const showDot = settings.crosshairStyle !== "cross";

    return (
        <div className="fps-xhair" style={style} aria-hidden="true">
            {showCross && (
                <>
                    <span className="fps-xhair-arm is-top" />
                    <span className="fps-xhair-arm is-bottom" />
                    <span className="fps-xhair-arm is-left" />
                    <span className="fps-xhair-arm is-right" />
                </>
            )}
            {showDot && <span className="fps-xhair-dot" />}
        </div>
    );
}
