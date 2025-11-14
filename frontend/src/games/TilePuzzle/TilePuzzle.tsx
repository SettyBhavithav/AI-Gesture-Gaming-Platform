import React, { useEffect, useRef, useState } from 'react';
import { useHandGestures } from '../../hooks/useHandGestures';
import { GestureVisualizer } from '../../components/GestureVisualizer';
import { GameLayout } from '../../components/GameLayout';
import { Play, RotateCcw, MousePointer2, ArrowRight } from 'lucide-react';

export const TilePuzzle = () => {
    const { videoRef, gesture } = useHandGestures();
    const [tiles, setTiles] = useState<number[]>([]);
    const [emptyIndex, setEmptyIndex] = useState(0);
    const [isSolved, setIsSolved] = useState(false);
    const [cursor, setCursor] = useState({ x: 0, y: 0 });
    const [level, setLevel] = useState(1);
    const [moves, setMoves] = useState(0);
    const [gameStarted, setGameStarted] = useState(false);
    const [showWin, setShowWin] = useState(false);

    // Level Config
    const getGridSize = (lvl: number) => {
        if (lvl === 1) return 3; // 3x3
        if (lvl === 2) return 4; // 4x4
        return 5; // 5x5
    };

    const size = getGridSize(level);

    // Initialize
    useEffect(() => {
        if (gameStarted) {
            shuffleBoard();
        }
    }, [level, gameStarted]);

    const shuffleBoard = async () => {
        try {
            const res = await fetch('http://localhost:8000/puzzle/generate', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ size }),
            });
            const data = await res.json();

            // Flatten the 2D grid from backend
            const flatTiles = data.grid.flat();
            setTiles(flatTiles);
            setEmptyIndex(flatTiles.indexOf(0));

            setIsSolved(false);
            setMoves(0);
            setShowWin(false);
        } catch (err) {
            console.error("Failed to generate puzzle:", err);
        }
    };

    const moveTile = (index: number) => {
        if (isSolved || !gameStarted) return;

        // Check adjacency
        const isAdjacent =
            (Math.abs(index - emptyIndex) === 1 && Math.floor(index / size) === Math.floor(emptyIndex / size)) ||
            Math.abs(index - emptyIndex) === size;

        if (isAdjacent) {
            const newTiles = [...tiles];
            [newTiles[index], newTiles[emptyIndex]] = [newTiles[emptyIndex], newTiles[index]];
            setTiles(newTiles);
            setEmptyIndex(index);
            setMoves(m => m + 1);
            checkWin(newTiles);
        }
    };

    const checkWin = (currentTiles: number[]) => {
        const win = currentTiles.every((val, i) => val === 0 || val === i + 1);
        if (win) {
            setIsSolved(true);
            setTimeout(() => setShowWin(true), 500);
        }
    };

    const nextLevel = () => {
        setLevel(l => l + 1);
        setShowWin(false);
    };

    // Gesture Control: Red Dot Cursor
    useEffect(() => {
        if (!gesture || !gesture.landmarks || !gesture.landmarks[0]) return;

        // 1. Update Cursor Position (Index Finger Tip)
        const tip = gesture.landmarks[0][8];
        const x = (1 - tip.x) * window.innerWidth; // Mirror
        const y = tip.y * window.innerHeight;
        setCursor({ x, y });

        // Pinch to Click
        if (gesture.type === 'pinch') {
            const element = document.elementFromPoint(x, y);
            if (element) {
                const tileIndex = element.getAttribute('data-index');
                if (tileIndex) {
                    moveTile(parseInt(tileIndex));
                }
            }
        }

    }, [gesture, tiles, emptyIndex, isSolved, size]);

    return (
        <GameLayout title="Gesture Puzzle" level={level} score={moves}>
            {/* Red Dot Cursor */}
            <div
                className="fixed w-6 h-6 bg-red-500 rounded-full shadow-[0_0_20px_rgba(239,68,68,0.8)] pointer-events-none z-50 transition-transform duration-75"
                style={{ left: cursor.x, top: cursor.y, transform: 'translate(-50%, -50%)' }}
            />

            <div className="flex gap-12 items-center justify-center">
                <div className="glass-panel p-6 rounded-2xl shadow-2xl relative min-h-[500px] min-w-[500px] flex items-center justify-center">
                    {!gameStarted ? (
                        <div className="text-center">
                            <h3 className="text-2xl font-bold text-white mb-6">Ready to solve?</h3>
                            <button
                                onClick={() => setGameStarted(true)}
                                className="btn-primary flex items-center gap-3 px-8 py-4 text-xl mx-auto"
                            >
                                <Play size={24} />
                                Start Game
                            </button>
                        </div>
                    ) : (
                        <div
                            className="grid gap-2 bg-slate-800 p-2 rounded-xl"
                            style={{
                                gridTemplateColumns: `repeat(${size}, 1fr)`,
                                width: '500px',
                                height: '500px'
                            }}
                        >
                            {tiles.map((tile, i) => (
                                <div
                                    key={i}
                                    data-index={i}
                                    onClick={() => moveTile(i)}
                                    className={`
                                        flex items-center justify-center font-bold rounded-lg cursor-pointer transition-all duration-200
                                        ${tile === 0 ? 'invisible' : 'bg-gradient-to-br from-blue-500 to-blue-700 text-white shadow-lg hover:scale-105 hover:shadow-blue-500/50'}
                                        ${isSolved ? 'from-green-500 to-emerald-700' : ''}
                                    `}
                                    style={{ fontSize: size === 5 ? '1.5rem' : '2rem' }}
                                >
                                    {tile !== 0 && tile}
                                </div>
                            ))}
                        </div>
                    )}

                    {showWin && (
                        <div className="absolute inset-0 z-10 flex items-center justify-center bg-black/80 backdrop-blur-sm rounded-2xl">
                            <div className="text-center p-8 bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl">
                                <h2 className="text-4xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-green-400 to-emerald-600 mb-4">
                                    Level Complete!
                                </h2>
                                <p className="text-slate-400 mb-8">Solved in {moves} moves.</p>
                                <button
                                    onClick={nextLevel}
                                    className="btn-primary px-8 py-3 text-lg flex items-center gap-2 mx-auto"
                                >
                                    Next Level <ArrowRight size={20} />
                                </button>
                            </div>
                        </div>
                    )}
                </div>

                <div className="w-[300px] flex flex-col gap-6">
                    <div className="glass-panel p-6 rounded-xl">
                        <h3 className="text-xl font-bold mb-4 text-white">Stats</h3>
                        <div className="flex justify-between items-center mb-2">
                            <span className="text-slate-400">Moves</span>
                            <span className="text-2xl font-bold text-blue-400">{moves}</span>
                        </div>
                        <div className="flex justify-between items-center">
                            <span className="text-slate-400">Level</span>
                            <span className="text-2xl font-bold text-purple-400">{level}</span>
                        </div>
                        <div className="mt-2 text-xs text-slate-500">
                            Grid Size: {size}x{size}
                        </div>
                    </div>

                    {/* Camera Feed */}
                    <div className="relative rounded-xl overflow-hidden border-2 border-slate-700 aspect-video bg-black shadow-lg">
                        <video ref={videoRef} className="w-full h-full object-cover transform -scale-x-100" autoPlay playsInline muted />
                        <GestureVisualizer gesture={gesture} videoRef={videoRef} />
                    </div>

                    <div className="bg-slate-800 p-4 rounded-lg text-white">
                        <h3 className="font-bold mb-2 flex items-center gap-2">
                            <MousePointer2 size={16} className="text-red-500" /> Controls
                        </h3>
                        <ul className="text-sm space-y-2 text-slate-300">
                            <li>☝️ <b>Point</b>: Move Cursor</li>
                            <li>👌 <b>Pinch</b>: Move Tile</li>
                        </ul>
                    </div>
                </div>
            </div>
        </GameLayout>
    );
};
