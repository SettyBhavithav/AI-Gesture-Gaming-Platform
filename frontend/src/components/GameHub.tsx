import React from 'react';
import { Link } from 'react-router-dom';
import { Gamepad2, Grid, Brain, Activity, MousePointer2, Ghost } from 'lucide-react';

const GAMES = [
    { id: 'pong', title: 'Gesture Pong', desc: 'Classic Pong with hand controls', icon: Gamepad2, path: '/pong', color: 'from-blue-600 to-blue-400' },
    { id: 'snake', title: 'Gesture Snake', desc: 'Control the snake with pointing', icon: Activity, path: '/snake', color: 'from-green-600 to-green-400' },
    { id: 'maze', title: 'Maze Solver', desc: 'Navigate mazes with AI help', icon: Grid, path: '/maze', color: 'from-amber-600 to-amber-400' },
    { id: 'puzzle', title: 'Tile Puzzle', desc: 'Slide tiles to solve', icon: MousePointer2, path: '/puzzle', color: 'from-purple-600 to-purple-400' },
    { id: 'memory', title: 'Memory Match', desc: 'Flip cards with gestures', icon: Brain, path: '/memory', color: 'from-pink-600 to-pink-400' },
    { id: 'runner', title: 'Endless Runner', desc: 'Jump and duck to survive', icon: Ghost, path: '/runner', color: 'from-red-600 to-red-400' },
];

export const GameHub = () => {
    return (
        <div className="min-h-screen p-8 pt-24">
            <div className="max-w-7xl mx-auto">
                <header className="text-center mb-16">
                    <h1 className="text-6xl font-bold text-white mb-6 bg-clip-text text-transparent bg-gradient-to-r from-blue-400 via-purple-500 to-pink-500 drop-shadow-lg">
                        Multi-Game Hub
                    </h1>
                    <p className="text-xl text-slate-300 max-w-2xl mx-auto leading-relaxed">
                        Experience the future of gaming with <span className="text-blue-400 font-bold">AI-Powered Hand Gestures</span>.
                        No controller needed—just your hands.
                    </p>
                </header>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                    {GAMES.map((game) => (
                        <Link
                            key={game.id}
                            to={game.path}
                            className="glass-card group relative overflow-hidden rounded-2xl p-1"
                        >
                            <div className={`absolute inset-0 opacity-0 group-hover:opacity-10 transition-opacity bg-gradient-to-br ${game.color}`} />
                            <div className="relative bg-slate-900/90 backdrop-blur-xl rounded-xl p-6 h-full border border-white/5 group-hover:border-white/20 transition-colors">
                                <div className={`w-16 h-16 rounded-2xl bg-gradient-to-br ${game.color} flex items-center justify-center mb-6 text-white shadow-lg group-hover:scale-110 transition-transform duration-300`}>
                                    <game.icon size={32} className="drop-shadow-md" />
                                </div>
                                <h3 className="text-2xl font-bold text-white mb-3 group-hover:text-blue-300 transition-colors">
                                    {game.title}
                                </h3>
                                <p className="text-slate-400 mb-6 text-sm leading-relaxed min-h-[40px]">
                                    {game.desc}
                                </p>
                                <div className="flex items-center text-sm font-bold text-blue-400 group-hover:text-blue-300 transition-colors uppercase tracking-wider">
                                    Play Now <span className="ml-2 group-hover:translate-x-1 transition-transform">→</span>
                                </div>
                            </div>
                        </Link>
                    ))}
                </div>
            </div>
        </div>
    );
};
