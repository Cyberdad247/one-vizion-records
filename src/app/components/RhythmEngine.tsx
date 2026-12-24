"use client";
import React, { useRef, useMemo, useState, useEffect, useCallback } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { PerspectiveCamera, Text } from '@react-three/drei';
import * as THREE from 'three';
import { useEngine } from '../context/EngineContext';
import { useScoreStore } from '../stores/scoreStore';
import { ThumbsUp, ThumbsDown, Trophy, X, Send } from 'lucide-react';

const LANE_COUNT = 5;
const LANE_WIDTH = 1.8;
const FALL_SPEED = 20;
const VISIBLE_RANGE = 50;
const HIT_Z = 0;

const COLORS = ['#06b6d4', '#d946ef', '#eab308', '#22c55e', '#f97316'];
const KEYS = ['A', 'S', 'D', 'F', 'J'];
const WINDOW_PERFECT = 0.08;
const WINDOW_GREAT = 0.15;
const WINDOW_GOOD = 0.25;

function getGuestId(): string {
    if (typeof window === 'undefined') return 'ssr';
    let id = localStorage.getItem('ovr_guest_id');
    if (!id) { id = crypto.randomUUID(); localStorage.setItem('ovr_guest_id', id); }
    return id;
}

interface NoteEvent { id: string | number; lane: number; time: number; duration?: number; }

interface NoteProps {
    lane: number; time: number; duration?: number;
    songTimeRef: React.MutableRefObject<number>;
    hitNotesRef: React.MutableRefObject<Set<string | number>>;
    noteId: string | number;
}

function Note({ lane, time, duration = 0, songTimeRef, hitNotesRef, noteId }: NoteProps) {
    const mesh = useRef<THREE.Mesh>(null!);
    const materialRef = useRef<THREE.MeshStandardMaterial>(null!);
    useFrame(() => {
        if (!mesh.current) return;
        if (hitNotesRef.current.has(noteId)) { mesh.current.visible = false; return; }
        const zPos = (songTimeRef.current - time) * FALL_SPEED + HIT_Z;
        const isVisible = zPos < 5 && zPos > -VISIBLE_RANGE;
        mesh.current.visible = isVisible;
        if (isVisible) {
            mesh.current.position.z = -zPos;
            if (materialRef.current)
                materialRef.current.opacity = zPos > -5 ? 1 : (zPos + VISIBLE_RANGE) / (VISIBLE_RANGE - 5);
        }
    });
    return (
        <mesh ref={mesh} position={[(lane - 2) * LANE_WIDTH, 0, 0]} visible={false}>
            <boxGeometry args={[1.4, 0.2, duration > 0 ? duration * FALL_SPEED : 0.6]} />
            <meshStandardMaterial ref={materialRef} color={COLORS[lane]} emissive={COLORS[lane]} emissiveIntensity={3} transparent />
        </mesh>
    );
}

function ScrollingGrid() {
    const mesh = useRef<THREE.Mesh>(null!);
    const texture = useMemo(() => {
        const size = 64;
        const canvas = document.createElement('canvas');
        canvas.width = size; canvas.height = size;
        const ctx = canvas.getContext('2d')!;
        ctx.strokeStyle = 'rgba(255,255,255,0.05)'; ctx.lineWidth = 1;
        ctx.strokeRect(0, 0, size, size);
        const tex = new THREE.CanvasTexture(canvas);
        tex.wrapS = THREE.RepeatWrapping; tex.wrapT = THREE.RepeatWrapping;
        tex.repeat.set(LANE_COUNT, 20);
        return tex;
    }, []);
    useFrame((state) => {
        if (mesh.current)
            (mesh.current.material as THREE.MeshStandardMaterial).map!.offset.y = -(state.clock.getElapsedTime() * 1.5) % 1;
    });
    return (
        <mesh ref={mesh} rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.6, -VISIBLE_RANGE / 2]}>
            <planeGeometry args={[LANE_COUNT * LANE_WIDTH, VISIBLE_RANGE]} />
            <meshStandardMaterial map={texture} transparent opacity={0.3} />
        </mesh>
    );
}

