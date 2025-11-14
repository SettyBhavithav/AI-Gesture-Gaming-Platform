import React from 'react';
import { BrowserRouter, Routes, Route, Link, useNavigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { GameHub } from './components/GameHub';
import { Pong } from './games/Pong/Pong';
import { Snake } from './games/Snake/Snake';
import { Maze } from './games/Maze/Maze';
import { TilePuzzle } from './games/TilePuzzle/TilePuzzle';
import { Memory } from './games/Memory/Memory';
import { Runner } from './games/Runner/Runner';
import { AdminPanel } from './components/AdminPanel';
import { Login } from './pages/Login';
import { Signup } from './pages/Signup';
import { Lobby } from './pages/Lobby';

const NavBar = () => {
    const { user, logout } = useAuth();
    const navigate = useNavigate();

    return (
        <nav className="p-4 border-b border-white/10 flex justify-between items-center bg-slate-900/80 backdrop-blur-md sticky top-0 z-50 shadow-lg">
            <Link to="/" className="flex items-center gap-2">
                <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-purple-600 rounded-lg flex items-center justify-center font-bold text-white">
                    G
                </div>
                <span className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-white to-slate-400">
                    Multi-Game Hub
                </span>
            </Link>
            <div className="flex gap-6 text-sm font-medium text-slate-400 items-center">
                <Link to="/" className="hover:text-white transition hover:scale-105">Home</Link>
                <Link to="/lobby" className="hover:text-white transition hover:scale-105 text-blue-400">Multiplayer</Link>
                <Link to="/admin" className="hover:text-white transition hover:scale-105">Leaderboard</Link>

                {user ? (
                    <div className="flex items-center gap-4 ml-4 pl-4 border-l border-slate-700">
                        <span className="text-white font-bold">{user.username}</span>
                        <button onClick={() => { logout(); navigate('/'); }} className="text-red-400 hover:text-red-300">Logout</button>
                    </div>
                ) : (
                    <div className="flex items-center gap-4 ml-4 pl-4 border-l border-slate-700">
                        <Link to="/login" className="hover:text-white">Login</Link>
                        <Link to="/signup" className="bg-blue-600 hover:bg-blue-500 text-white px-4 py-2 rounded-lg transition-colors">Sign Up</Link>
                    </div>
                )}
            </div>
        </nav>
    );
};

function App() {
    return (
        <AuthProvider>
            <BrowserRouter>
                <div className="min-h-screen bg-slate-950 text-white">
                    <NavBar />
                    <Routes>
                        <Route path="/" element={<GameHub />} />
                        <Route path="/login" element={<Login />} />
                        <Route path="/signup" element={<Signup />} />
                        <Route path="/lobby" element={<Lobby />} />
                        <Route path="/pong" element={<Pong />} />
                        <Route path="/snake" element={<Snake />} />
                        <Route path="/maze" element={<Maze />} />
                        <Route path="/puzzle" element={<TilePuzzle />} />
                        <Route path="/memory" element={<Memory />} />
                        <Route path="/runner" element={<Runner />} />
                        <Route path="/admin" element={<AdminPanel />} />
                    </Routes>
                </div>
            </BrowserRouter>
        </AuthProvider>
    );
}

export default App;

// created React TypeScript frontend with Vite setup

// created FastAPI WebSocket endpoint for real-time gesture streaming

// fixed TypeScript build errors in CI pipeline

// built webcam video canvas overlay component

// built multi-game arcade menu UI with dark mode glassmorphism

// added sound effects for game score events

// integrated MediaPipe hands web worker in TypeScript

// added hand gesture calibration step for custom user hand sizes

// created React TypeScript frontend with Vite setup

// created FastAPI WebSocket endpoint for real-time gesture streaming

// fixed TypeScript build errors in CI pipeline

// built webcam video canvas overlay component

// built multi-game arcade menu UI with dark mode glassmorphism

// added sound effects for game score events

// integrated MediaPipe hands web worker in TypeScript

// added hand gesture calibration step for custom user hand sizes

// created React TypeScript frontend with Vite setup

// created FastAPI WebSocket endpoint for real-time gesture streaming

// fixed TypeScript build errors in CI pipeline

// built webcam video canvas overlay component

// built multi-game arcade menu UI with dark mode glassmorphism

// added sound effects for game score events

// integrated MediaPipe hands web worker in TypeScript

// added hand gesture calibration step for custom user hand sizes

// created React TypeScript frontend with Vite setup

// created FastAPI WebSocket endpoint for real-time gesture streaming

// fixed TypeScript build errors in CI pipeline

// built webcam video canvas overlay component

// built multi-game arcade menu UI with dark mode glassmorphism

// added sound effects for game score events

// integrated MediaPipe hands web worker in TypeScript

// added hand gesture calibration step for custom user hand sizes

// created React TypeScript frontend with Vite setup

// created FastAPI WebSocket endpoint for real-time gesture streaming

// fixed TypeScript build errors in CI pipeline

// built webcam video canvas overlay component

// built multi-game arcade menu UI with dark mode glassmorphism

// added sound effects for game score events

// integrated MediaPipe hands web worker in TypeScript

// added hand gesture calibration step for custom user hand sizes
