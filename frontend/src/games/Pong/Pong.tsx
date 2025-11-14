import React, { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useHandGestures } from '../../hooks/useHandGestures';
import { GestureVisualizer } from '../../components/GestureVisualizer';
import { GameLayout } from '../../components/GameLayout';
import { Play, RotateCcw, Users } from 'lucide-react';

const PADDLE_HEIGHT = 100;
const PADDLE_WIDTH = 20;
const BALL_SIZE = 15;

export const Pong = () => {
    const { videoRef, gesture, isLoaded } = useHandGestures();
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const [searchParams] = useSearchParams();
    const roomId = searchParams.get('room');
    const isMultiplayer = !!roomId;

    // Game State
    const [score, setScore] = useState({ player: 0, opponent: 0 });
    const [gameState, setGameState] = useState<'start' | 'waiting' | 'playing' | 'gameover'>('start');
    const [dimensions, setDimensions] = useState({ width: 800, height: 600 });
    const [playerCount, setPlayerCount] = useState(0);

    const ws = useRef<WebSocket | null>(null);
    const clientId = useRef(Math.random().toString(36).substring(7));

    const gameStateRef = useRef({
        playerY: 300 - PADDLE_HEIGHT / 2,
        opponentY: 300 - PADDLE_HEIGHT / 2, // AI or Remote Player
        ball: { x: 400, y: 300, dx: 5, dy: 5 }
    });

    // Dynamic Sizing
    useEffect(() => {
        const updateSize = () => {
            const width = Math.min(800, window.innerWidth - 400);
            const height = Math.min(600, window.innerHeight - 200);
            setDimensions({ width, height });
            gameStateRef.current.ball.x = width / 2;
            gameStateRef.current.ball.y = height / 2;
        };
        updateSize();
        window.addEventListener('resize', updateSize);
        return () => window.removeEventListener('resize', updateSize);
    }, []);

    const aiTargetY = useRef(300);

    // AI Prediction Loop
    useEffect(() => {
        if (isMultiplayer || gameState !== 'playing') return;

        const fetchAIMove = async () => {
            try {
                const state = gameStateRef.current;
                const res = await fetch('http://localhost:8000/pong/ai-move', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        ball_x: state.ball.x,
                        ball_y: state.ball.y,
                        vel_x: state.ball.dx,
                        vel_y: state.ball.dy,
                        ai_x: dimensions.width - PADDLE_WIDTH,
                        ai_y: state.opponentY,
                        table_width: dimensions.width,
                        table_height: dimensions.height,
                        paddle_height: PADDLE_HEIGHT
                    }),
                });
                const data = await res.json();
                aiTargetY.current = data.target_y;
            } catch (err) {
                // Fallback to simple local AI if backend fails
                // console.error("AI Fetch Error", err); 
                const state = gameStateRef.current;
                aiTargetY.current = state.ball.y; // Simple "follow ball" fallback
            }
        };

        const interval = setInterval(fetchAIMove, 500); // Update prediction every 500ms
        return () => clearInterval(interval);
    }, [isMultiplayer, gameState, dimensions]);

    // WebSocket Connection
    useEffect(() => {
        if (!isMultiplayer) return;

        // Set initial state to waiting
        setGameState('waiting');

        const socket = new WebSocket(`ws://localhost:8000/ws/pong/${roomId}/${clientId.current}`);

        socket.onopen = () => {
            console.log('Connected to Multiplayer Room:', roomId);
        };

        socket.onmessage = (event) => {
            const msg = JSON.parse(event.data);

            if (msg.type === 'player_join') {
                setPlayerCount(msg.count);
            } else if (msg.type === 'game_start') {
                setGameState('playing');
            } else if (msg.type === 'update' && msg.sender !== clientId.current) {
                // Update opponent position
                if (msg.data.type === 'move') {
                    gameStateRef.current.opponentY = msg.data.y;
                }
                // Sync ball if we are not the host
                if (msg.data.type === 'ball_sync') {
                    gameStateRef.current.ball = msg.data.ball;
                }
            }
        };

        ws.current = socket;

        return () => {
            socket.close();
        };
    }, [roomId, isMultiplayer]);

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        let animationId: number;

        const update = () => {
            // STRICT CHECK: Only update if playing
            if (gameState !== 'playing') return;

            const { width, height } = dimensions;
            const state = gameStateRef.current;

            // 1. Player Movement (Gesture)
            if (gesture && gesture.type === 'pinch' && gesture.landmarks && gesture.landmarks[0]) {
                const targetY = gesture.landmarks[0][8].y;
                const targetPixelY = targetY * height - PADDLE_HEIGHT / 2;
                state.playerY += (targetPixelY - state.playerY) * 0.2;
            }
            // Clamp
            state.playerY = Math.max(0, Math.min(height - PADDLE_HEIGHT, state.playerY));

            // 2. Send Position to Server (Multiplayer)
            if (isMultiplayer && ws.current && ws.current.readyState === WebSocket.OPEN) {
                ws.current.send(JSON.stringify({ type: 'move', y: state.playerY }));
            }

            // 3. Opponent Logic
            if (!isMultiplayer) {
                // Fetch AI Move from Backend (Trajectory Prediction)
                // We throttle this to avoid flooding the server (e.g., every 5 frames or 100ms)
                // For simplicity in this loop, we'll use a simple counter or just call it.
                // NOTE: Calling fetch in requestAnimationFrame is bad practice due to high frequency.
                // Better approach: Set an interval outside the loop to update AI target.

                const aiCenter = state.opponentY + PADDLE_HEIGHT / 2;
                // Smoothly move towards target (which is updated by interval)
                if (aiCenter < aiTargetY.current - 10) state.opponentY += 6; // Faster AI
                else if (aiCenter > aiTargetY.current + 10) state.opponentY -= 6;
                state.opponentY = Math.max(0, Math.min(height - PADDLE_HEIGHT, state.opponentY));
            }
            // In Multiplayer, opponentY is updated via WebSocket onmessage

            // 4. Ball Logic
            // For multiplayer demo, let's say the "host" (first player) calculates ball physics?
            // Or simpler: Both calculate locally and we ignore desync for this MVP.
            // Let's stick to local physics for Single Player.
            // For Multiplayer, we need a host. Let's assume we just run physics locally for now to see movement.

            state.ball.x += state.ball.dx;
            state.ball.y += state.ball.dy;

            // Wall Collisions
            if (state.ball.y <= 0 || state.ball.y >= height - BALL_SIZE) state.ball.dy *= -1;

            // Paddle Collisions
            // Player
            if (
                state.ball.x <= PADDLE_WIDTH &&
                state.ball.y + BALL_SIZE >= state.playerY &&
                state.ball.y <= state.playerY + PADDLE_HEIGHT
            ) {
                state.ball.dx *= -1.1;
                state.ball.x = PADDLE_WIDTH + 1;
            }

            // Opponent
            if (
                state.ball.x >= width - PADDLE_WIDTH - BALL_SIZE &&
                state.ball.y + BALL_SIZE >= state.opponentY &&
                state.ball.y <= state.opponentY + PADDLE_HEIGHT
            ) {
                state.ball.dx *= -1.1;
                state.ball.x = width - PADDLE_WIDTH - BALL_SIZE - 1;
            }

            // Scoring
            if (state.ball.x < 0) {
                setScore(s => ({ ...s, opponent: s.opponent + 1 }));
                resetBall();
            } else if (state.ball.x > width) {
                setScore(s => ({ ...s, player: s.player + 1 }));
                resetBall();
            }
        };

        const resetBall = () => {
            const { width, height } = dimensions;
            gameStateRef.current.ball = {
                x: width / 2,
                y: height / 2,
                dx: (Math.random() > 0.5 ? 1 : -1) * 5,
                dy: (Math.random() > 0.5 ? 1 : -1) * 5
            };
        };

        const draw = () => {
            const { width, height } = dimensions;

            // Clear
            ctx.fillStyle = '#0f172a';
            ctx.fillRect(0, 0, width, height);

            // Draw Paddles
            ctx.fillStyle = '#38bdf8'; // Player (Blue)
            ctx.shadowColor = '#38bdf8';
            ctx.shadowBlur = 20;
            ctx.fillRect(0, gameStateRef.current.playerY, PADDLE_WIDTH, PADDLE_HEIGHT);
            ctx.shadowBlur = 0;

            ctx.fillStyle = isMultiplayer ? '#ef4444' : '#f472b6'; // Opponent (Red for MP, Pink for AI)
            ctx.shadowColor = isMultiplayer ? '#ef4444' : '#f472b6';
            ctx.shadowBlur = 20;
            ctx.fillRect(width - PADDLE_WIDTH, gameStateRef.current.opponentY, PADDLE_WIDTH, PADDLE_HEIGHT);
            ctx.shadowBlur = 0;

            // Draw Ball
            ctx.fillStyle = '#ffffff';
            ctx.shadowColor = '#ffffff';
            ctx.shadowBlur = 10;
            ctx.fillRect(gameStateRef.current.ball.x, gameStateRef.current.ball.y, BALL_SIZE, BALL_SIZE);
            ctx.shadowBlur = 0;

            // Draw Center Line
            ctx.strokeStyle = '#334155';
            ctx.setLineDash([10, 10]);
            ctx.beginPath();
            ctx.moveTo(width / 2, 0);
            ctx.lineTo(width / 2, height);
            ctx.stroke();
        };

        const loop = () => {
            update();
            draw();
            animationId = requestAnimationFrame(loop);
        };
        loop();

        return () => cancelAnimationFrame(animationId);
    }, [gameState, gesture, dimensions, isMultiplayer]);

    return (
        <GameLayout title={isMultiplayer ? `Multiplayer Room: ${roomId}` : "Gesture Pong"} score={score.player}>
            {!isLoaded && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm">
                    <div className="text-center">
                        <div className="w-16 h-16 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
                        <p className="text-white text-xl font-bold">Loading AI Model...</p>
                    </div>
                </div>
            )}

            <div className="flex gap-8 items-center">
                <div className="glass-panel p-2 rounded-xl border border-slate-700 shadow-2xl relative">
                    <canvas
                        ref={canvasRef}
                        width={dimensions.width}
                        height={dimensions.height}
                        className="bg-slate-900 rounded-lg"
                    />

                    {gameState === 'start' && !isMultiplayer && (
                        <div className="absolute inset-0 flex items-center justify-center bg-black/60 backdrop-blur-sm rounded-lg">
                            <button
                                onClick={() => setGameState('playing')}
                                className="btn-primary flex items-center gap-3 px-8 py-4 text-xl"
                            >
                                <Play size={24} />
                                Start Game
                            </button>
                        </div>
                    )}

                    {gameState === 'waiting' && isMultiplayer && (
                        <div className="absolute inset-0 flex items-center justify-center bg-black/60 backdrop-blur-sm rounded-lg">
                            <div className="text-center">
                                <div className="animate-pulse text-blue-400 mb-2">
                                    <Users size={48} className="mx-auto" />
                                </div>
                                <h3 className="text-2xl font-bold text-white">Waiting for Opponent...</h3>
                                <p className="text-slate-400">Share Room ID: <span className="font-mono font-bold text-white select-all">{roomId}</span></p>
                                <div className="mt-4 text-sm text-slate-500">
                                    Game will start automatically when 2nd player joins.
                                </div>
                            </div>
                        </div>
                    )}
                </div>

                <div className="w-[300px] flex flex-col gap-6">
                    <div className="glass-panel p-6 rounded-xl">
                        <h3 className="text-xl font-bold mb-4 text-white">Scoreboard</h3>
                        <div className="flex justify-between items-center mb-4">
                            <div className="text-center">
                                <p className="text-slate-400 text-sm uppercase font-bold">You</p>
                                <p className="text-4xl font-mono font-bold text-blue-400">{score.player}</p>
                            </div>
                            <div className="text-slate-600 font-bold text-xl">VS</div>
                            <div className="text-center">
                                <p className="text-slate-400 text-sm uppercase font-bold">{isMultiplayer ? 'Opponent' : 'AI'}</p>
                                <p className="text-4xl font-mono font-bold text-pink-400">{score.opponent}</p>
                            </div>
                        </div>

                        {!isMultiplayer && (
                            <div className="space-y-2">
                                <button
                                    onClick={() => {
                                        setScore({ player: 0, opponent: 0 });
                                        setGameState('start');
                                    }}
                                    className="w-full py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg font-bold flex items-center justify-center gap-2 transition-colors"
                                >
                                    <RotateCcw size={18} />
                                    Reset Game
                                </button>
                            </div>
                        )}
                    </div>

                    {/* Camera Feed */}
                    <div className="relative rounded-xl overflow-hidden border-2 border-slate-700 aspect-video bg-black shadow-lg">
                        <video ref={videoRef} className="w-full h-full object-cover transform -scale-x-100" autoPlay playsInline muted />
                        <GestureVisualizer gesture={gesture} videoRef={videoRef} />
                    </div>

                    <div className="bg-slate-800 p-4 rounded-lg text-white">
                        <h3 className="font-bold mb-2">Controls</h3>
                        <ul className="text-sm space-y-2 text-slate-300">
                            <li>👌 <b>Pinch & Hold</b>: Move Paddle</li>
                            <li>✋ <b>Release</b>: Stop Paddle</li>
                        </ul>
                    </div>
                </div>
            </div>
        </GameLayout>
    );
};
