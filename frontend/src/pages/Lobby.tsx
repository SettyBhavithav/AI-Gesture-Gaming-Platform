import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { GameLayout } from '../components/GameLayout';
import { Users, Play } from 'lucide-react';

export const Lobby = () => {
    const [roomId, setRoomId] = useState('');
    const navigate = useNavigate();

    const createRoom = () => {
        const newRoomId = Math.random().toString(36).substring(2, 8).toUpperCase();
        navigate(`/pong?room=${newRoomId}`);
    };

    const joinRoom = (e: React.FormEvent) => {
        e.preventDefault();
        if (roomId.trim()) {
            navigate(`/pong?room=${roomId.toUpperCase()}`);
        }
    };

    return (
        <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4">
            <div className="glass-panel p-8 rounded-2xl w-full max-w-md border border-slate-700 text-center">
                <Users size={48} className="mx-auto text-blue-400 mb-4" />
                <h2 className="text-3xl font-bold text-white mb-2">Multiplayer Pong</h2>
                <p className="text-slate-400 mb-8">Play against a friend in real-time!</p>

                <button
                    onClick={createRoom}
                    className="w-full btn-primary py-4 rounded-xl font-bold text-xl mb-6 flex items-center justify-center gap-3"
                >
                    <Play size={24} />
                    Create New Room
                </button>

                <div className="relative mb-6">
                    <div className="absolute inset-0 flex items-center">
                        <div className="w-full border-t border-slate-700"></div>
                    </div>
                    <div className="relative flex justify-center text-sm">
                        <span className="px-2 bg-slate-900 text-slate-500">OR JOIN EXISTING</span>
                    </div>
                </div>

                <form onSubmit={joinRoom} className="flex gap-2">
                    <input
                        type="text"
                        value={roomId}
                        onChange={(e) => setRoomId(e.target.value)}
                        placeholder="ENTER ROOM ID"
                        className="flex-1 bg-slate-900 border border-slate-700 rounded-lg p-3 text-white text-center font-mono uppercase focus:ring-2 focus:ring-blue-500 outline-none"
                    />
                    <button
                        type="submit"
                        className="bg-slate-800 hover:bg-slate-700 text-white px-6 rounded-lg font-bold transition-colors"
                    >
                        JOIN
                    </button>
                </form>
            </div>
        </div>
    );
};
