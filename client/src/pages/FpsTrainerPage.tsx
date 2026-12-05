import { memo, useCallback, useRef, useState } from "react";
import type { Screen } from "../types/game";
import FpsCanvas from "../components/aim3D/FpsCanvas";
import FpsCrosshair from "../components/aim3D/FpsCrosshair";
import FpsResults from "../components/aim3D/FpsResults";
import FpsSettingsPanel from "../components/aim3D/FpsSettingsPanel";
import { LOW_TIME_SECONDS } from "../constants/fps";
import { useFpsSession } from "../hooks/useFpsSession";
import { useFpsSettings } from "../hooks/useFpsSettings";
import { GAME_MODES, getModeById } from "../modes";
import type { GameMode, ShotEvent, ShotSummary } from "../types/fpsGame";
import { calcAccuracy } from "../utils/fpsScore";
import { loadBestScore, loadModeId, saveBestScore, saveModeId } from "../utils/fpsStorage";
import { HitMarkerStore, type WorldPoint } from "../utils/hitMarkerStore";
import { ShotLog, summarizeShots } from "../utils/shotLog";
import "./FpsTrainerPage.css";

// memo: bắn trúng làm page render lại (đổi điểm), nhưng canvas 3D không cần render theo
const StableFpsCanvas = memo(FpsCanvas);

interface FpsTrainerPageProps {
    onNavigate: (screen: Screen) => void;
}

