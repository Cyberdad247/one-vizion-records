"use client";
import React from 'react';

interface Props { children: React.ReactNode; }
interface State { hasError: boolean; error: Error | null; retryCount: number; }

// SIR_CONSTANTINE — Meta-Archwizard. Catches all React render errors.
// Auto-retries after 3s on first failure. On second failure, holds for human review.
export default class SirConstantine extends React.Component<Props, State> {
    private retryTimer: ReturnType<typeof setTimeout> | null = null;

    constructor(props: Props) {
        super(props);
        this.state = { hasError: false, error: null, retryCount: 0 };
    }

    static getDerivedStateFromError(error: Error): Partial<State> {
        return { hasError: true, error };
    }

    componentDidCatch(error: Error, info: React.ErrorInfo) {
        console.error('[SIR_CONSTANTINE] Boundary caught:', error.message, info.componentStack);
        if (this.state.retryCount < 1) {
            this.retryTimer = setTimeout(() => {
                this.setState(s => ({ hasError: false, error: null, retryCount: s.retryCount + 1 }));
            }, 3000);
        }
    }

    componentWillUnmount() {
        if (this.retryTimer) clearTimeout(this.retryTimer);
    }

    render() {
        if (!this.state.hasError) return this.props.children;
        const isHeld = this.state.retryCount >= 1;

        return (
            <div className="min-h-screen flex items-center justify-center bg-black">
                <div className="text-center max-w-lg px-8">
                    <div className="flex items-center gap-4 mb-8 justify-center">
                        <div className="h-px flex-1 bg-gradient-to-r from-transparent to-[#C9A84C]" />
                        <span className="text-[#C9A84C] text-xs font-mono tracking-[0.4em]">⬡</span>
                        <div className="h-px flex-1 bg-gradient-to-l from-transparent to-[#C9A84C]" />
                    </div>
                    <h1
                        className="text-5xl mb-4"
                        style={{ fontFamily: 'var(--font-cormorant, Georgia, serif)', color: '#C9A84C', fontWeight: 600 }}
                    >
                        The Stage Is Resting
                    </h1>
                    <p className="text-zinc-500 font-mono text-xs uppercase tracking-[0.3em] mb-8">
                        {isHeld
                            ? 'Sir Constantine holds the watch — contact the Forge'
                            : 'Sir Constantine is restoring the experience…'}
                    </p>
                    {!isHeld && (
                        <div className="flex justify-center gap-1.5 mt-4">
                            {[0, 1, 2].map(i => (
                                <div
                                    key={i}
                                    className="w-1.5 h-1.5 rounded-full bg-[#C9A84C]"
                                    style={{ animation: `gold-pulse 1.4s ease-in-out ${i * 0.2}s infinite` }}
                                />
                            ))}
                        </div>
                    )}
                    {isHeld && (
                        <button
                            onClick={() => this.setState({ hasError: false, error: null, retryCount: 0 })}
                            className="mt-6 px-8 py-3 border border-[#C9A84C] text-[#C9A84C] font-mono text-xs tracking-widest hover:bg-[#C9A84C] hover:text-black transition-all duration-300"
                        >
                            REOPEN THE DOORS
                        </button>
                    )}
                    <div className="flex items-center gap-4 mt-8 justify-center">
                        <div className="h-px flex-1 bg-gradient-to-r from-transparent to-[#C9A84C]" />
                        <span className="text-[#C9A84C] text-xs font-mono tracking-[0.4em]">⬡</span>
                        <div className="h-px flex-1 bg-gradient-to-l from-transparent to-[#C9A84C]" />
                    </div>
                </div>
            </div>
        );
    }
}
