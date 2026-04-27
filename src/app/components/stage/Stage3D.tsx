"use client";
import { useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { PerspectiveCamera } from '@react-three/drei';
import * as THREE from 'three';
import { useEngine } from '../../context/EngineContext';

function VinylRecord({ position, isPlaying, bpm }: {
    position: [number, number, number];
    isPlaying: boolean;
    bpm: number;
}) {
    const vinyl = useRef<THREE.Mesh>(null!);
    useFrame((_, delta) => {
        if (!vinyl.current || !isPlaying) return;
        vinyl.current.rotation.y += (bpm / 60) * delta * 1.8;
    });
    return (
        <group position={position}>
            <mesh>
                <cylinderGeometry args={[0.56, 0.56, 0.04, 32]} />
                <meshStandardMaterial color="#1a1a1a" metalness={0.8} roughness={0.2} />
            </mesh>
            <mesh ref={vinyl} position={[0, 0.03, 0]}>
                <cylinderGeometry args={[0.5, 0.5, 0.015, 32]} />
                <meshStandardMaterial color="#080808" metalness={0.9} roughness={0.1} />
            </mesh>
            <mesh position={[0, 0.045, 0]}>
                <cylinderGeometry args={[0.1, 0.1, 0.01, 16]} />
                <meshStandardMaterial color="#C9A84C" emissive="#C9A84C" emissiveIntensity={0.5} />
            </mesh>
            <mesh position={[0.38, 0.07, 0.28]} rotation={[0, -0.5, 0]}>
                <boxGeometry args={[0.38, 0.015, 0.015]} />
                <meshStandardMaterial color="#999" metalness={1} roughness={0.2} />
            </mesh>
        </group>
    );
}

function DJCharacter({ position }: { position: [number, number, number] }) {
    return (
        <group position={position}>
            {/* Torso */}
            <mesh position={[0, 0.65, 0]}>
                <boxGeometry args={[0.6, 0.8, 0.38]} />
                <meshStandardMaterial color="#10102a" metalness={0.3} roughness={0.7} />
            </mesh>
            {/* Chest accent */}
            <mesh position={[0, 0.7, 0.2]}>
                <boxGeometry args={[0.18, 0.08, 0.01]} />
                <meshStandardMaterial color="#C9A84C" emissive="#C9A84C" emissiveIntensity={1} />
            </mesh>
            {/* Head */}
            <mesh position={[0, 1.18, 0]}>
                <sphereGeometry args={[0.22, 14, 14]} />
                <meshStandardMaterial color="#1e1e3a" metalness={0.2} roughness={0.8} />
            </mesh>
            {/* Headphone arc */}
            <mesh position={[0, 1.24, 0]} rotation={[0, 0, 0]}>
                <torusGeometry args={[0.27, 0.028, 8, 20, Math.PI]} />
                <meshStandardMaterial color="#C9A84C" emissive="#C9A84C" emissiveIntensity={0.6} />
            </mesh>
            {/* Left ear cup */}
            <mesh position={[-0.27, 1.18, 0]} rotation={[0, 0, Math.PI / 2]}>
                <cylinderGeometry args={[0.07, 0.07, 0.05, 12]} />
                <meshStandardMaterial color="#C9A84C" emissive="#C9A84C" emissiveIntensity={0.4} />
            </mesh>
            {/* Right ear cup */}
            <mesh position={[0.27, 1.18, 0]} rotation={[0, 0, Math.PI / 2]}>
                <cylinderGeometry args={[0.07, 0.07, 0.05, 12]} />
                <meshStandardMaterial color="#C9A84C" emissive="#C9A84C" emissiveIntensity={0.4} />
            </mesh>
            {/* Left arm */}
            <mesh position={[-0.44, 0.52, 0.18]} rotation={[0.7, 0, 0.45]}>
                <cylinderGeometry args={[0.07, 0.06, 0.65, 8]} />
                <meshStandardMaterial color="#10102a" metalness={0.3} roughness={0.7} />
            </mesh>
            {/* Right arm */}
            <mesh position={[0.44, 0.52, 0.18]} rotation={[0.7, 0, -0.45]}>
                <cylinderGeometry args={[0.07, 0.06, 0.65, 8]} />
                <meshStandardMaterial color="#10102a" metalness={0.3} roughness={0.7} />
            </mesh>
            {/* Legs */}
            <mesh position={[-0.15, 0.05, 0]}>
                <boxGeometry args={[0.22, 0.5, 0.28]} />
                <meshStandardMaterial color="#0a0a14" />
            </mesh>
            <mesh position={[0.15, 0.05, 0]}>
                <boxGeometry args={[0.22, 0.5, 0.28]} />
                <meshStandardMaterial color="#0a0a14" />
            </mesh>
        </group>
    );
}

function DJTable() {
    return (
        <group position={[0, 0.5, 0.9]}>
            <mesh>
                <boxGeometry args={[3.3, 0.07, 1.5]} />
                <meshStandardMaterial color="#0e0e1a" metalness={0.7} roughness={0.3} />
            </mesh>
            <mesh position={[0, -0.35, 0.68]}>
                <boxGeometry args={[3.3, 0.62, 0.05]} />
                <meshStandardMaterial color="#090912" metalness={0.8} roughness={0.2} />
            </mesh>
            <mesh position={[0, -0.04, 0.71]}>
                <boxGeometry args={[3.3, 0.015, 0.01]} />
                <meshStandardMaterial color="#C9A84C" emissive="#C9A84C" emissiveIntensity={1.2} />
            </mesh>
            {([-1.45, 1.45] as number[]).map(x => (
                <mesh key={x} position={[x, -0.36, 0]}>
                    <boxGeometry args={[0.07, 0.72, 0.07]} />
                    <meshStandardMaterial color="#1a1a1a" metalness={0.9} />
                </mesh>
            ))}
        </group>
    );
}

function Mixer() {
    return (
        <group position={[0, 0.58, 0.9]}>
            <mesh>
                <boxGeometry args={[0.65, 0.1, 0.85]} />
                <meshStandardMaterial color="#080812" metalness={0.7} roughness={0.3} />
            </mesh>
            {([-0.18, 0, 0.18] as number[]).map((x, i) => (
                <mesh key={i} position={[x, 0.07, 0]}>
                    <cylinderGeometry args={[0.028, 0.028, 0.05, 8]} />
                    <meshStandardMaterial color="#C9A84C" emissive="#C9A84C" emissiveIntensity={0.6} />
                </mesh>
            ))}
            <mesh position={[0, 0.06, 0.3]}>
                <boxGeometry args={[0.5, 0.02, 0.02]} />
                <meshStandardMaterial color="#06b6d4" emissive="#06b6d4" emissiveIntensity={1} />
            </mesh>
        </group>
    );
}

function EdgeLights() {
    const xs = [-4.6, -3.1, -1.5, 0, 1.5, 3.1, 4.6] as number[];
    const colors = ['#06b6d4', '#d946ef', '#C9A84C', '#06b6d4', '#C9A84C', '#d946ef', '#06b6d4'];
    return (
        <>
            {xs.map((x, i) => (
                <mesh key={i} position={[x, 0.32, 3.9]}>
                    <boxGeometry args={[0.14, 0.05, 0.05]} />
                    <meshStandardMaterial color={colors[i]} emissive={colors[i]} emissiveIntensity={4} />
                </mesh>
            ))}
        </>
    );
}

function PulsingSpot({ position, color, targetPos }: {
    position: [number, number, number];
    color: string;
    targetPos: [number, number, number];
}) {
    const ref = useRef<THREE.SpotLight>(null!);
    useFrame((state) => {
        if (!ref.current) return;
        ref.current.intensity = 1.8 + Math.sin(state.clock.getElapsedTime() * 1.4) * 0.5;
    });
    return (
        <spotLight
            ref={ref}
            position={position}
            color={color}
            intensity={1.8}
            angle={0.45}
            penumbra={0.6}
            target-position={targetPos}
        />
    );
}

function VenueScene() {
    const { isPlaying, bpm } = useEngine();
    return (
        <>
            <PerspectiveCamera makeDefault position={[0, 3.8, 9.5]} rotation={[-0.35, 0, 0]} />

            <ambientLight intensity={0.04} color="#1a0a2e" />
            <PulsingSpot position={[-4.5, 7, 3]} color="#06b6d4" targetPos={[0, 0, 0]} />
            <PulsingSpot position={[4.5, 7, 3]} color="#d946ef" targetPos={[0, 0, 0]} />
            <spotLight position={[0, 5.5, -1]} color="#C9A84C" intensity={1.2} angle={0.4} penumbra={0.5} />
            <pointLight position={[0, 1.8, 1.2]} color="#C9A84C" intensity={0.5} distance={4} />
            <pointLight position={[-2, 2, 2]} color="#06b6d4" intensity={0.3} distance={5} />
            <pointLight position={[2, 2, 2]} color="#d946ef" intensity={0.3} distance={5} />

            {/* Venue floor */}
            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]}>
                <planeGeometry args={[40, 40]} />
                <meshStandardMaterial color="#040408" metalness={0.4} roughness={0.9} />
            </mesh>

            {/* Stage platform */}
            <mesh position={[0, 0.15, -1]} receiveShadow>
                <boxGeometry args={[12, 0.3, 11]} />
                <meshStandardMaterial color="#0b0b18" metalness={0.5} roughness={0.6} />
            </mesh>

            {/* Stage front lip */}
            <mesh position={[0, 0.15, 4.1]}>
                <boxGeometry args={[12, 0.32, 0.2]} />
                <meshStandardMaterial color="#C9A84C" emissive="#C9A84C" emissiveIntensity={0.4} metalness={0.9} />
            </mesh>

            <EdgeLights />
            <DJTable />
            <Mixer />
            <VinylRecord position={[-0.95, 0.59, 0.9]} isPlaying={isPlaying} bpm={bpm} />
            <VinylRecord position={[0.95, 0.59, 0.9]} isPlaying={isPlaying} bpm={bpm} />
            <DJCharacter position={[0, 0.3, -0.1]} />

            {/* Back wall */}
            <mesh position={[0, 3.5, -5.8]}>
                <planeGeometry args={[14, 9]} />
                <meshStandardMaterial color="#04040e" />
            </mesh>
            <mesh position={[0, 7.55, -5.7]}>
                <boxGeometry args={[14, 0.08, 0.08]} />
                <meshStandardMaterial color="#C9A84C" emissive="#C9A84C" emissiveIntensity={1.5} />
            </mesh>
            {/* Side walls */}
            <mesh position={[-6.5, 3.5, -1]} rotation={[0, Math.PI / 2, 0]}>
                <planeGeometry args={[10, 9]} />
                <meshStandardMaterial color="#030308" side={THREE.BackSide} />
            </mesh>
            <mesh position={[6.5, 3.5, -1]} rotation={[0, -Math.PI / 2, 0]}>
                <planeGeometry args={[10, 9]} />
                <meshStandardMaterial color="#030308" side={THREE.BackSide} />
            </mesh>

            <fog attach="fog" args={['#020206', 10, 28]} />
        </>
    );
}

export default function Stage3D() {
    return (
        <div className="w-full h-full bg-black" style={{ minHeight: '280px' }}>
            <Canvas shadows style={{ width: '100%', height: '100%' }}>
                <VenueScene />
            </Canvas>
        </div>
    );
}