function FpsTrainerPage({ onNavigate }: FpsTrainerPageProps) {
    const [hits, setHits] = useState(0);
    const [misses, setMisses] = useState(0);
    // Các object mode là hằng số module nên tham chiếu ổn định, memo canvas không bị render lại vô ích
    const [mode, setMode] = useState<GameMode>(() => getModeById(loadModeId()));
    const [best, setBest] = useState(() => loadBestScore(mode.bestScoreKey));
    const [rawScore, setRawScore] = useState(0);
    const [isNewBest, setIsNewBest] = useState(false);
    const [markers] = useState(() => new HitMarkerStore());
    const [shotLog] = useState(() => new ShotLog());
    const [summary, setSummary] = useState<ShotSummary | null>(null);
    const { settings, update, reset, radiansPerCount } = useFpsSettings();
    const [settingsOpen, setSettingsOpen] = useState(false);

    const setHitLayer = useCallback(
        (element: HTMLDivElement | null) => {
            markers.setContainer(element);
        },
        [markers],
    );

    // Bản sao của hits/misses/best để callback hết giờ đọc được giá trị mới nhất
    const statsRef = useRef({ hits: 0, misses: 0, score: 0 });
    const bestRef = useRef(best);

    const resetRound = useCallback(() => {
        statsRef.current = { hits: 0, misses: 0, score: 0 };
        setRawScore(0);
        shotLog.reset();
        setSummary(null);
        setHits(0);
        setMisses(0);
        setIsNewBest(false);
    }, [shotLog]);

    const startShotLog = useCallback(() => {
        shotLog.start(performance.now());
    }, [shotLog]);

    const finishRound = useCallback(() => {
        const score = Math.max(0, statsRef.current.score);

        setSummary(summarizeShots(shotLog.shots));

        if (score > bestRef.current) {
            bestRef.current = score;
            saveBestScore(score, mode.bestScoreKey);
            setBest(score);
            setIsNewBest(true);
        }
    }, [shotLog, mode]);

    const { phase, count, timeLeft, phaseRef, restart, exit } = useFpsSession({
        roundSeconds: mode.roundSeconds,
        onCountdownStart: resetRound,
        onPlayStart: startShotLog,
        onFinish: finishRound,
    });

    // Chỉ tính điểm khi đang trong giờ chơi. position = vị trí quả bóng trong thế giới 3D.
    const handleHit = useCallback((position: WorldPoint, shot: ShotEvent) => {
        if (phaseRef.current !== "playing") return;

        shotLog.record(shot);

        const points = mode.scoreShot(shot);

        statsRef.current.hits += 1;
        statsRef.current.score += points;
        setHits((prev) => prev + 1);
        setRawScore((prev) => prev + points);
        markers.add(position);
    }, [phaseRef, markers, shotLog, mode]);

    const handleMiss = useCallback((shot: ShotEvent) => {
        if (phaseRef.current !== "playing") return;

        shotLog.record(shot);

        const points = mode.scoreShot(shot);

        statsRef.current.misses += 1;
        statsRef.current.score += points;
        setMisses((prev) => prev + 1);
        setRawScore((prev) => prev + points);
    }, [phaseRef, shotLog, mode]);

    // Đổi chế độ chỉ làm được ở màn chờ; điểm cao tải theo từng chế độ
    const selectMode = useCallback((next: GameMode) => {
        saveModeId(next.id);
        setMode(next);

        const nextBest = loadBestScore(next.bestScoreKey);

        bestRef.current = nextBest;
        setBest(nextBest);
    }, []);

    const score = Math.max(0, rawScore);
    const accuracy = calcAccuracy(hits, misses);
    const isLowTime = phase === "playing" && timeLeft <= LOW_TIME_SECONDS;

    return (
        <section className="play-screen fps-screen">
            <header className="fps-toolbar">
                <button
                    type="button"
                    onClick={() => onNavigate("games")}
                >
                    ← Back
                </button>

                <div className="fps-title">
                    <h1>FPS Trainer</h1>
                    <span>3D Aim Training</span>
                </div>

                <span className="fps-status">PROTOTYPE</span>
            </header>

            <div id="fps-arena" className="fps-arena">
                <StableFpsCanvas
                    // đổi chế độ thì dựng lại canvas để bóng đầu tiên sinh theo luật mới
                    key={mode.id}
                    mode={mode}
                    onHit={handleHit}
                    onMiss={handleMiss}
                    markers={markers}
                    canShoot={phase === "playing"}
                    sensitivity={radiansPerCount}
                    horizontalFov={settings.horizontalFov}
                    volume={settings.volume / 100}
                />

                <FpsCrosshair settings={settings} />

                {/* Lớp chứa các dấu X bắn trúng (HitMarkers trong canvas đặt vị trí từng frame) */}
                <div className="fps-hit-layer" ref={setHitLayer} aria-hidden="true" />

                <div className="fps-hud">
                    <div className="fps-hud-side">
                        <div className="fps-hud-item">
                            <span>SCORE</span>
                            <strong>{score}</strong>
                        </div>

                        <div className="fps-hud-item">
                            <span>ACCURACY</span>
                            <strong>{accuracy.toFixed(1)}%</strong>
                        </div>
                    </div>

                    <div className={isLowTime ? "fps-timer is-low" : "fps-timer"}>
                        <span>TIME</span>
                        <strong>{timeLeft}</strong>
                    </div>

                    <div className="fps-hud-side is-right">
                        <div className="fps-hud-item">
                            <span>HITS</span>
                            <strong>{hits}</strong>
                        </div>

                        <div className="fps-hud-item">
                            <span>MISSES</span>
                            <strong>{misses}</strong>
                        </div>
                    </div>
                </div>

                {phase === "idle" && (
                    <div className="fps-instructions">
                        <h2>FPS Trainer 3D</h2>
                        <p>{mode.description} You have {mode.roundSeconds} seconds.</p>
                        <p>Click to go fullscreen and start. Press ESC to exit.</p>
                        {best > 0 && <p>Best score: {best}</p>}
                    </div>
                )}

                {phase === "idle" && !settingsOpen && (
                    <div className="fps-mode-picker" data-no-lock>
                        <div className="fps-segmented" role="group" aria-label="Game mode">
                            {GAME_MODES.map((option) => (
                                <button
                                    key={option.id}
                                    type="button"
                                    className={option.id === mode.id ? "is-active" : ""}
                                    aria-pressed={option.id === mode.id}
                                    onClick={() => selectMode(option)}
                                >
                                    {option.name}
                                </button>
                            ))}
                        </div>
                    </div>
                )}

                {phase === "idle" && !settingsOpen && (
                    <button
                        type="button"
                        className="fps-settings-button"
                        data-no-lock
                        onClick={() => setSettingsOpen(true)}
                    >
                        Settings
                    </button>
                )}

                {phase === "idle" && settingsOpen && (
                    <FpsSettingsPanel
                        settings={settings}
                        onChange={update}
                        onReset={reset}
                        onClose={() => setSettingsOpen(false)}
                    />
                )}

                {phase === "countdown" && (
                    <div className="fps-countdown" role="status" aria-live="assertive">
                        <span key={count}>{count}</span>
                    </div>
                )}

                {phase === "finished" && (
                    <FpsResults
                        score={score}
                        best={best}
                        isNewBest={isNewBest}
                        hits={hits}
                        misses={misses}
                        accuracy={accuracy}
                        summary={summary}
                        showFlick={mode.showFlickStat}
                        onRestart={restart}
                        onExit={exit}
                    />
                )}
            </div>
        </section>
    );
}

export default FpsTrainerPage;
