import React, { useRef, useEffect } from 'react';
import { useEngine } from '../context/EngineContext';

interface WaveformVisualizerProps {
    isPlaying: boolean;
    analyser: AnalyserNode | null;
    color?: string;
}

export default function WaveformVisualizer({ isPlaying, analyser, color = '#06b6d4' }: WaveformVisualizerProps) {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const animationRef = useRef<number | null>(null);
    const { bpm } = useEngine();

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        if (!analyser) {
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            ctx.beginPath();
            ctx.moveTo(0, canvas.height / 2);
            ctx.lineTo(canvas.width, canvas.height / 2);
            ctx.strokeStyle = color;
            ctx.lineWidth = 1;
            ctx.globalAlpha = 0.3;
            ctx.stroke();
            ctx.globalAlpha = 1;
            return;
        }

        const bufferLength = analyser.frequencyBinCount;
        const dataArray = new Uint8Array(bufferLength);

        const draw = () => {
            animationRef.current = requestAnimationFrame(draw);
            analyser.getByteFrequencyData(dataArray);
            ctx.clearRect(0, 0, canvas.width, canvas.height);

            const barWidth = (canvas.width / bufferLength) * 2;
            let x = 0;
            const beatInterval = 60 / (bpm || 120);
            const time = analyser.context.currentTime;
            const pulse = 1 + 0.2 * Math.sin((time / beatInterval) * Math.PI * 2);

            for (let i = 0; i < bufferLength; i++) {
                const barHeight = (dataArray[i] / 255) * canvas.height * 0.8 * pulse;
                const gradient = ctx.createLinearGradient(0, canvas.height, 0, 0);
                gradient.addColorStop(0, color);
                gradient.addColorStop(0.5, '#d946ef');
                gradient.addColorStop(1, '#6366f1');
                ctx.fillStyle = gradient;
                const yPos = (canvas.height - barHeight) / 2;
                ctx.fillRect(x, yPos, barWidth, barHeight);
                x += barWidth + 1;
            }
        };

        if (isPlaying) {
            draw();
        } else {
            if (animationRef.current) cancelAnimationFrame(animationRef.current);
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            ctx.beginPath();
            ctx.moveTo(0, canvas.height / 2);
            ctx.lineTo(canvas.width, canvas.height / 2);
            ctx.strokeStyle = color;
            ctx.lineWidth = 1;
            ctx.stroke();
        }

        return () => {
            if (animationRef.current) cancelAnimationFrame(animationRef.current);
        };
    }, [isPlaying, analyser, color, bpm]);

    return (
        <canvas
            ref={canvasRef}
            className="w-full h-full opacity-60 pointer-events-none"
            width={600}
            height={80}
        />
    );
}
