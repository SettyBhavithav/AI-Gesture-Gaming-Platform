import React, { useEffect, useRef, useState } from 'react';
import { useHandGestures } from '../../hooks/useHandGestures';
import { GestureVisualizer } from '../../components/GestureVisualizer';
import { GameLayout } from '../../components/GameLayout';
import { Play, RotateCcw, MousePointer2 } from 'lucide-react';

const ICONS = ['🍎', '🍌', '🍇', '🍊', '🍓', '🍉', '🍒', '🥝', '🍍', '🥥', '🍋', '🍐'];

type Card = { id: number, icon: string, flipped: boolean, matched: boolean };

export const Memory = () => {
    const { videoRef, gesture } = useHandGestures();

    const [cards, setCards] = useState<Card[]>([]);
    const [flippedIndices, setFlippedIndices] = useState<number[]>([]);
    const [matches, setMatches] = useState(0);
    const [cursor, setCursor] = useState({ x: 0, y: 0 }); // 0-1 normalized
    const [level, setLevel] = useState(1);
    const [gameStarted, setGameStarted] = useState(false);
    const [showWin, setShowWin] = useState(false);

    // Level Config
    const getLevelConfig = (lvl: number) => {
        // Level 1: 4 pairs (8 cards)
        // Level 2: 6 pairs (12 cards)
        // Level 3: 8 pairs (16 cards)
        // Level 4: 10 pairs (20 cards)
        // Level 5: 12 pairs (24 cards)
        const pairs = Math.min(12, 4 + (lvl - 1) * 2);
        return { pairs };
    };

    const initLevel = async () => {
        try {
            const res = await fetch('http://localhost:8000/memory/generate', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ level }),
            });
            const data = await res.json();

            // Map backend grid to frontend card structure
            const flatCards = data.grid.flat().map((icon: number, index: number) => ({
                id: index,
                icon: ICONS[icon], // Map index to emoji
                flipped: false,
                matched: false
            }));

            setCards(flatCards);
            setMatches(0);
            setFlippedIndices([]);
            setShowWin(false);
        } catch (err) {
            console.error("Failed to generate memory board:", err);
        }
    };

    useEffect(() => {
        if (gameStarted) {
            initLevel();
        }
    }, [level, gameStarted]);

    // Game Logic
    useEffect(() => {
        if (flippedIndices.length === 2) {
            const [first, second] = flippedIndices;
            if (cards[first].icon === cards[second].icon) {
                setCards(prev => prev.map((c, i) => i === first || i === second ? { ...c, matched: true } : c));
                setMatches(m => {
                    const newMatches = m + 1;
                    const { pairs } = getLevelConfig(level);
                    if (newMatches === pairs) {
                        setTimeout(() => setShowWin(true), 500);
                    }
                    return newMatches;
                });
                setFlippedIndices([]);
            } else {
                const timer = setTimeout(() => {
                    setCards(prev => prev.map((c, i) => i === first || i === second ? { ...c, flipped: false } : c));
                    setFlippedIndices([]);
                }, 1000);
                return () => clearTimeout(timer);
            }
        }
    }, [flippedIndices, cards, level]);

    const handleCardClick = (index: number) => {
        if (flippedIndices.length >= 2 || cards[index].flipped || cards[index].matched) return;
        setCards(prev => prev.map((c, i) => i === index ? { ...c, flipped: true } : c));
        setFlippedIndices(prev => [...prev, index]);
    };

    const nextLevel = () => {
        setLevel(l => l + 1);
        setShowWin(false);
    };

    // Gesture Control (Virtual Cursor + Pinch to Click)
    const lastPinchTime = useRef(0);

    useEffect(() => {
        if (!gesture || !gesture.landmarks || gesture.landmarks.length === 0) return;

        // Update Cursor (Index Finger Tip)
        const indexTip = gesture.landmarks[0][8];
        // Mirror X
        setCursor({ x: 1 - indexTip.x, y: indexTip.y });

        // Pinch to Click
        if (gesture.type === 'pinch') {
            const now = Date.now();
            if (now - lastPinchTime.current > 1000) { // Debounce click
                const element = document.elementFromPoint(
                    cursor.x * window.innerWidth,
                    cursor.y * window.innerHeight
                );
                if (element) {
                    const cardId = element.getAttribute('data-card-id');
                    if (cardId) {
                        handleCardClick(parseInt(cardId));
                        lastPinchTime.current = now;
                    }
                }
            }
        }
    }, [gesture, cursor]);

    return (
        <GameLayout title="Gesture Memory" level={level} score={matches * 100}>
            {/* Cursor */}
            <div
                className="fixed w-6 h-6 bg-red-500 rounded-full pointer-events-none z-50 border-2 border-white transform -translate-x-1/2 -translate-y-1/2 transition-transform duration-75 shadow-[0_0_15px_rgba(239,68,68,0.8)]"
                style={{ left: `${cursor.x * 100}%`, top: `${cursor.y * 100}%` }}
            />

            <div className="flex gap-8 items-start justify-center">
                <div className="glass-panel p-6 rounded-2xl shadow-2xl relative min-h-[500px] min-w-[500px] flex items-center justify-center">
                    {!gameStarted ? (
                        <div className="text-center">
                            <h3 className="text-2xl font-bold text-white mb-6">Ready to test your memory?</h3>
                            <button
                                onClick={() => setGameStarted(true)}
                                className="btn-primary flex items-center gap-3 px-8 py-4 text-xl mx-auto"
                            >
                                <Play size={24} />
                                Start Game
                            </button>
                        </div>
                    ) : (
                        <div className="grid grid-cols-4 gap-4">
                            {cards.map((card, i) => (
                                <div
                                    key={card.id}
                                    data-card-id={i}
                                    onClick={() => handleCardClick(i)}
                                    className={`
                                        w-20 h-28 rounded-xl flex items-center justify-center text-4xl cursor-pointer transition-all duration-500 transform hover:scale-105 shadow-lg
                                        ${card.flipped || card.matched
                                            ? 'bg-white rotate-y-180 shadow-white/20'
                                            : 'bg-gradient-to-br from-blue-600 to-blue-800 shadow-blue-500/30'}
                                    `}
                                >
                                    <div className={card.flipped || card.matched ? '' : 'hidden'}>
                                        {card.icon}
                                    </div>
                                    <div className={!card.flipped && !card.matched ? '' : 'hidden'}>
                                        ❓
                                    </div>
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
                                <p className="text-slate-400 mb-8">Great memory!</p>
                                <button
                                    onClick={nextLevel}
                                    className="btn-primary px-8 py-3 text-lg"
                                >
                                    Next Level
                                </button>
                            </div>
                        </div>
                    )}
                </div>

                <div className="w-[300px] flex flex-col gap-6">
                    <div className="glass-panel p-6 rounded-xl">
                        <h3 className="text-xl font-bold mb-4 text-white">Stats</h3>
                        <div className="flex justify-between items-center mb-2">
                            <span className="text-slate-400">Matches</span>
                            <span className="text-2xl font-bold text-green-400">{matches} / {getLevelConfig(level).pairs}</span>
                        </div>
                        <div className="flex justify-between items-center">
                            <span className="text-slate-400">Level</span>
                            <span className="text-2xl font-bold text-blue-400">{level}</span>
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
                            <li>☝️ <b>Point</b>: Move Red Cursor</li>
                            <li>👌 <b>Pinch</b>: Flip Card</li>
                        </ul>
                    </div>
                </div>
            </div>
        </GameLayout>
    );
};