function HitZone({ activeLanes }: { activeLanes: boolean[] }) {
    return (
        <group position={[0, -0.5, HIT_Z]}>
            {KEYS.map((key, i) => (
                <group key={key} position={[(i - 2) * LANE_WIDTH, 0, 0]}>
                    <mesh position={[0, 0.4, -VISIBLE_RANGE / 4]} rotation={[-Math.PI / 2, 0, 0]}>
                        <planeGeometry args={[LANE_WIDTH, VISIBLE_RANGE / 2]} />
                        <meshStandardMaterial color={COLORS[i]} transparent opacity={activeLanes[i] ? 0.3 : 0} />
                    </mesh>
                    <mesh>
                        <boxGeometry args={[1.6, 0.05, 1.2]} />
                        <meshStandardMaterial color={activeLanes[i] ? 'white' : COLORS[i]} transparent opacity={activeLanes[i] ? 0.8 : 0.15} />
                    </mesh>
                    <Text position={[0, 0.4, 0]} fontSize={0.4} color={activeLanes[i] ? 'white' : COLORS[i]} font="/fonts/font.woff">
                        {key}
                    </Text>
                </group>
            ))}
            <mesh position={[0, 0.05, 0]}>
                <boxGeometry args={[LANE_COUNT * LANE_WIDTH, 0.02, 0.05]} />
                <meshStandardMaterial color="white" emissive="white" emissiveIntensity={10} />
            </mesh>
        </group>
    );
}

function EngineTimer({ songTimeRef, isPlaying, notes, hitNotesRef, onRating }: {
    songTimeRef: React.MutableRefObject<number>; isPlaying: boolean;
    notes: NoteEvent[]; hitNotesRef: React.MutableRefObject<Set<string | number>>;
    onRating: (r: string) => void;
}) {
    useFrame((_state, delta) => {
        if (!isPlaying) return;
        songTimeRef.current += delta;
        notes.forEach(note => {
            if (!hitNotesRef.current.has(note.id) && songTimeRef.current > note.time + WINDOW_GOOD) {
                hitNotesRef.current.add(note.id);
                onRating('MISS');
            }
        });
    });
    return null;
}

// ── Game Panel: leaderboard + vote + submit ────────────────────────────────────
interface LeaderboardEntry {
    rank: number; user_id: string; display_name?: string;
    score: number; weighted_score: number; track_id?: string;
}
interface VoteState { upvotes: number; downvotes: number; ratio: number; }

