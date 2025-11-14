import React, { useEffect, useRef, useState } from 'react';
import { useHandGestures } from '../../hooks/useHandGestures';
import { GestureVisualizer } from '../../components/GestureVisualizer';
import { GameLayout } from '../../components/GameLayout';
import { Play, RotateCcw, ArrowUp, ArrowDown } from 'lucide-react';

const CANVAS_WIDTH = 800;
const CANVAS_HEIGHT = 400;
const GROUND_Y = 350;
const DINO_X = 50;
const DINO_SIZE = 40;

export const Runner = () => {
    const { videoRef, gesture } = useHandGestures();
    const canvasRef = useRef<HTMLCanvasElement>(null);

    const [gameState, setGameState] = useState<'start' | 'playing' | 'gameover'>('start');
    const [score, setScore] = useState(0);
    const [level, setLevel] = useState(1);

    const stateRef = useRef({
        dinoY: GROUND_Y - DINO_SIZE,
        velocity: 0,
        isJumping: false,
        isDucking: false,
        obstacles: [] as { x: number, type: 'cactus' | 'bird' }[],
        speed: 5,
        score: 0,
        isFetching: false
    });

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        let animationId: number;
        let frame = 0;

        const update = () => {
            if (gameState !== 'playing') return;
            const state = stateRef.current;
            frame++;

            // Gesture Control
            if (gesture) {
                if (gesture.direction === 'up' || (gesture.type === 'open_hand' && gesture.landmarks && gesture.landmarks[0][8].y < 0.3)) {
                    if (!state.isJumping) {
                        state.velocity = -12;
                        state.isJumping = true;
                    }
                }
                if (gesture.direction === 'down') {
                    state.isDucking = true;
                } else {
                    state.isDucking = false;
                }
            }

            // Physics
            state.dinoY += state.velocity;
            state.velocity += 0.6; // Gravity

            if (state.dinoY > GROUND_Y - DINO_SIZE) {
                state.dinoY = GROUND_Y - DINO_SIZE;
                state.velocity = 0;
                state.isJumping = false;
            }

            // Obstacles & Level Generation
            // We maintain a "virtual" x position for generation
            // But for simplicity, we'll just track the last obstacle's X

            const lastObstacleX = state.obstacles.length > 0
                ? state.obstacles[state.obstacles.length - 1].x
                : CANVAS_WIDTH;

            // Fetch new segment if we are running low on obstacles
            if (lastObstacleX < CANVAS_WIDTH * 2 && !state.isFetching) {
                state.isFetching = true;
                fetch('http://localhost:8000/runner/segment', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ level, speed: state.speed })
                })
                    .then(res => res.json())
                    .then(data => {
                        console.log("Runner: Fetched segment", data);
                        const offset = Math.max(CANVAS_WIDTH, lastObstacleX + 200);
                        const newObstacles = data.obstacles.map((obs: any) => ({
                            type: obs.type,
                            x: offset + obs.x_offset
                        }));
                        state.obstacles.push(...newObstacles);
                        state.isFetching = false;
                    })
                    .catch(err => {
                        console.error("Runner Gen Error", err);
                        state.isFetching = false;
                    });
            }

            // Level Up Logic
            // Speed increases every 100 points
            const currentLevel = Math.floor(state.score / 100) + 1;
            if (currentLevel > level) {
                setLevel(currentLevel);
                state.speed += 0.5; // Gentler speed increase
            }

            state.obstacles.forEach(obs => obs.x -= state.speed);
            state.obstacles = state.obstacles.filter(obs => obs.x > -100);

            // Collision
            const dinoRect = {
                x: DINO_X + 10, // Hitbox adjustment
                y: state.isDucking ? state.dinoY + 20 : state.dinoY + 5,
                w: DINO_SIZE - 20,
                h: state.isDucking ? DINO_SIZE - 25 : DINO_SIZE - 10
            };

            for (const obs of state.obstacles) {
                const obsRect = {
                    x: obs.x + 5,
                    y: obs.type === 'bird' ? GROUND_Y - 55 : GROUND_Y - 35,
                    w: 20,
                    h: obs.type === 'bird' ? 15 : 30
                };

                if (
                    dinoRect.x < obsRect.x + obsRect.w &&
                    dinoRect.x + dinoRect.w > obsRect.x &&
                    dinoRect.y < obsRect.y + obsRect.h &&
                    dinoRect.y + dinoRect.h > obsRect.y
                ) {
                    setGameState('gameover');
                }
            }

            // Score
            state.score += 0.1;
            setScore(Math.floor(state.score));
        };

        const draw = () => {
            const { width, height } = canvas;

            // Clear
            ctx.fillStyle = '#0f172a';
            ctx.fillRect(0, 0, width, height);

            // Ground
            ctx.fillStyle = '#334155';
            ctx.fillRect(0, GROUND_Y, width, 2);

            const state = stateRef.current;

            // Dino
            ctx.fillStyle = '#fbbf24'; // Amber 400
            ctx.shadowColor = '#fbbf24';
            ctx.shadowBlur = 10;
            if (state.isDucking) {
                ctx.fillRect(DINO_X, state.dinoY + 20, DINO_SIZE, DINO_SIZE - 20);
            } else {
                ctx.fillRect(DINO_X, state.dinoY, DINO_SIZE, DINO_SIZE);
            }
            ctx.shadowBlur = 0;

            // Obstacles
            state.obstacles.forEach(obs => {
                ctx.fillStyle = obs.type === 'bird' ? '#ef4444' : '#22c55e';
                ctx.shadowColor = obs.type === 'bird' ? '#ef4444' : '#22c55e';
                ctx.shadowBlur = 10;

                if (obs.type === 'bird') {
                    ctx.fillRect(obs.x, GROUND_Y - 60, 30, 20);
                } else {
                    ctx.fillRect(obs.x, GROUND_Y - 40, 30, 40);
                }
                ctx.shadowBlur = 0;
            });
        };

        const loop = () => {
            update();
            draw();
            animationId = requestAnimationFrame(loop);
        };
        loop();

        return () => cancelAnimationFrame(animationId);
    }, [gameState, gesture, level]);

    const resetGame = () => {
        stateRef.current = {
            dinoY: GROUND_Y - DINO_SIZE,
            velocity: 0,
            isJumping: false,
            isDucking: false,
            obstacles: [
                { type: 'cactus', x: 600 },
                { type: 'cactus', x: 900 },
                { type: 'bird', x: 1200 }
            ],
            speed: 5,
            score: 0,
            isFetching: false
        };
        setScore(0);
        setLevel(1);
        setGameState('playing');
    };

    return (
        <GameLayout title="Gesture Runner" score={score} level={level}>
            <div className="flex gap-8 items-center">
                <div className="glass-panel p-2 rounded-xl border border-slate-700 shadow-2xl relative">
                    <canvas
                        ref={canvasRef}
                        width={CANVAS_WIDTH}
                        height={CANVAS_HEIGHT}
                        className="bg-slate-900 rounded-lg"
                    />

                    {gameState === 'start' && (
                        <div className="absolute inset-0 flex items-center justify-center bg-black/60 backdrop-blur-sm rounded-lg">
                            <button
                                onClick={() => setGameState('playing')}
                                className="btn-primary flex items-center gap-3 px-8 py-4 text-xl"
                            >
                                <Play size={24} />
                                Start Run
                            </button>
                        </div>
                    )}

                    {gameState === 'gameover' && (
                        <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/80 backdrop-blur-sm rounded-lg text-white">
                            <h3 className="text-3xl font-bold mb-2 text-red-500">Game Over</h3>
                            <p className="mb-6 text-slate-300">Final Score: {score}</p>
                            <button
                                onClick={resetGame}
                                className="btn-primary flex items-center gap-2"
                            >
                                <RotateCcw size={20} />
                                Try Again
                            </button>
                        </div>
                    )}
                </div>

                <div className="w-[300px] flex flex-col gap-6">
                    <div className="glass-panel p-6 rounded-xl">
                        <h3 className="text-xl font-bold mb-4 text-white">Stats</h3>
                        <div className="flex justify-between items-center mb-2">
                            <span className="text-slate-400">Score</span>
                            <span className="text-2xl font-bold text-green-400">{score}</span>
                        </div>
                        <div className="flex justify-between items-center">
                            <span className="text-slate-400">Level</span>
                            <span className="text-2xl font-bold text-blue-400">{level}</span>
                        </div>
                        <div className="mt-4 text-xs text-slate-500">
                            Speed increases every 100 points!
                        </div>
                    </div>

                    {/* Camera Feed */}
                    <div className="relative rounded-xl overflow-hidden border-2 border-slate-700 aspect-video bg-black shadow-lg">
                        <video ref={videoRef} className="w-full h-full object-cover transform -scale-x-100" autoPlay playsInline muted />
                        <GestureVisualizer gesture={gesture} videoRef={videoRef} />
                    </div>

                    <div className="bg-slate-800 p-4 rounded-lg text-white">
                        <h3 className="font-bold mb-2">Controls</h3>
                        <ul className="text-sm space-y-2 text-slate-300">
                            <li className="flex items-center gap-2"><ArrowUp size={16} className="text-blue-400" /> <b>Point Up</b>: Jump</li>
                            <li className="flex items-center gap-2"><ArrowDown size={16} className="text-blue-400" /> <b>Point Down</b>: Duck</li>
                        </ul>
                    </div>
                </div>
            </div>
        </GameLayout>
    );
};
