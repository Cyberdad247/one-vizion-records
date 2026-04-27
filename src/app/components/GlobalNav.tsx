"use client";
import Link from 'next/link';
import { usePathname } from 'next/navigation';

const NAV_LINKS = [
    { href: '/', label: 'Venue' },
    { href: '/artists', label: 'Artists' },
    { href: '/catalog', label: 'Catalog' },
    { href: '/about', label: 'About' },
];

function NavLink({ href, label }: { href: string; label: string }) {
    const pathname = usePathname();
    const active = pathname === href || (href !== '/' && pathname.startsWith(href));
    return (
        <Link
            href={href}
            className="font-mono text-[0.5rem] tracking-[0.4em] uppercase transition-colors duration-200 hover:text-[#C9A84C]"
            style={{ color: active ? '#C9A84C' : '#7A6230' }}
        >
            {label}
        </Link>
    );
}

export default function GlobalNav() {
    return (
        <nav
            className="fixed top-0 inset-x-0 z-40 h-14 flex items-center px-6 gap-6"
            style={{
                background: 'rgba(4,4,8,0.97)',
                borderBottom: '1px solid #3D2F10',
                backdropFilter: 'blur(12px)',
            }}
        >
            {/* OVR Brand */}
            <Link href="/" className="flex items-center gap-3 mr-6 shrink-0">
                <span className="text-[#C9A84C] text-xs font-mono tracking-[0.4em]">⬡</span>
                <span
                    className="uppercase tracking-[0.25em] text-sm leading-none"
                    style={{ fontFamily: 'var(--font-cormorant, Georgia, serif)', color: '#C9A84C', fontWeight: 600 }}
                >
                    One Vizion
                </span>
                <span className="font-mono text-[0.4rem] tracking-[0.5em] uppercase hidden sm:block" style={{ color: '#7A6230' }}>
                    Records
                </span>
            </Link>

            {/* Divider */}
            <div className="h-4 w-px shrink-0" style={{ background: '#3D2F10' }} />

            {/* Nav links */}
            <div className="flex items-center gap-7">
                {NAV_LINKS.map(({ href, label }) => (
                    <NavLink key={href} href={href} label={label} />
                ))}
            </div>

            {/* Right: shimmer line */}
            <div className="ml-auto h-px w-16 hidden lg:block" style={{ background: 'linear-gradient(to right, transparent, #3D2F10)' }} />
        </nav>
    );
}
