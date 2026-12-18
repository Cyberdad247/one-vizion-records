"use client";
import React, { createContext, useContext, useState, ReactNode } from 'react';

export type Track = {
    id: string;
    title: string;
    artist: string;
    cover_url?: string | null;
    audio_url: string;
    bpm?: number;
    video_url?: string | null;
};

type EngineContextType = {
    isPlaying: boolean;
    bpm: number;
    score: number;
    streak: number;
    currentTrack: Track | null;
    setIsPlaying: (val: boolean) => void;
    setBpm: (val: number) => void;
    addScore: (points: number) => void;
    resetStreak: () => void;
    setCurrentTrack: (track: Track | null) => void;
};

const EngineContext = createContext<EngineContextType | undefined>(undefined);

export function EngineProvider({ children }: { children: ReactNode }) {
    const [isPlaying, setIsPlaying] = useState(false);
    const [bpm, setBpm] = useState(120);
    const [score, setScore] = useState(0);
    const [streak, setStreak] = useState(0);
    const [currentTrack, setCurrentTrack] = useState<Track | null>(null);

    const addScore = (points: number) => {
        setScore(s => s + points);
        setStreak(st => st + 1);
    };

    const resetStreak = () => setStreak(0);

    return (
        <EngineContext.Provider value={{
            isPlaying, bpm, score, streak, currentTrack,
            setIsPlaying, setBpm, addScore, resetStreak, setCurrentTrack,
        }}>
            {children}
        </EngineContext.Provider>
    );
}

export function useEngine() {
    const context = useContext(EngineContext);
    if (!context) throw new Error("useEngine must be used within EngineProvider");
    return context;
}
