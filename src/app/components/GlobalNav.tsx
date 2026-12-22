"use client";
import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import SpotlightSearch from './SpotlightSearch';

const NAV_LINKS = [
    { href: '/', label: 'Venue' },
    { href: '/booth/index.html?city=1', label: 'City' },
    { href: '/inside', label: 'Tour' },
    { href: '/artists', label: 'Artists' },
    { href: '/charts', label: 'Charts' },
    { href: '/listen', label: 'Listen' },
    { href: '/watch', label: 'Watch' },
    { href: '/jobs', label: 'Jobs' },
    { href: '/members', label: 'Members' },
    { href: '/apply', label: 'Join' },
];

function NavLink({ href, label }: { href: string; label: string }) {
    const pathname = usePathname();
    const active = pathname === href || (href !== '/' && pathname.startsWith(href));
    return (
        <Link
            href={href}
            aria-current={active ? 'page' : undefined}
            className="font-mono text-[0.5rem] tracking-[0.28em] sm:tracking-[0.4em] uppercase transition-colors duration-150 hover:text-[#C9A84C]"
            style={{ color: active ? '#C9A84C' : '#7A6230' }}
        >
            {label}
        </Link>
    );
}

export default function GlobalNav() {
    return (
        <nav
            className="glass-nav fixed top-0 inset-x-0 z-40 h-14 flex items-center px-4 sm:px-6 gap-3 sm:gap-6"
            aria-label="Primary"
            style={{ borderBottom: '1px solid rgba(61,47,16,0.8)' }}
        >
            {/* OVR Brand */}
            <Link href="/" className="flex items-center gap-2 sm:gap-3 mr-1 sm:mr-6 shrink-0" aria-label="One Vizion Records home">
                <Image src="/brand/ovr-logo.png" alt="" width={28} height={28} priority className="rounded-sm" style={{ boxShadow: '0 0 12px rgba(212,175,55,0.35)' }} />
                <span
                    className="uppercase tracking-[0.2em] sm:tracking-[0.25em] text-xs sm:text-sm leading-none whitespace-nowrap hidden sm:inline"
                    style={{ fontFamily: 'var(--font-cormorant, Georgia, serif)', color: '#C9A84C', fontWeight: 600 }}
                >
                    One Vizion
                </span>
                <span className="font-mono text-[0.4rem] tracking-[0.5em] uppercase hidden lg:block" style={{ color: '#7A6230' }}>
                    Records
                </span>
            </Link>

            {/* Divider */}
            <div className="h-4 w-px shrink-0 hidden sm:block" style={{ background: '#3D2F10' }} aria-hidden="true" />

            {/* Nav links */}
            <div className="flex items-center gap-4 sm:gap-7 min-w-0 overflow-x-auto whitespace-nowrap py-3 pr-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden [mask-image:linear-gradient(to_right,black_85%,transparent)] sm:[mask-image:none]">
                <a href="/app" className="text-xs font-semibold text-[#F6DC8A]">Play / Install</a>
                <a href="/club.html#learn" className="text-xs font-semibold text-[#F6DC8A]">Classes</a>
                <a href="/club.html#shop" className="text-xs font-semibold text-[#F6DC8A]">Merch</a>
                <a href="/club.html#tips" className="text-xs font-semibold text-[#F6DC8A]">Tip jar</a>
                {NAV_LINKS.map(({ href, label }) => (
                    <NavLink key={href} href={href} label={label} />
                ))}
            </div>

            {/* Right: search */}
            <div className="ml-auto flex items-center gap-3 shrink-0">
                <div className="h-px w-16 hidden xl:block" style={{ background: 'linear-gradient(to right, transparent, #3D2F10)' }} aria-hidden="true" />
                <SpotlightSearch />
            </div>
        </nav>
    );
}
