import React, { useEffect, useRef, useState } from 'react';
import { useHandGestures, Direction } from '../../hooks/useHandGestures';
import { GestureVisualizer } from '../../components/GestureVisualizer';
import { GameLayout } from '../../components/GameLayout';
import { Play, RotateCcw } from 'lucide-react';

const GRID_SIZE = 20;
const TILE_SIZE = 25;

export const Snake = () => {
    const { videoRef, gesture } = useHandGestures();
    const canvasRef = useRef<HTMLCanvasElement>(null);

    // Game State
    const [snake, setSnake] = useState<{ x: number, y: number }[]>([{ x: 10, y: 10 }]);
    const [food, setFood] = useState({ x: 15, y: 15 });
    const [direction, setDirection] = useState<Direction>('right');
    const [score, setScore] = useState(0);
    const [level, setLevel] = useState(1);
    const [gameOver, setGameOver] = useState(false);
    const [isPaused, setIsPaused] = useState(false);
    const [gameStarted, setGameStarted] = useState(false);

    const [isAutoPlay, setIsAutoPlay] = useState(false);

    // Speed based on level (faster for AI)
    const getSpeed = () => isAutoPlay ? 50 : Math.max(50, 200 - (level - 1) * 20);

    // Gesture Control (Palm Joystick)
    const [palmPos, setPalmPos] = useState({ x: 0.5, y: 0.5 }); // Normalized 0-1

    useEffect(() => {
        if (isAutoPlay) return;

        if (gesture && gesture.landmarks && gesture.landmarks[0]) {
            // Use Middle Finger MCP (Landmark 9) as Palm Center approximation
            const palm = gesture.landmarks[0][9];

            // Mirror X
            const x = 1 - palm.x;
            const y = palm.y;
            setPalmPos({ x, y });

            // Dead Zone Logic (Center 20%)
            // X: 0.4 - 0.6 is neutral
            // Y: 0.4 - 0.6 is neutral

            let newDir: Direction | null = null;

            if (x < 0.4) newDir = 'left';
            else if (x > 0.6) newDir = 'right';
            else if (y < 0.4) newDir = 'up';
            else if (y > 0.6) newDir = 'down';

            if (newDir) {
                setDirection(prev => {
                    // Prevent 180 turns
                    if (
                        (prev === 'up' && newDir !== 'down') ||
                        (prev === 'down' && newDir !== 'up') ||
                        (prev === 'left' && newDir !== 'right') ||
                        (prev === 'right' && newDir !== 'left')
                    ) {
                        return newDir;
                    }
                    return prev;
                });
            }
        }

        if (gesture && gesture.type === 'fist') {
            setIsPaused(true);
        } else if (gesture && gesture.type === 'open_hand') {
            setIsPaused(false);
        }
    }, [gesture, isAutoPlay]);

    // Game Loop
    useEffect(() => {
        if (gameOver || isPaused || !gameStarted) return;

        const moveSnake = async () => {
            let nextDir = direction;

            if (isAutoPlay) {
                try {
                    const res = await fetch('http://localhost:8000/snake/next-move', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                            snake,
                            food,
                            rows: GRID_SIZE,
                            cols: GRID_SIZE
                        }),
                    });
                    const data = await res.json();
                    if (data.direction) {
                        nextDir = data.direction.toLowerCase() as Direction;
                        setDirection(nextDir);
                    }
                } catch (err) {
                    console.error("AI Fetch Error", err);
                }
            }

            setSnake(prevSnake => {
                const head = { ...prevSnake[0] };

                switch (nextDir) {
                    case 'up': head.y -= 1; break;
                    case 'down': head.y += 1; break;
                    case 'left': head.x -= 1; break;
                    case 'right': head.x += 1; break;
                }

                // Wall collision
                if (head.x < 0 || head.x >= GRID_SIZE || head.y < 0 || head.y >= GRID_SIZE) {
                    setGameOver(true);
                    return prevSnake;
                }

                // Self collision
                if (prevSnake.some(segment => segment.x === head.x && segment.y === head.y)) {
                    setGameOver(true);
                    return prevSnake;
                }

                const newSnake = [head, ...prevSnake];

                // Eat food
                if (head.x === food.x && head.y === food.y) {
                    const newScore = score + 1;
                    setScore(newScore);

                    // Level Up every 5 points
                    if (newScore % 5 === 0) {
                        setLevel(l => l + 1);
                    }

                    setFood({
                        x: Math.floor(Math.random() * GRID_SIZE),
                        y: Math.floor(Math.random() * GRID_SIZE)
                    });
                } else {
                    newSnake.pop();
                }

                return newSnake;
            });
        };

        const gameInterval = setInterval(moveSnake, getSpeed());
        return () => clearInterval(gameInterval);
    }, [direction, food, gameOver, isPaused, gameStarted, level, score, isAutoPlay, snake]);

    // Drawing
    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        // Clear
        ctx.fillStyle = '#020617'; // Darker background
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        // Draw Grid (Neon Style)
        ctx.strokeStyle = '#1e293b';
        ctx.lineWidth = 1;
        for (let i = 0; i <= GRID_SIZE; i++) {
            ctx.beginPath();
            ctx.moveTo(i * TILE_SIZE, 0);
            ctx.lineTo(i * TILE_SIZE, canvas.height);
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(0, i * TILE_SIZE);
            ctx.lineTo(canvas.width, i * TILE_SIZE);
            ctx.stroke();
        }

        // Draw Snake (Neon Glow)
        snake.forEach((segment, i) => {
            ctx.fillStyle = i === 0 ? '#4ade80' : '#22c55e';
            ctx.shadowColor = '#22c55e';
            ctx.shadowBlur = 20; // Strong glow
            ctx.fillRect(segment.x * TILE_SIZE, segment.y * TILE_SIZE, TILE_SIZE - 2, TILE_SIZE - 2);
            ctx.shadowBlur = 0;
        });

        // Draw Food (Neon Glow)
        ctx.fillStyle = '#f43f5e';
        ctx.shadowColor = '#f43f5e';
        ctx.shadowBlur = 20;
        ctx.beginPath();
        ctx.arc(
            food.x * TILE_SIZE + TILE_SIZE / 2,
            food.y * TILE_SIZE + TILE_SIZE / 2,
            TILE_SIZE / 2 - 4,
            0,
            2 * Math.PI
        );
        ctx.fill();
        ctx.shadowBlur = 0;

    }, [snake, food]);

    const restartGame = () => {
        setSnake([{ x: 10, y: 10 }]);
        setScore(0);
        setLevel(1);
        setGameOver(false);
        setDirection('right');
        setGameStarted(true);
    };

    return (
        <GameLayout title="Gesture Snake" score={score} level={level}>
            <div className="flex gap-8 items-center">
                <div className="glass-panel p-2 rounded-xl border border-slate-700 shadow-2xl relative">
                    <canvas
                        ref={canvasRef}
                        width={GRID_SIZE * TILE_SIZE}
                        height={GRID_SIZE * TILE_SIZE}
                        className="bg-slate-950 rounded-lg shadow-[0_0_50px_rgba(34,197,94,0.1)]"
                    />

                    {!gameStarted && !gameOver && (
                        <div className="absolute inset-0 flex items-center justify-center bg-black/60 backdrop-blur-sm rounded-lg">
                            <button
                                onClick={() => setGameStarted(true)}
                                className="btn-primary flex items-center gap-3 px-8 py-4 text-xl"
                            >
                                <Play size={24} />
                                Start Game
                            </button>
                        </div>
                    )}

                    {gameOver && (
                        <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/80 backdrop-blur-sm rounded-lg text-white">
                            <h3 className="text-3xl font-bold mb-2 text-red-500">Game Over</h3>
                            <p className="mb-6 text-slate-300">Final Score: {score}</p>
                            <button
                                onClick={restartGame}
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
                            Speed increases every 5 points!
                        </div>
                    </div>

                    {/* Camera Feed with Overlay */}
                    <div className="relative rounded-xl overflow-hidden border-2 border-slate-700 aspect-video bg-black shadow-lg">
                        <video ref={videoRef} className="w-full h-full object-cover transform -scale-x-100" autoPlay playsInline muted />
                        <GestureVisualizer gesture={gesture} videoRef={videoRef} />

                        {/* Palm Joystick Overlay */}
                        {!isAutoPlay && (
                            <>
                                {/* Neutral Zone Box */}
                                <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-[20%] h-[20%] border-2 border-white/30 rounded-lg pointer-events-none"></div>
                                {/* Crosshair */}
                                <div className="absolute top-1/2 left-0 w-full h-[1px] bg-white/10 pointer-events-none"></div>
                                <div className="absolute top-0 left-1/2 w-[1px] h-full bg-white/10 pointer-events-none"></div>
                                {/* Palm Cursor */}
                                <div
                                    className="absolute w-4 h-4 bg-blue-500 rounded-full shadow-[0_0_10px_rgba(59,130,246,0.8)] transition-all duration-75 pointer-events-none"
                                    style={{
                                        left: `${palmPos.x * 100}%`,
                                        top: `${palmPos.y * 100}%`,
                                        transform: 'translate(-50%, -50%)'
                                    }}
                                />
                            </>
                        )}
                    </div>

                    <div className="bg-slate-800 p-4 rounded-lg text-white">
                        <h3 className="font-bold mb-2">Controls</h3>
                        <ul className="text-sm space-y-2 text-slate-300">
                            <li>✋ <b>Move Hand</b>: Virtual Joystick</li>
                            <li>✊ <b>Fist</b>: Pause</li>
                        </ul>
                    </div>

                    <button
                        onClick={() => setIsAutoPlay(!isAutoPlay)}
                        className={`w-full py-3 rounded-xl font-bold transition-all ${isAutoPlay ? 'bg-purple-600 text-white shadow-lg shadow-purple-500/30' : 'bg-slate-800 text-slate-400 hover:bg-slate-700'}`}
                    >
                        {isAutoPlay ? '🤖 AI Playing...' : '🤖 Auto Play'}
                    </button>
                </div>
            </div>
        </GameLayout>
    );
};
