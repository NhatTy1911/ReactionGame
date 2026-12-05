export type SensGame = "valorant" | "cs2" | "overwatch";

export type CrosshairStyle = "cross" | "dot" | "cross-dot";

export interface FpsSettings {
    /** DPI của chuột. */
    dpi: number;
    /** Game mà độ nhạy bên dưới được tính theo (mỗi game có hệ số yaw khác nhau). */
    sensGame: SensGame;
    /** Độ nhạy theo số trong game đó, ví dụ 0.35 của Valorant. */
    sensitivity: number;
    /** Hệ số hiệu chỉnh số count trình duyệt nhận so với DPI khai báo (1 = khớp). Đặt bằng nút Calibrate. */
    countScale: number;
    /** FOV ngang (độ). */
    horizontalFov: number;
    crosshairStyle: CrosshairStyle;
    crosshairColor: string;
    crosshairSize: number;
    crosshairThickness: number;
    crosshairGap: number;
    crosshairDotSize: number;
    /** Âm lượng hiệu ứng, 0 đến 100. */
    volume: number;
}
