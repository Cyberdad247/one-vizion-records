"use client";
import { useEffect, useRef } from 'react';
import { motion, useMotionValue, useSpring } from 'framer-motion';

export default function SpotlightCursor() {
    const mouseX = useMotionValue(-200);
    const mouseY = useMotionValue(-200);
    const isHovering = useRef(false);
    const sizeMotion = useMotionValue(24);

    const springConfig = { damping: 22, stiffness: 200, mass: 0.5 };
    const x = useSpring(mouseX, springConfig);
    const y = useSpring(mouseY, springConfig);
    const size = useSpring(sizeMotion, { damping: 18, stiffness: 280 });

    useEffect(() => {
        document.body.setAttribute('data-cursor-ready', 'true');

        const move = (e: MouseEvent) => { mouseX.set(e.clientX); mouseY.set(e.clientY); };
        const enter = (e: MouseEvent) => {
            const target = e.target as HTMLElement;
            const isInteractive = target.closest('a, button, input, select, textarea, [role="button"], [tabindex]');
            isHovering.current = !!isInteractive;
            sizeMotion.set(isInteractive ? 64 : 24);
        };
        const leave = () => { mouseX.set(-200); mouseY.set(-200); };

        window.addEventListener('mousemove', move);
        window.addEventListener('mouseover', enter);
        window.addEventListener('mouseleave', leave);
        return () => {
            document.body.removeAttribute('data-cursor-ready');
            window.removeEventListener('mousemove', move);
            window.removeEventListener('mouseover', enter);
            window.removeEventListener('mouseleave', leave);
        };
    }, [mouseX, mouseY, sizeMotion]);

    return (
        <motion.div
            className="fixed pointer-events-none z-[10000]"
            style={{ x, y, translateX: '-50%', translateY: '-50%', top: 0, left: 0, width: size, height: size }}
            aria-hidden="true"
        >
            <motion.div
                className="absolute inset-0 rounded-full"
                style={{
                    background: 'radial-gradient(circle, rgba(255,210,117,0.15) 0%, rgba(201,168,76,0.05) 50%, transparent 70%)',
                    scale: 2.5,
                    mixBlendMode: 'screen',
                }}
            />
            <div
                className="absolute rounded-full"
                style={{ inset: '40%', background: '#C9A84C', boxShadow: '0 0 6px 2px rgba(201,168,76,0.6)' }}
            />
        </motion.div>
    );
}
