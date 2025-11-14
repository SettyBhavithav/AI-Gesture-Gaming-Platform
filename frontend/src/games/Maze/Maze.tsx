import React, { useEffect, useRef, useState, useCallback } from 'react';
import { useHandGestures } from '../../hooks/useHandGestures';
import { GestureVisualizer } from '../../components/GestureVisualizer';
import { GameLayout } from '../../components/GameLayout';
import { FastForward, RotateCcw, Home, ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';

type Difficulty = 'Easy' | 'Medium' | 'Hard';

const DIFFICULTY_SETTINGS = {
    Easy: { rows: 15, cols: 20 },
    Medium: { rows: 25, cols: 35 },
    Hard: { rows: 35, cols: 50 }
};

export const Maze = () => {
    const { videoRef, gesture } = useHandGestures();
    const canvasRef = useRef<HTMLCanvasElement>(null);

    // Game State
    const [level, setLevel] = useState(1);
    const [difficulty, setDifficulty] = useState<Difficulty>('Easy');
    const [playerPos, setPlayerPos] = useState({ x: 0, y: 0 });
    const [grid, setGrid] = useState<number[][]>([]); // 0: Wall, 1: Path, 2: Start, 3: End
    const [isAutoSolving, setIsAutoSolving] = useState(false);
    const [showWinModal, setShowWinModal] = useState(false);
    // Dynamic Sizing
    const { rows, cols } = DIFFICULTY_SETTINGS[difficulty];
    const [cellSize, setCellSize] = useState(30);

    // Calculate optimal cell size to fit screen
    useEffect(() => {
        const updateSize = () => {
            const maxWidth = window.innerWidth - 400; // Sidebar + padding
            const maxHeight = window.innerHeight - 200; // Header + padding

            const sizeX = Math.floor(maxWidth / cols);
            const sizeY = Math.floor(maxHeight / rows);

            setCellSize(Math.min(sizeX, sizeY, 40)); // Max 40px
        };
        updateSize();
        window.addEventListener('resize', updateSize);
        return () => window.removeEventListener('resize', updateSize);
    }, [rows, cols]);

    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    // Initialize Maze (Fetch from Backend)
    const generateMaze = useCallback(async () => {
        setIsLoading(true);
        setError(null);
        try {
            const res = await fetch('http://localhost:8000/maze/generate', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ rows, cols }),
            });
            if (!res.ok) throw new Error("Failed to fetch maze");
            const data = await res.json();

            setGrid(data.grid);
            setPlayerPos({ x: 1, y: 1 });
            setShowWinModal(false);
            setIsAutoSolving(false);
        } catch (err) {
            console.error("Failed to generate maze:", err);
            setError("Failed to load maze. Is the backend running?");
        } finally {
            setIsLoading(false);
        }
    }, [rows, cols, level]); // Re-generate on level change

    useEffect(() => {
        generateMaze();
    }, [generateMaze]);

    // AI Solver (Fetch from Backend)
    const solveMaze = async () => {
        setIsAutoSolving(true);

        try {
            const res = await fetch('http://localhost:8000/maze/solve', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    grid,
                    start: { x: playerPos.x, y: playerPos.y },
                    end: { x: cols - 2, y: rows - 2 }
                }),
            });
            const data = await res.json();

            if (data.path && data.path.length > 0) {
                animateSolution(data.path);
            } else {
                setIsAutoSolving(false);
            }
        } catch (err) {
            console.error("Failed to solve maze:", err);
            setIsAutoSolving(false);
        }
    };

    const animateSolution = (path: { x: number, y: number }[]) => {
        let i = 0;
        const interval = setInterval(() => {
            if (i >= path.length) {
                clearInterval(interval);
                setIsAutoSolving(false);
                handleWin();
                return;
            }
            setPlayerPos(path[i]);
            i++;
        }, 30); // Speed of auto-solve
    };

    const handleWin = () => {
        setShowWinModal(true);
    };

    const nextLevel = () => {
        setLevel(l => l + 1);
        // generateMaze will trigger via useEffect dependency on 'level'
    };

    // Gesture Control
    useEffect(() => {
        if (isAutoSolving || showWinModal || !gesture) return;

        let dx = 0;
        let dy = 0;

        if (gesture.type === 'point' || gesture.type === 'open_hand') {
            if (gesture.direction === 'up') dy = -1;
            if (gesture.direction === 'down') dy = 1;
            if (gesture.direction === 'left') dx = -1;
            if (gesture.direction === 'right') dx = 1;
        }

        if (dx !== 0 || dy !== 0) {
            const nx = playerPos.x + dx;
            const ny = playerPos.y + dy;

            if (nx >= 0 && nx < cols && ny >= 0 && ny < rows && grid[ny][nx] !== 0) {
                setPlayerPos({ x: nx, y: ny });

                // Check Win
                if (nx === cols - 2 && ny === rows - 2) {
                    handleWin();
                }
            }
        }
    }, [gesture, grid, playerPos, isAutoSolving, showWinModal, cols, rows]);

    // Drawing
    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        // Clear
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        // Draw Maze
        for (let y = 0; y < rows; y++) {
            for (let x = 0; x < cols; x++) {
                if (grid[y] && grid[y][x] === 0) {
                    ctx.fillStyle = '#334155'; // Wall
                    ctx.fillRect(x * cellSize, y * cellSize, cellSize, cellSize);
                } else if (grid[y] && grid[y][x] === 3) {
                    ctx.fillStyle = '#10b981'; // End
                    ctx.fillRect(x * cellSize, y * cellSize, cellSize, cellSize);
                }
            }
        }

        // Draw Player
        ctx.fillStyle = '#3b82f6';
        ctx.beginPath();
        ctx.arc(
            playerPos.x * cellSize + cellSize / 2,
            playerPos.y * cellSize + cellSize / 2,
            cellSize / 3,
            0,
            Math.PI * 2
        );
        ctx.fill();

    }, [grid, playerPos, rows, cols, cellSize]);

    return (
        <GameLayout title="AI Maze Solver" level={level}>
            <div className="flex gap-8 items-start justify-center w-full">
                <div className="flex flex-col gap-4 w-[300px] shrink-0">
                    <div className="glass-panel p-4 rounded-xl">
                        <h3 className="text-lg font-bold mb-4 text-slate-300">Settings</h3>

                        <div className="flex flex-col gap-2 mb-6">
                            <label className="text-xs uppercase font-bold text-slate-500">Difficulty</label>
                            <div className="flex gap-2">
                                {(['Easy', 'Medium', 'Hard'] as Difficulty[]).map(d => (
                                    <button
                                        key={d}
                                        onClick={() => setDifficulty(d)}
                                        className={`px-3 py-1 rounded-lg text-sm font-bold transition-colors ${difficulty === d ? 'bg-blue-600 text-white' : 'bg-slate-800 text-slate-400 hover:bg-slate-700'}`}
                                    >
                                        {d}
                                    </button>
                                ))}
                            </div>
                        </div>

                        <div className="flex flex-col gap-2">
                            <button
                                onClick={solveMaze}
                                disabled={isAutoSolving || showWinModal}
                                className="btn-primary flex items-center justify-center gap-2 w-full"
                            >
                                <FastForward size={18} />
                                {isAutoSolving ? 'Solving...' : 'Auto Solve'}
                            </button>
                            <button
                                onClick={generateMaze}
                                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg font-bold flex items-center justify-center gap-2 transition-colors"
                            >
                                <RotateCcw size={18} />
                                <span className="text-sm">Reset</span>
                            </button>
                        </div>
                    </div>

                    {/* Camera Feed */}
                    <div className="relative rounded-xl overflow-hidden border-2 border-slate-700 aspect-video bg-black shadow-lg">
                        <video ref={videoRef} className="w-full h-full object-cover transform -scale-x-100" autoPlay playsInline muted />
                        <GestureVisualizer gesture={gesture} videoRef={videoRef} />
                        <div className="absolute bottom-2 left-2 bg-black/60 px-2 py-1 rounded text-xs text-white font-mono">
                            {gesture?.type || 'Searching...'}
                        </div>
                    </div>

                    <div className="bg-slate-800 p-4 rounded-lg text-white">
                        <h3 className="font-bold mb-2">Controls</h3>
                        <ul className="text-sm space-y-2 text-slate-300">
                            <li>👆 <b>Point</b>: Move Player</li>
                            <li>✋ <b>Move Hand</b>: Guide Direction</li>
                        </ul>
                    </div>
                </div>

                <div className="glass-panel p-2 rounded-xl border border-slate-700 shadow-2xl relative" style={{ width: cols * cellSize + 16, height: rows * cellSize + 16 }}>
                    <canvas
                        ref={canvasRef}
                        width={cols * cellSize}
                        height={rows * cellSize}
                        className="bg-slate-900 rounded-lg"
                    />

                    {/* Loading Overlay */}
                    {isLoading && (
                        <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-900/90 rounded-lg z-20">
                            <div className="w-12 h-12 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mb-4"></div>
                            <p className="text-blue-400 font-bold">Generating Maze...</p>
                        </div>
                    )}

                    {/* Error Overlay */}
                    {error && (
                        <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-900/90 rounded-lg z-20">
                            <p className="text-red-500 font-bold mb-4">{error}</p>
                            <button
                                onClick={generateMaze}
                                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-500"
                            >
                                Retry
                            </button>
                        </div>
                    )}

                    {/* Win Modal */}
                    {showWinModal && (
                        <div className="absolute inset-0 z-10 flex items-center justify-center bg-black/80 backdrop-blur-sm rounded-lg">
                            <div className="bg-slate-900 border border-slate-700 p-8 rounded-2xl text-center shadow-2xl transform scale-110">
                                <h2 className="text-4xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-green-400 to-emerald-600 mb-2">
                                    Level Complete!
                                </h2>
                                <p className="text-slate-400 mb-8">You conquered the maze.</p>

                                <div className="flex gap-4 justify-center">
                                    <Link to="/" className="px-6 py-3 bg-slate-800 hover:bg-slate-700 text-white rounded-xl font-bold flex items-center gap-2 transition-all">
                                        <Home size={20} />
                                        Home
                                    </Link>
                                    <button
                                        onClick={nextLevel}
                                        className="px-8 py-3 bg-blue-600 hover:bg-blue-500 text-white rounded-xl font-bold flex items-center gap-2 shadow-lg shadow-blue-500/20 transition-all hover:scale-105"
                                    >
                                        Next Level
                                        <ArrowRight size={20} />
                                    </button>
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </GameLayout>
    );
};
