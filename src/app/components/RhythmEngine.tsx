"use client";
import React, { useRef, useMemo, useState, useEffect, useCallback } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { PerspectiveCamera, Text } from '@react-three/drei';
import * as THREE from 'three';
import { useEngine } from '../context/EngineContext';
import { useScoreStore } from '../stores/scoreStore';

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

interface NoteEvent {
    id: string | number;
    lane: number;
    time: number;
    duration?: number;
}

interface NoteProps {
    lane: number;
    time: number;
    duration?: number;
    songTimeRef: React.MutableRefObject<number>;
    hitNotesRef: React.MutableRefObject<Set<string | number>>;
    noteId: string | number;
}

function Note({ lane, time, duration = 0, songTimeRef, hitNotesRef, noteId }: NoteProps) {
    const mesh = useRef<THREE.Mesh>(null!);
    const materialRef = useRef<THREE.MeshStandardMaterial>(null!);

    useFrame(() => {
        if (!mesh.current) return;
        const songTime = songTimeRef.current;
        if (hitNotesRef.current.has(noteId)) { mesh.current.visible = false; return; }
        const zPos = (songTime - time) * FALL_SPEED + HIT_Z;
        const isVisible = zPos < 5 && zPos > -VISIBLE_RANGE;
        mesh.current.visible = isVisible;
        if (isVisible) {
            mesh.current.position.z = -zPos;
            if (materialRef.current) {
                materialRef.current.opacity = zPos > -5 ? 1 : (zPos + VISIBLE_RANGE) / (VISIBLE_RANGE - 5);
            }
        }
    });

    const noteLength = duration > 0 ? duration * FALL_SPEED : 0.6;

    return (
        <mesh ref={mesh} position={[(lane - 2) * LANE_WIDTH, 0, 0]} visible={false}>
            <boxGeometry args={[1.4, 0.2, noteLength]} />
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
        ctx.strokeStyle = 'rgba(255,255,255,0.05)';
        ctx.lineWidth = 1;
        ctx.strokeRect(0, 0, size, size);
        const tex = new THREE.CanvasTexture(canvas);
        tex.wrapS = THREE.RepeatWrapping;
        tex.wrapT = THREE.RepeatWrapping;
        tex.repeat.set(LANE_COUNT, 20);
        return tex;
    }, []);

    useFrame((state) => {
        if (mesh.current) {
            (mesh.current.material as THREE.MeshStandardMaterial).map!.offset.y = -(state.clock.getElapsedTime() * 1.5) % 1;
        }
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

interface EngineTimerProps {
    songTimeRef: React.MutableRefObject<number>;
    isPlaying: boolean;
    notes: NoteEvent[];
    hitNotesRef: React.MutableRefObject<Set<string | number>>;
    onRating: (r: string) => void;
}

function EngineTimer({ songTimeRef, isPlaying, notes, hitNotesRef, onRating }: EngineTimerProps) {
    useFrame((_state, delta) => {
        if (!isPlaying) return;
        const current = songTimeRef.current + delta;
        songTimeRef.current = current;
        notes.forEach(note => {
            if (!hitNotesRef.current.has(note.id) && current > note.time + WINDOW_GOOD) {
                hitNotesRef.current.add(note.id);
                onRating('MISS');
            }
        });
    });
    return null;
}

export default function RhythmEngine() {
    const { isPlaying, bpm } = useEngine();
    const { score, combo, increment, weighted_score } = useScoreStore();
    const songTimeRef = useRef(0);
    const [activeLanes, setActiveLanes] = useState([false, false, false, false, false]);
    const [rating, setRating] = useState<string | null>(null);
    const hitNotesRef = useRef<Set<string | number>>(new Set());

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
                if (isQuarterBeat && seed < 0.3) {
                    list.push({ id: `note-${i}-alt`, lane: (lane + 2) % LANE_COUNT, time, duration: 0 });
                }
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
        <div className="w-full h-full relative bg-[#020202] overflow-hidden">
            <Canvas>
                <PerspectiveCamera makeDefault position={[0, 5, 9]} rotation={[-0.42, 0, 0]} />
                <ambientLight intensity={0.15} />
                <pointLight position={[0, 10, -5]} intensity={0.8} color="#06b6d4" />
                <pointLight position={[-4, 5, 0]} intensity={0.4} color="#d946ef" />
                <pointLight position={[4, 5, 0]} intensity={0.4} color="#f97316" />
                <ScrollingGrid />
                <HitZone activeLanes={activeLanes} />
                <EngineTimer
                    songTimeRef={songTimeRef}
                    isPlaying={isPlaying}
                    notes={notes}
                    hitNotesRef={hitNotesRef}
                    onRating={handleRating}
                />
                {notes.map(note => (
                    <Note
                        key={note.id}
                        lane={note.lane}
                        time={note.time}
                        duration={note.duration}
                        noteId={note.id}
                        songTimeRef={songTimeRef}
                        hitNotesRef={hitNotesRef}
                    />
                ))}
                <fog attach="fog" args={['#000', 12, VISIBLE_RANGE]} />
            </Canvas>

            {/* HUD */}
            <div className="absolute top-6 left-6 flex flex-col gap-1 pointer-events-none">
                <span className="text-[10px] font-mono text-cyan-500/50 uppercase tracking-[0.3em]">ENGINE_CORE · 5-LANE</span>
                <div className="flex items-center gap-3">
                    <div className="w-1.5 h-1.5 rounded-full bg-cyan-400 shadow-[0_0_8px_#06b6d4]" />
                    <span className="text-xl font-black text-white italic tracking-tighter">ONYX SENSITIVITY</span>
                </div>
                <div className="mt-3">
                    <div className="text-[10px] font-mono text-zinc-600 uppercase">Score</div>
                    <div className="text-3xl font-black text-white tabular-nums tracking-tighter">{score.toLocaleString()}</div>
                    <div className="text-[9px] font-mono" style={{ color: '#7A6230' }}>
                        WEIGHTED: {weighted_score().toFixed(1)}
                    </div>
                </div>
            </div>

            {combo > 1 && (
                <div className="absolute top-6 right-6 text-right pointer-events-none">
                    <div className="text-[10px] font-mono text-zinc-600 uppercase mb-1">Combo</div>
                    <div className="text-3xl font-black text-cyan-400 tabular-nums">{combo}×</div>
                </div>
            )}

            {/* Key hint strip */}
            <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex gap-2 pointer-events-none">
                {KEYS.map((key, i) => (
                    <div
                        key={key}
                        className="w-6 h-6 flex items-center justify-center font-mono text-[0.5rem] font-bold transition-all"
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
                    }`}>
                        {rating}
                    </div>
                )}
            </div>
        </div>
    );
}
