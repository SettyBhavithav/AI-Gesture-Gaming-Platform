import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Settings, Trophy } from 'lucide-react';

interface GameLayoutProps {
    title: string;
    children: React.ReactNode;
    score?: number;
    level?: number;
    onBack?: () => void;
}

export const GameLayout: React.FC<GameLayoutProps> = ({ title, children, score, level, onBack }) => {
    return (
        <div className="min-h-screen bg-slate-950 text-white flex flex-col">
            {/* Header */}
            <header className="h-20 border-b border-white/10 bg-slate-900/80 backdrop-blur-md flex items-center justify-between px-8 sticky top-0 z-50">
                <div className="flex items-center gap-4">
                    <Link
                        to="/"
                        className="p-2 rounded-full hover:bg-white/10 transition-colors text-slate-400 hover:text-white"
                        onClick={onBack}
                    >
                        <ArrowLeft size={24} />
                    </Link>
                    <h1 className="text-2xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-blue-400 to-purple-500">
                        {title}
                    </h1>
                </div>

                <div className="flex items-center gap-8">
                    {level !== undefined && (
                        <div className="flex flex-col items-end">
                            <span className="text-xs text-slate-400 uppercase font-bold tracking-wider">Level</span>
                            <span className="text-xl font-mono font-bold text-yellow-500">{level}</span>
                        </div>
                    )}
                    {score !== undefined && (
                        <div className="flex flex-col items-end">
                            <span className="text-xs text-slate-400 uppercase font-bold tracking-wider">Score</span>
                            <span className="text-xl font-mono font-bold text-blue-400">{score}</span>
                        </div>
                    )}
                </div>
            </header>

            {/* Main Content */}
            <main className="flex-1 p-6 flex items-center justify-center relative overflow-hidden">
                {/* Background Ambience */}
                <div className="absolute inset-0 pointer-events-none">
                    <div className="absolute top-[-20%] left-[-10%] w-[50%] h-[50%] bg-blue-600/10 rounded-full blur-[100px]" />
                    <div className="absolute bottom-[-20%] right-[-10%] w-[50%] h-[50%] bg-purple-600/10 rounded-full blur-[100px]" />
                </div>

                <div className="relative z-10 w-full max-w-6xl">
                    {children}
                </div>
            </main>
        </div>
    );
};
