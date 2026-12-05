import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { Canvas } from "@react-three/fiber";
import FpsArena from "./FpsArena";
import CameraFov from "./CameraFov";
import FrameStats from "./FrameStats";
import HitEffects from "./HitEffects";
import HitMarkers from "./HitMarkers";
import MouseLook from "./MouseLook";
import * as THREE from "three";
import FpsShooting from "./FpsShooting";
import TargetPop, { POP_START_SCALE } from "./TargetPop";
import { PLAYER_EYE, type TargetPosition } from "../../utils/targetUtils";
import TargetMotionDriver from "./TargetMotionDriver";
import type { GameMode, ShotEvent, ShotInfo, TargetMotionState } from "../../types/fpsGame";
import type { HitMarkerStore, WorldPoint } from "../../utils/hitMarkerStore";
import { FpsAudio } from "../../utils/fpsAudio";
import { ParticleBurstSystem } from "../../utils/particleBurst";

interface TargetSpawn {
    position: TargetPosition;
    /** Trạng thái chuyển động; null nếu bóng của mode này đứng yên. */
    motion: TargetMotionState | null;
}

/** Sinh bóng mới theo luật của mode (có motion thì bóng sẽ di chuyển từ vị trí này). */
function spawnTarget(mode: GameMode, previous?: TargetPosition): TargetSpawn {
    if (mode.motion) {
        const state = mode.motion.spawn(previous);

        return { position: mode.motion.toPosition(state), motion: state };
    }

    return { position: mode.nextTargetPosition(previous), motion: null };
}

interface FpsCanvasProps {
    /** Luật chơi: quyết định bóng kế tiếp xuất hiện ở đâu. */
    mode: GameMode;
    onHit: (position: WorldPoint, shot: ShotEvent) => void;
    onMiss: (shot: ShotEvent) => void;
    markers: HitMarkerStore;
    canShoot: boolean;
    /** radian mỗi count của chuột (từ cm/360 + DPI) */
    sensitivity: number;
    /** FOV ngang, độ */
    horizontalFov: number;
    /** 0 đến 1 */
    volume: number;
}

export default function FpsCanvas({
    mode,
    onHit,
    onMiss,
    markers,
    canShoot,
    sensitivity,
    horizontalFov,
    volume,
}: FpsCanvasProps) {
    const statsRef = useRef<HTMLSpanElement>(null);
    const targetRef = useRef<THREE.Mesh | null>(null);
    const hitPosition = useRef(new THREE.Vector3());
    const popStart = useRef(-Infinity);
    // Lúc quả bóng hiện tại xuất hiện (performance.now), để đo thời gian phản ứng
    const targetSpawnedAt = useRef(0);
    // Trạng thái chuyển động của bóng hiện tại (chỉ dùng khi mode có motion)
    const motionRef = useRef<TargetMotionState | null>(null);
    const [bursts] = useState(() => new ParticleBurstSystem());
    const [audio] = useState(() => new FpsAudio());

    // Trình duyệt chỉ cho phát âm thanh sau một thao tác người dùng: mở khoá ở lần bấm đầu tiên
    useEffect(() => {
        const unlock = () => audio.unlock();

        document.addEventListener("pointerdown", unlock);
        document.addEventListener("keydown", unlock);

        return () => {
            document.removeEventListener("pointerdown", unlock);
            document.removeEventListener("keydown", unlock);
            audio.dispose();
        };
    }, [audio]);

    useEffect(() => {
        audio.setVolume(volume);
    }, [audio, volume]);

    // Bóng đầu tiên "xuất hiện" đúng lúc lượt chơi bắt đầu (từ lúc đó mới được bắn)
    useEffect(() => {
        if (canShoot) targetSpawnedAt.current = performance.now();
    }, [canShoot]);

    const [initialSpawn] = useState(() => spawnTarget(mode));
    const [targetPosition, setTargetPosition] = useState<TargetPosition>(initialSpawn.position);

    useEffect(() => {
        motionRef.current = initialSpawn.motion;
    }, [initialSpawn]);

    const toShotEvent = useCallback(
        (shot: ShotInfo): ShotEvent => ({
            ...shot,
            reactionMs: shot.timestamp - targetSpawnedAt.current,
        }),
        [],
    );

    const handleTargetMiss = useCallback(
        (shot: ShotInfo) => {
            audio.playShot();
            onMiss(toShotEvent(shot));
        },
        [audio, onMiss, toShotEvent],
    );

    const handleTargetHit = useCallback((shot: ShotInfo) => {
        // Trúng thì chỉ phát tiếng trúng (không chồng tiếng bắn hụt lên).
        // Phát đầu tiên để độ trễ từ lúc bấm chuột là thấp nhất
        audio.playHit();

        const target = targetRef.current;

        // Lấy vị trí quả bóng TRƯỚC khi dời nó: dấu X và mảnh vỡ nằm đúng chỗ bóng vừa bị bắn
        target?.getWorldPosition(hitPosition.current);

        bursts.burst(hitPosition.current);
        onHit(hitPosition.current, toShotEvent(shot));

        const spawn = spawnTarget(mode, [
            hitPosition.current.x,
            hitPosition.current.y,
            hitPosition.current.z,
        ]);
        const next = spawn.position;

        motionRef.current = spawn.motion;

        // Dời bóng ngay trong lúc xử lý bắn (không chờ React render) để lần bắn sau
        // và khung hình kế tiếp đã thấy bóng ở vị trí mới
        if (target) {
            target.position.set(next[0], next[1], next[2]);
            target.scale.setScalar(POP_START_SCALE);
            popStart.current = performance.now();
            targetSpawnedAt.current = popStart.current;
        }

        // Giữ state đồng bộ với vị trí thật của mesh
        setTargetPosition(next);
    }, [onHit, bursts, audio, mode, toShotEvent]);

    return (
        <>
            <Canvas
                camera={{ position: PLAYER_EYE, fov: 75, near: 0.1, far: 100 }}
                gl={{ antialias: true, powerPreference: "high-performance", stencil: false }}
                dpr={[1, 1.5]}
            >
                <Suspense fallback={null}>
                    <color attach="background" args={["#11151d"]} />

                    <ambientLight intensity={1.2} />
                    <directionalLight position={[5, 10, 5]} intensity={2} />

                    <FpsArena targetRef={targetRef} targetPosition={targetPosition} />

                    <FpsShooting
                        targetRef={targetRef}
                        onHit={handleTargetHit}
                        onMiss={handleTargetMiss}
                        enabled={canShoot}
                    />

                    <TargetMotionDriver
                        targetRef={targetRef}
                        motionRef={motionRef}
                        motion={mode.motion}
                        active={canShoot}
                    />

                    <TargetPop targetRef={targetRef} popStartRef={popStart} />
                    <HitEffects system={bursts} />

                    <MouseLook sensitivity={sensitivity} />
                    <CameraFov horizontalFov={horizontalFov} />
                    <HitMarkers store={markers} />
                    <FrameStats targetRef={statsRef} />
                </Suspense>
            </Canvas>

            <span ref={statsRef} className="fps-stats" aria-hidden="true">
                -- FPS
            </span>
        </>
    );
}
