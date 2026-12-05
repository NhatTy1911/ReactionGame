import { useEffect, useRef } from "react";
import * as THREE from "three";
import { useThree } from "@react-three/fiber";
import type { ShotInfo } from "../../types/fpsGame";
import { angleToTargetDeg } from "../../utils/aimMath";

interface FpsShootingProps {
    targetRef: React.RefObject<THREE.Mesh | null>;
    onHit: (shot: ShotInfo) => void;
    onMiss: (shot: ShotInfo) => void;
    enabled: boolean;
}

export default function FpsShooting({
    targetRef,
    onHit,
    onMiss,
    enabled
}: FpsShootingProps) {
    const camera = useThree((state) => state.camera);

    const raycasterRef = useRef(new THREE.Raycaster());
    const centerRef = useRef(new THREE.Vector2(0, 0));
    // Vector dùng lại để không tạo object mới mỗi phát bắn
    const eyeRef = useRef(new THREE.Vector3());
    const forwardRef = useRef(new THREE.Vector3());
    const targetPosRef = useRef(new THREE.Vector3());

    useEffect(() => {
        const handleShoot = (event: MouseEvent) => {
            // Không cho phép bắn khi chưa bắt đầu hoặc đã kết thúc
            if (!enabled) return;
            
            // Chỉ nhận click chuột trái
            if (event.button !== 0) return;

            // Chỉ cho phép bắn khi đã khóa chuột
            const arena = document.getElementById("fps-arena");

            if (!arena || document.pointerLockElement !== arena) {
                return;
            }

            const target = targetRef.current;

            if (!target) return;

            const raycaster = raycasterRef.current;

            // Tạo tia từ chính giữa camera
            raycaster.setFromCamera(centerRef.current, camera);

            // Kiểm tra tia có chạm mục tiêu không
            const hit = raycaster.intersectObject(target, false).length > 0;

            // Đo góc lệch giữa tâm ngắm và tâm bóng (cho nhật ký bắn / thống kê)
            camera.getWorldPosition(eyeRef.current);
            camera.getWorldDirection(forwardRef.current);
            target.getWorldPosition(targetPosRef.current);

            const shot: ShotInfo = {
                timestamp: event.timeStamp,
                hit,
                offsetDeg: angleToTargetDeg(eyeRef.current, forwardRef.current, targetPosRef.current),
                target: [targetPosRef.current.x, targetPosRef.current.y, targetPosRef.current.z],
            };

            if (hit) {
                onHit(shot);
            } else {
                onMiss(shot);
            }
        };

        document.addEventListener("mousedown", handleShoot);

        return () => {
            document.removeEventListener("mousedown", handleShoot);
        };
    }, [camera, targetRef, onHit, onMiss, enabled]);

    return null;
}
