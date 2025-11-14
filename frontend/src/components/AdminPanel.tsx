import React, { useEffect, useState } from 'react';
import { api, Score } from '../api';
import { Trophy, Medal, Gamepad2 } from 'lucide-react';
import { Link } from 'react-router-dom';

export const AdminPanel = () => {
    const [scores, setScores] = useState<Score[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const loadScores = async () => {
            const data = await api.getScores();
            setScores(data);
            setLoading(false);
        };
        loadScores();
    }, []);

    return (
        <div className="min-h-screen p-8 pt-24 bg-slate-950">
            <div className="max-w-4xl mx-auto">
                <div className="flex justify-between items-center mb-12">
                    <div>
                        <h1 className="text-4xl font-bold text-white mb-2 flex items-center gap-3">
                            <Trophy className="text-yellow-500" size={40} />
                            Global Leaderboard
                        </h1>
                        <p className="text-slate-400">Top players across all dimensions</p>
                    </div>
                    <Link to="/" className="btn-primary flex items-center gap-2">
                        <Gamepad2 size={20} />
                        Back to Hub
                    </Link>
                </div>

                <div className="glass-panel rounded-2xl overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="w-full text-left">
                            <thead className="bg-slate-900/50 text-slate-300 uppercase text-xs font-bold tracking-wider">
                                <tr>
                                    <th className="p-6">Rank</th>
                                    <th className="p-6">Game</th>
                                    <th className="p-6">Player</th>
                                    <th className="p-6 text-right">Score</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-white/5">
                                {loading ? (
                                    <tr><td colSpan={4} className="p-8 text-center text-slate-500">Loading scores...</td></tr>
                                ) : scores.length === 0 ? (
                                    <tr><td colSpan={4} className="p-8 text-center text-slate-500">No scores recorded yet. Be the first!</td></tr>
                                ) : (
                                    scores.map((s, i) => (
                                        <tr key={i} className="hover:bg-white/5 transition-colors group">
                                            <td className="p-6 font-mono text-slate-500 group-hover:text-white">
                                                {i < 3 ? <Medal className={i === 0 ? 'text-yellow-500' : i === 1 ? 'text-slate-400' : 'text-amber-700'} /> : `#${i + 1}`}
                                            </td>
                                            <td className="p-6 font-bold text-white">{s.game}</td>
                                            <td className="p-6 text-slate-300">{s.player}</td>
                                            <td className="p-6 text-right font-mono font-bold text-blue-400 text-lg">{s.score}</td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        </div>
    );
};