function GamePanel({
    score, combo, perfect, trackId, onClose,
}: { score: number; combo: number; perfect: number; trackId?: string; onClose: () => void }) {
    const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
    const [voteState, setVoteState] = useState<VoteState>({ upvotes: 0, downvotes: 0, ratio: 0 });
    const [myVote, setMyVote] = useState<'up' | 'down' | null>(null);
    const [displayName, setDisplayName] = useState('');
    const [submitted, setSubmitted] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [panelTab, setPanelTab] = useState<'board' | 'vote' | 'submit'>('board');

    const fetchBoard = useCallback(async () => {
        try {
            const res = await fetch('/api/leaderboard?limit=10');
            const data = await res.json();
            setLeaderboard(data.leaderboard || []);
        } catch { /* silent */ }
    }, []);

    const fetchVotes = useCallback(async () => {
        if (!trackId) return;
        try {
            const res = await fetch(`/api/vote?track_id=${trackId}`);
            const data = await res.json();
            setVoteState(data);
        } catch { /* silent */ }
    }, [trackId]);

    useEffect(() => {
        let cancelled = false;
        async function load() {
            try {
                const boardRes = await fetch('/api/leaderboard?limit=10');
                const boardData = await boardRes.json();
                if (!cancelled) setLeaderboard(boardData.leaderboard || []);
            } catch { /* silent */ }
            if (!trackId) return;
            try {
                const voteRes = await fetch(`/api/vote?track_id=${trackId}`);
                const voteData = await voteRes.json();
                if (!cancelled) setVoteState(voteData);
            } catch { /* silent */ }
        }
        void load();
        return () => { cancelled = true; };
    }, [trackId]);

    const submitVote = async (vote: 'up' | 'down') => {
        if (!trackId || myVote) return;
        setMyVote(vote);
        try {
            await fetch('/api/vote', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ track_id: trackId, user_id: getGuestId(), vote }),
            });
            fetchVotes();
        } catch { /* silent */ }
    };

    const submitScore = async () => {
        if (submitted || score === 0) return;
        setSubmitting(true);
        try {
            await fetch('/api/leaderboard', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    user_id: getGuestId(),
                    display_name: displayName.trim() || 'Guest',
                    score, combo, perfect,
                    upvote_ratio: voteState.ratio,
                    track_id: trackId,
                }),
            });
            setSubmitted(true);
            fetchBoard();
        } catch { /* silent */ }
        setSubmitting(false);
    };

    const PANEL_TABS = [
        { id: 'board', label: 'BOARD', Icon: Trophy },
        { id: 'vote', label: 'VOTE', Icon: ThumbsUp },
        { id: 'submit', label: 'SUBMIT', Icon: Send },
    ] as const;

    return (
        <div
            className="flex flex-col overflow-hidden"
            style={{ width: '220px', background: 'rgba(2,2,8,0.97)', borderLeft: '1px solid #1a0f00' }}
        >
            {/* Panel header */}
            <div className="flex items-center justify-between px-3 py-2" style={{ borderBottom: '1px solid #1a0f00' }}>
                <span className="font-mono text-[0.4rem] tracking-[0.5em] uppercase" style={{ color: '#B89A5A' }}>
                    Arena
                </span>
                <button onClick={onClose} style={{ color: '#3D2F10' }}>
                    <X size={12} />
                </button>
            </div>

            {/* Tab nav */}
            <div className="flex" style={{ borderBottom: '1px solid #1a0f00' }}>
                {PANEL_TABS.map(({ id, label, Icon }) => (
                    <button
                        key={id}
                        onClick={() => setPanelTab(id)}
                        className="flex-1 flex flex-col items-center gap-0.5 py-2 transition-all"
                        style={{
                            background: panelTab === id ? 'rgba(201,168,76,0.06)' : 'transparent',
                            borderBottom: panelTab === id ? '1px solid #C9A84C' : '1px solid transparent',
                        }}
                    >
                        <Icon size={10} style={{ color: panelTab === id ? '#C9A84C' : '#3D2F10' }} />
                        <span className="font-mono text-[0.35rem] tracking-widest" style={{ color: panelTab === id ? '#C9A84C' : '#3D2F10' }}>
                            {label}
                        </span>
                    </button>
                ))}
            </div>

            {/* Tab content */}
            <div className="flex-1 overflow-y-auto p-3">

                {/* LEADERBOARD */}
                {panelTab === 'board' && (
                    <div className="flex flex-col gap-1.5">
                        <p className="font-mono text-[0.35rem] tracking-[0.5em] uppercase mb-2" style={{ color: '#3D2F10' }}>
                            Top Scores
                        </p>
                        {leaderboard.length === 0 ? (
                            <p className="font-mono text-[0.4rem] text-center py-4" style={{ color: '#3D2F10' }}>
                                No scores yet.{'\n'}Be first!
                            </p>
                        ) : (
                            leaderboard.map((entry, i) => (
                                <div
                                    key={entry.user_id + i}
                                    className="flex items-center gap-2 px-2 py-1.5"
                                    style={{ background: i === 0 ? 'rgba(201,168,76,0.06)' : 'rgba(255,255,255,0.02)', border: `1px solid ${i === 0 ? '#3D2F10' : 'transparent'}` }}
                                >
                                    <span className="font-mono text-[0.4rem] w-4 shrink-0 text-right" style={{ color: i < 3 ? '#C9A84C' : '#3D2F10' }}>
                                        {i + 1}
                                    </span>
                                    <span className="flex-1 font-mono text-[0.4rem] truncate" style={{ color: '#F5F0E8' }}>
                                        {entry.display_name || 'Guest'}
                                    </span>
                                    <span className="font-mono text-[0.4rem] tabular-nums shrink-0" style={{ color: '#C9A84C' }}>
                                        {entry.score.toLocaleString()}
                                    </span>
                                </div>
                            ))
                        )}
                        <button
                            onClick={fetchBoard}
                            className="mt-2 w-full py-1.5 font-mono text-[0.35rem] tracking-widest uppercase transition-colors"
                            style={{ border: '1px solid #1a0f00', color: '#3D2F10' }}
                        >
                            Refresh
                        </button>
                    </div>
                )}

                {/* VOTE */}
                {panelTab === 'vote' && (
                    <div className="flex flex-col items-center gap-4 py-4">
                        <p className="font-mono text-[0.35rem] tracking-[0.5em] uppercase text-center" style={{ color: '#3D2F10' }}>
                            Rate This Track
                        </p>
                        <div className="flex gap-4">
                            <button
                                onClick={() => submitVote('up')}
                                disabled={!!myVote}
                                className="flex flex-col items-center gap-1 px-4 py-3 transition-all disabled:opacity-40"
                                style={{
                                    border: `1px solid ${myVote === 'up' ? '#22c55e' : '#1a0f00'}`,
                                    background: myVote === 'up' ? 'rgba(34,197,94,0.1)' : 'transparent',
                                }}
                            >
                                <ThumbsUp size={16} style={{ color: myVote === 'up' ? '#22c55e' : '#3D2F10' }} />
                                <span className="font-mono text-[0.4rem]" style={{ color: '#B89A5A' }}>{voteState.upvotes}</span>
                            </button>
                            <button
                                onClick={() => submitVote('down')}
                                disabled={!!myVote}
                                className="flex flex-col items-center gap-1 px-4 py-3 transition-all disabled:opacity-40"
                                style={{
                                    border: `1px solid ${myVote === 'down' ? '#ef4444' : '#1a0f00'}`,
                                    background: myVote === 'down' ? 'rgba(239,68,68,0.1)' : 'transparent',
                                }}
                            >
                                <ThumbsDown size={16} style={{ color: myVote === 'down' ? '#ef4444' : '#3D2F10' }} />
                                <span className="font-mono text-[0.4rem]" style={{ color: '#B89A5A' }}>{voteState.downvotes}</span>
                            </button>
                        </div>
                        {myVote && (
                            <p className="font-mono text-[0.4rem] tracking-widest uppercase text-center" style={{ color: '#C9A84C' }}>
                                Vote recorded
                            </p>
                        )}
                        <div className="w-full mt-2">
                            <div className="flex justify-between mb-1">
                                <span className="font-mono text-[0.35rem]" style={{ color: '#3D2F10' }}>Approval</span>
                                <span className="font-mono text-[0.35rem]" style={{ color: '#C9A84C' }}>
                                    {Math.round(voteState.ratio * 100)}%
                                </span>
                            </div>
                            <div className="w-full h-[2px] rounded-full overflow-hidden" style={{ background: '#1a0f00' }}>
                                <div
                                    className="h-full transition-all duration-500"
                                    style={{ width: `${voteState.ratio * 100}%`, background: 'linear-gradient(90deg, #C9A84C, #22c55e)' }}
                                />
                            </div>
                        </div>
                    </div>
                )}

                {/* SUBMIT */}
                {panelTab === 'submit' && (
                    <div className="flex flex-col gap-3 py-2">
                        <p className="font-mono text-[0.35rem] tracking-[0.5em] uppercase" style={{ color: '#3D2F10' }}>
                            Submit Score
                        </p>

                        {/* Current score summary */}
                        <div className="p-3" style={{ border: '1px solid #1a0f00', background: 'rgba(201,168,76,0.03)' }}>
                            {[
                                ['Score', score.toLocaleString()],
                                ['Combo', `${combo}×`],
                                ['Perfect', perfect],
                            ].map(([label, val]) => (
                                <div key={label as string} className="flex justify-between">
                                    <span className="font-mono text-[0.4rem]" style={{ color: '#3D2F10' }}>{label}</span>
                                    <span className="font-mono text-[0.4rem] tabular-nums" style={{ color: '#C9A84C' }}>{val}</span>
                                </div>
                            ))}
                        </div>

                        {submitted ? (
                            <div className="text-center py-4">
                                <div className="text-[#C9A84C] text-lg mb-1">◆</div>
                                <p className="font-mono text-[0.4rem] tracking-widest uppercase" style={{ color: '#C9A84C' }}>
                                    Score submitted!
                                </p>
                            </div>
                        ) : (
                            <>
                                <div>
                                    <label className="font-mono text-[0.35rem] tracking-widest uppercase block mb-1" style={{ color: '#3D2F10' }}>
                                        Display Name
                                    </label>
                                    <input
                                        type="text"
                                        maxLength={20}
                                        placeholder="Your name"
                                        value={displayName}
                                        onChange={e => setDisplayName(e.target.value)}
                                        className="w-full py-2 px-2 outline-none font-mono text-[0.45rem]"
                                        style={{
                                            background: 'rgba(0,0,0,0.5)',
                                            border: '1px solid #1a0f00',
                                            color: '#F5F0E8',
                                        }}
                                        onFocus={e => (e.currentTarget.style.borderColor = '#C9A84C')}
                                        onBlur={e => (e.currentTarget.style.borderColor = '#1a0f00')}
                                    />
                                </div>
                                <button
                                    onClick={submitScore}
                                    disabled={submitting || score === 0}
                                    className="w-full py-2.5 font-mono text-[0.45rem] tracking-[0.4em] uppercase transition-all disabled:opacity-30"
                                    style={{ background: '#C9A84C', color: '#000', border: '1px solid #C9A84C' }}
                                >
                                    {submitting ? 'Sending...' : 'Submit to Board'}
                                </button>
                                {score === 0 && (
                                    <p className="font-mono text-[0.35rem] text-center" style={{ color: '#3D2F10' }}>
                                        Play first to earn a score
                                    </p>
                                )}
                            </>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
}

// ── Main RhythmEngine ─────────────────────────────────────────────────────────
export default function RhythmEngine() {
    const { isPlaying, bpm, currentTrack } = useEngine();
    const { score, combo, perfect, increment, weighted_score } = useScoreStore();
    const songTimeRef = useRef(0);
    const [activeLanes, setActiveLanes] = useState([false, false, false, false, false]);
    const [rating, setRating] = useState<string | null>(null);
    const hitNotesRef = useRef<Set<string | number>>(new Set());
    const [showPanel, setShowPanel] = useState(false);

    const notes: NoteEvent[] = useMemo(() => {
        const list: NoteEvent[] = [];
        const beatDuration = 60 / bpm;
        const eighthNote = beatDuration / 2;
        for (let i = 0; i < 400; i++) {
            const time = 3 + (i * eighthNote);
            const isDownBeat = i % 2 === 0;
            const isQuarterBeat = i % 4 === 0;
            const seed = Math.abs(Math.sin(i * 1.58 + bpm));
            const spawnChance = isQuarterBeat ? 0.9 : (isDownBeat ? 0.4 : 0.2);
            if (seed < spawnChance) {
                const lane = Math.abs(Math.floor(Math.sin(i * 13.5) * 5)) % LANE_COUNT;
                list.push({ id: `note-${i}`, lane, time, duration: (i % 32 === 0) ? beatDuration : 0 });
                if (isQuarterBeat && seed < 0.3)
                    list.push({ id: `note-${i}-alt`, lane: (lane + 2) % LANE_COUNT, time, duration: 0 });
            }
        }
        return list;
    }, [bpm]);

    const handleRating = useCallback((r: string) => {
        setRating(r);
        increment(r as 'PERFECT' | 'GREAT' | 'GOOD' | 'MISS');
        setTimeout(() => setRating(null), 800);
    }, [increment]);

    const processInput = useCallback((laneIndex: number) => {
        if (!isPlaying) return;
        const nearestNote = notes.find(n =>
            n.lane === laneIndex &&
            !hitNotesRef.current.has(n.id) &&
            Math.abs(songTimeRef.current - n.time) < WINDOW_GOOD
        );
        if (nearestNote) {
            const diff = Math.abs(songTimeRef.current - nearestNote.time);
            hitNotesRef.current.add(nearestNote.id);
            if (diff < WINDOW_PERFECT) handleRating('PERFECT');
            else if (diff < WINDOW_GREAT) handleRating('GREAT');
            else handleRating('GOOD');
        }
    }, [notes, isPlaying, handleRating]);

    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            const index = KEYS.indexOf(e.key.toUpperCase());
            if (index !== -1 && !activeLanes[index]) {
                setActiveLanes(prev => { const next = [...prev]; next[index] = true; return next; });
                processInput(index);
            }
        };
        const handleKeyUp = (e: KeyboardEvent) => {
            const index = KEYS.indexOf(e.key.toUpperCase());
            if (index !== -1) setActiveLanes(prev => { const next = [...prev]; next[index] = false; return next; });
        };
        window.addEventListener('keydown', handleKeyDown);
        window.addEventListener('keyup', handleKeyUp);
        return () => { window.removeEventListener('keydown', handleKeyDown); window.removeEventListener('keyup', handleKeyUp); };
    }, [activeLanes, processInput]);

    return (
        <div className="w-full h-full flex overflow-hidden">

            {/* Canvas area */}
            <div className="flex-1 relative min-w-0 bg-[#020202]">
                <Canvas>
                    <PerspectiveCamera makeDefault position={[0, 5, 9]} rotation={[-0.42, 0, 0]} />
                    <ambientLight intensity={0.15} />
                    <pointLight position={[0, 10, -5]} intensity={0.8} color="#06b6d4" />
                    <pointLight position={[-4, 5, 0]} intensity={0.4} color="#d946ef" />
                    <pointLight position={[4, 5, 0]} intensity={0.4} color="#f97316" />
                    <ScrollingGrid />
                    <HitZone activeLanes={activeLanes} />
                    <EngineTimer songTimeRef={songTimeRef} isPlaying={isPlaying} notes={notes} hitNotesRef={hitNotesRef} onRating={handleRating} />
                    {notes.map(note => (
                        <Note key={note.id} lane={note.lane} time={note.time} duration={note.duration}
                            noteId={note.id} songTimeRef={songTimeRef} hitNotesRef={hitNotesRef} />
                    ))}
                    <fog attach="fog" args={['#000', 12, VISIBLE_RANGE]} />
                </Canvas>

                {/* HUD: score */}
                <div className="absolute top-6 left-6 flex flex-col gap-1 pointer-events-none">
                    <span className="font-mono text-[0.4rem] text-cyan-500/50 uppercase tracking-[0.3em]">5-LANE · OVR ENGINE</span>
                    <div className="mt-2">
                        <div className="font-mono text-[0.4rem] text-zinc-600 uppercase">Score</div>
                        <div className="text-3xl font-black text-white tabular-nums tracking-tighter">{score.toLocaleString()}</div>
                        <div className="font-mono text-[0.35rem]" style={{ color: '#B89A5A' }}>
                            WT: {weighted_score().toFixed(0)}
                        </div>
                    </div>
                </div>

                {/* HUD: combo */}
                {combo > 1 && (
                    <div className="absolute top-6 pointer-events-none" style={{ right: showPanel ? '8px' : '8px' }}>
                        <div className="font-mono text-[0.4rem] text-zinc-600 uppercase text-right mb-1">Combo</div>
                        <div className="text-3xl font-black text-cyan-400 tabular-nums text-right">{combo}×</div>
                    </div>
                )}

                {/* Panel toggle */}
                <button
                    onClick={() => setShowPanel(v => !v)}
                    className="absolute top-4 right-4 flex items-center gap-1.5 px-3 py-1.5 font-mono text-[0.4rem] tracking-widest uppercase transition-all z-10"
                    style={{
                        background: showPanel ? 'rgba(201,168,76,0.1)' : 'rgba(0,0,0,0.7)',
                        border: `1px solid ${showPanel ? '#C9A84C' : '#1a0f00'}`,
                        color: showPanel ? '#C9A84C' : '#3D2F10',
                    }}
                >
                    <Trophy size={10} />
                    {showPanel ? 'Close' : 'Arena'}
                </button>

                {/* Key hints */}
                <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex gap-2 pointer-events-none">
                    {KEYS.map((key, i) => (
                        <div
                            key={key}
                            className="w-6 h-6 flex items-center justify-center font-mono text-[0.5rem] font-bold"
                            style={{
                                background: activeLanes[i] ? COLORS[i] : 'rgba(0,0,0,0.6)',
                                border: `1px solid ${COLORS[i]}`,
                                color: activeLanes[i] ? '#000' : COLORS[i],
                                boxShadow: activeLanes[i] ? `0 0 8px ${COLORS[i]}` : 'none',
                            }}
                        >
                            {key}
                        </div>
                    ))}
                </div>

                {/* Rating pop */}
                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none text-center">
                    {rating && (
                        <div className={`text-4xl font-black italic tracking-widest animate-bounce ${
                            rating === 'PERFECT' ? 'text-cyan-400' :
                            rating === 'GREAT' ? 'text-fuchsia-400' :
                            rating === 'GOOD' ? 'text-yellow-400' : 'text-red-500 opacity-50'
                        }`}>{rating}</div>
                    )}
                </div>
            </div>

            {/* Game panel */}
            {showPanel && (
                <GamePanel
                    score={score}
                    combo={combo}
                    perfect={perfect}
                    trackId={currentTrack?.id}
                    onClose={() => setShowPanel(false)}
                />
            )}
        </div>
    );
}
