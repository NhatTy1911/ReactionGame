import { useEffect } from "react";
import { useThree } from "@react-three/fiber";
import type { PerspectiveCamera } from "three";
import { horizontalToVerticalFov } from "../../utils/fpsSettings";

interface CameraFovProps {
    horizontalFov: number;
}

/**
 * Đặt FOV ngang cho camera. three.js chỉ có FOV dọc nên phải đổi theo tỉ lệ khung hình,
 * và đổi lại mỗi khi khung đổi kích thước (vào/thoát fullscreen).
 */
export default function CameraFov({ horizontalFov }: CameraFovProps) {
    const get = useThree((state) => state.get);
    const width = useThree((state) => state.size.width);
    const height = useThree((state) => state.size.height);

    useEffect(() => {
        const camera = get().camera as PerspectiveCamera;

        if (!camera.isPerspectiveCamera || width === 0 || height === 0) return;

        const aspect = width / height;

        camera.aspect = aspect;
        camera.fov = horizontalToVerticalFov(horizontalFov, aspect);
        camera.updateProjectionMatrix();
    }, [get, horizontalFov, width, height]);

    return null;
}
