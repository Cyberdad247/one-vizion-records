'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LABEL_LINKS } from '@/lib/label-links';

// Site-wide footer. Hidden on the full-screen venue (home) and in admin.
export default function SiteFooter() {
    const pathname = usePathname();
    if (pathname === '/' || pathname.startsWith('/admin')) return null;

    const link = 'font-mono text-[0.55rem] tracking-[0.35em] uppercase transition-colors hover:text-[#C9A84C]';
    return (
        <footer className="mt-16 px-6 py-10 text-center" style={{ borderTop: '1px solid #1a0f00' }}>
            <nav aria-label="Label channels" className="flex flex-wrap justify-center gap-x-8 gap-y-3 mb-5">
                <a href={LABEL_LINKS.youtube} target="_blank" rel="noopener noreferrer" className={link} style={{ color: '#B89A5A' }}>YouTube ↗</a>
                <a href={LABEL_LINKS.suno} target="_blank" rel="noopener noreferrer" className={link} style={{ color: '#B89A5A' }}>Suno ↗</a>
                <Link href="/no-nicki" className={link} style={{ color: '#F6DC8A' }}>No-Nicki</Link>
                <Link href="/christmas26" className={link} style={{ color: '#F6DC8A' }}>Christmas 26</Link>
                <Link href="/members" className={link} style={{ color: '#F6DC8A' }}>Members</Link>
                <a href="/app" className={link} style={{ color: '#F6DC8A' }}>Get the app</a>
                <Link href="/watch" className={link} style={{ color: '#B89A5A' }}>Watch</Link>
                <Link href="/artists" className={link} style={{ color: '#B89A5A' }}>Artists</Link>
                <Link href="/catalog" className={link} style={{ color: '#B89A5A' }}>Catalog</Link>
            </nav>
            <p className="font-mono text-[0.5rem] tracking-[0.3em] uppercase" style={{ color: '#3D2F10' }}>
                One Vizion Records · All rights reserved
            </p>
        </footer>
    );
}
