import { create } from 'zustand';

interface ScoreState {
    score: number;
    combo: number;
    perfect: number;
    streak: number;
    upvoteRatio: number;
    weighted_score: () => number;
    increment: (hitType: 'PERFECT' | 'GREAT' | 'GOOD' | 'MISS') => void;
    setUpvoteRatio: (ratio: number) => void;
    reset: () => void;
}

export const useScoreStore = create<ScoreState>((set, get) => ({
    score: 0,
    combo: 0,
    perfect: 0,
    streak: 0,
    upvoteRatio: 0,

    weighted_score: () => {
        const { score, combo, perfect, upvoteRatio } = get();
        return score + (combo * 0.1) + (perfect * 0.5) + upvoteRatio;
    },

    increment: (hitType) => set((s) => {
        if (hitType === 'MISS') return { streak: 0, combo: 0 };
        const points = hitType === 'PERFECT' ? 100 : hitType === 'GREAT' ? 50 : 25;
        return {
            score: s.score + points,
            combo: s.combo + 1,
            streak: s.streak + 1,
            perfect: hitType === 'PERFECT' ? s.perfect + 1 : s.perfect,
        };
    }),

    setUpvoteRatio: (ratio) => set({ upvoteRatio: ratio }),

    reset: () => set({ score: 0, combo: 0, perfect: 0, streak: 0, upvoteRatio: 0 }),
}));
