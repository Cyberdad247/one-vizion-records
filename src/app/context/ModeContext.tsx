"use client";
import { createContext, useContext, useState, ReactNode } from 'react';

type Mode = 'player' | 'artist';

type ModeContextType = {
    mode: Mode;
    toggleMode: () => void;
    setMode: (m: Mode) => void;
};

const ModeContext = createContext<ModeContextType | undefined>(undefined);

export function ModeProvider({ children }: { children: ReactNode }) {
    const [mode, setMode] = useState<Mode>('player');
    const toggleMode = () => setMode(m => m === 'player' ? 'artist' : 'player');
    return (
        <ModeContext.Provider value={{ mode, toggleMode, setMode }}>
            {children}
        </ModeContext.Provider>
    );
}

export function useMode() {
    const ctx = useContext(ModeContext);
    if (!ctx) throw new Error('useMode must be used within ModeProvider');
    return ctx;
}
