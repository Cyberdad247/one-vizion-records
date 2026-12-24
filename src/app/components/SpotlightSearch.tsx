"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Image from 'next/image';
import {pages} from '@/lib/directory';
import { useRouter } from 'next/navigation';
import { Search, Play, User, Disc3, ArrowRight } from 'lucide-react';

type TrackHit = {
    id: string;
    title: string;
    artist: string;
    bpm: number;
    cover_url: string | null;
};

type ArtistHit = {
    slug: string;
    name: string;
    tagline: string;
    genre: string;
    accent: string;
};

type AlbumHit = {
    slug: string;
    album: string;
    artist: string;
    year: string;
    genre: string;
    coverUrl: string | null;
    live?: boolean;
};

type SearchResponse = {
    query: string;
    tracks: TrackHit[];
    artists: ArtistHit[];
    albums: AlbumHit[];
    total: number;
    tracksOffline: boolean;
};

type ItemKind = 'track' | 'artist' | 'album' | 'link';

type Item = {
    key: string;
    kind: ItemKind;
    label: string;
    sub: string;
    href: string;
    cover?: string | null;
    accent?: string;
    trackId?: string;
};

const QUICK_LINKS: Item[] = [
    { key: 'link-venue', kind: 'link', label: 'Venue', sub: 'Live stage, jukebox and rhythm arena', href: '/venue' },
    { key: 'link-artists', kind: 'link', label: 'Artists', sub: 'The Christmas 26 roster', href: '/artists' },
    { key: 'link-catalog', kind: 'link', label: 'Catalog', sub: 'Christmas 26 and the archive', href: '/catalog' },
    { key: 'link-about', kind: 'link', label: 'About', sub: 'One Vizion Records', href: '/about' },
];

const GROUP_LABELS: Record<ItemKind, string> = {
    track: 'Tracks',
    artist: 'Artists',
    album: 'Albums',
    link: 'Jump to',
};

function isEditableTarget(target: EventTarget | null): boolean {
    if (!(target instanceof HTMLElement)) return false;
    const tag = target.tagName;
    return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable;
}

export default function SpotlightSearch() {
    const router = useRouter();
    const [open, setOpen] = useState(false);
    const [query, setQuery] = useState('');
    const [results, setResults] = useState<SearchResponse | null>(null);
    const [loading, setLoading] = useState(false);
    const [activeIndex, setActiveIndex] = useState(0);
    const triggerRef = useRef<HTMLButtonElement | null>(null);
    const inputRef = useRef<HTMLInputElement | null>(null);

    const trimmed = query.trim();

    const close = useCallback((restoreFocus = true) => {
        setOpen(false);
        setQuery('');
        setResults(null);
        setLoading(false);
        setActiveIndex(0);
        if (restoreFocus) triggerRef.current?.focus();
    }, []);

    // Open with "/" or Cmd/Ctrl+K, close with Escape.
    useEffect(() => {
        const onKeyDown = (e: KeyboardEvent) => {
            if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
                e.preventDefault();
                setOpen(prev => !prev);
                return;
            }
            if (e.key === '/' && !isEditableTarget(e.target) && !e.metaKey && !e.ctrlKey && !e.altKey) {
                e.preventDefault();
                setOpen(true);
                return;
            }
            if (e.key === 'Escape') {
                setOpen(prev => {
                    if (prev) triggerRef.current?.focus();
                    return false;
                });
            }
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, []);

    // Focus the field and lock background scroll while open.
    useEffect(() => {
        if (!open) return;
        inputRef.current?.focus();
        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        return () => { document.body.style.overflow = previousOverflow; };
    }, [open]);

    // Debounced search request.
    useEffect(() => {
        if (!open || !trimmed) return;
        const controller = new AbortController();
        const timer = window.setTimeout(async () => {
            try {
                const res = await fetch(`/api/search?q=${encodeURIComponent(trimmed)}`, { signal: controller.signal });
                if (!res.ok) throw new Error(`Search failed: ${res.status}`);
                const data = (await res.json()) as SearchResponse;
                if (controller.signal.aborted) return;
                setActiveIndex(0);
                setResults(data);
            } catch (err) {
                if (!(err instanceof DOMException && err.name === 'AbortError')) {
                    console.warn('Search failed:', err);
                    setResults({ query: trimmed, tracks: [], artists: [], albums: [], total: 0, tracksOffline: true });
                }
            } finally {
                if (!controller.signal.aborted) setLoading(false);
            }
        }, 140);
        return () => {
            window.clearTimeout(timer);
            controller.abort();
        };
    }, [open, trimmed]);

    const items = useMemo<Item[]>(() => {
        if (!trimmed) return QUICK_LINKS;
        const pageItems:Item[]=pages.filter(row=>row.slice(0,3).join(' ').toLowerCase().includes(trimmed.toLowerCase()))
            .map(([href,label,sub])=>({key:'page-'+href,kind:'link',label,sub,href}));
        if (!results) return pageItems;
        const trackItems: Item[] = results.tracks.map(track => ({
            key: `track-${track.id}`,
            kind: 'track',
            label: track.title,
            sub: `${track.artist} · ${track.bpm} BPM`,
            href: `/listen?play=${encodeURIComponent(track.id)}`,
            cover: track.cover_url,
            accent: '#C9A84C',
            trackId: track.id,
        }));
        const artistItems: Item[] = results.artists.map(artist => ({
            key: `artist-${artist.slug}`,
            kind: 'artist',
            label: artist.name,
            sub: artist.tagline,
            href: `/artists/${artist.slug}`,
            accent: artist.accent,
        }));
        const albumItems: Item[] = results.albums.map(album => ({
            key: `album-${album.slug}`,
            kind: 'album',
            label: album.album,
            sub: `${album.artist} · ${album.year} · ${album.genre}`,
            href: `/catalog?q=${encodeURIComponent(album.album)}`,
            cover: album.coverUrl,
            accent: '#C9A84C',
        }));
        return [...trackItems, ...artistItems, ...albumItems, ...pageItems];
    }, [trimmed, results]);



    const navigate = useCallback((item: Item | undefined) => {
        if (!item) return;
        close(false);

        router.push(item.href);
    }, [close, router]);

    const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
        if (e.key === 'ArrowDown') {
            e.preventDefault();
            if (items.length > 0) setActiveIndex(i => (i + 1) % items.length);
        } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            if (items.length > 0) setActiveIndex(i => (i - 1 + items.length) % items.length);
        } else if (e.key === 'Home' && items.length > 0) {
            e.preventDefault();
            setActiveIndex(0);
        } else if (e.key === 'End' && items.length > 0) {
            e.preventDefault();
            setActiveIndex(items.length - 1);
        } else if (e.key === 'Enter') {
            e.preventDefault();
            navigate(items[activeIndex]);
        } else if (e.key === 'Tab') {
            const focusables = Array.from(e.currentTarget.querySelectorAll<HTMLElement>('input, button'));
            if (focusables.length === 0) return;
            const current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
            const pos = current ? focusables.indexOf(current) : -1;
            const next = e.shiftKey
                ? (pos <= 0 ? focusables[focusables.length - 1] : focusables[pos - 1])
                : (pos === -1 || pos === focusables.length - 1 ? focusables[0] : focusables[pos + 1]);
            e.preventDefault();
            next.focus();
        } else if (e.key === 'Escape') {
            e.preventDefault();
            close();
        }
    };

    const groups = useMemo(() => {
        const order: ItemKind[] = ['track', 'artist', 'album', 'link'];
        return order
            .map(kind => ({
                kind,
                label: GROUP_LABELS[kind],
                entries: items
                    .map((item, index) => ({ item, index }))
                    .filter(entry => entry.item.kind === kind),
            }))
            .filter(group => group.entries.length > 0);
    }, [items]);

    return (
        <>
            <button
                ref={triggerRef}
                type="button"
                onClick={() => setOpen(true)}
                aria-haspopup="dialog"
                aria-expanded={open}
                aria-label="Search music, artists and pages"
                className="flex items-center gap-2 h-9 px-2.5 sm:px-3 shrink-0 transition-colors duration-150 hover:text-[#C9A84C] focus-visible:outline-none"
                style={{ border: '1px solid #3D2F10', color: '#7A6230', background: 'rgba(0,0,0,0.35)' }}
            >
                <Search size={13} aria-hidden="true" />
                <span className="hidden sm:inline font-mono text-[0.45rem] tracking-[0.4em] uppercase">Search</span>
                <kbd
                    className="hidden md:inline font-mono text-[0.42rem] px-1.5 py-0.5 leading-none"
                    style={{ border: '1px solid #3D2F10', color: '#7A6230' }}
                >
                    /
                </kbd>
            </button>

            {open && (
                <div className="fixed inset-0 z-[70]" role="presentation">
                    <div
                        className="absolute inset-0"
                        style={{ background: 'rgba(0,0,0,0.66)', backdropFilter: 'blur(3px)', WebkitBackdropFilter: 'blur(3px)' }}
                        onClick={() => close()}
                        aria-hidden="true"
                    />
                    <div className="absolute left-1/2 top-[11vh] w-[min(92vw,640px)] -translate-x-1/2">
                        <div
                            role="dialog"
                            aria-modal="true"
                            aria-label="Search One Vizion Records"
                            className="spotlight-panel spotlight-enter"
                            style={{ border: '1px solid rgba(201,168,76,0.24)', boxShadow: '0 28px 90px rgba(0,0,0,0.7)' }}
                            onKeyDown={handleKeyDown}
                        >
                            {/* Field */}
                            <div className="flex items-center gap-3 px-5 h-14" style={{ borderBottom: '1px solid rgba(201,168,76,0.14)' }}>
                                <Search size={16} aria-hidden="true" style={{ color: '#C9A84C' }} />
                                <input
                                    ref={inputRef}
                                    type="text"
                                    value={query}
                                    onChange={e => {
                                        const next = e.target.value;
                                        if (next.trim() !== trimmed) {
                                            setResults(null);
                                            setActiveIndex(0);
                                            setLoading(Boolean(next.trim()));
                                        }
                                        setQuery(next);
                                    }}
                                    placeholder="Search music and pages"
                                    aria-label="Search music, artists and pages"
                                    role="combobox"
                                    aria-expanded="true"
                                    aria-controls="spotlight-results"
                                    aria-autocomplete="list"
                                    aria-activedescendant={items[activeIndex] ? `spotlight-opt-${activeIndex}` : undefined}
                                    autoComplete="off"
                                    spellCheck={false}
                                    className="flex-1 min-w-0 bg-transparent outline-none text-base placeholder:text-[#5A4A20]"
                                    style={{ color: '#F5F0E8', fontFamily: 'var(--font-geist-sans)' }}
                                />
                                {loading ? (
                                    <span className="font-mono text-[0.45rem] tracking-[0.3em] uppercase" style={{ color: '#7A6230' }}>···</span>
                                ) : (
                                    <button
                                        type="button"
                                        onClick={() => close()}
                                        className="font-mono text-[0.42rem] tracking-[0.2em] uppercase px-1.5 py-1 transition-colors hover:text-[#C9A84C]"
                                        style={{ border: '1px solid #3D2F10', color: '#7A6230' }}
                                    >
                                        esc
                                    </button>
                                )}
                            </div>

                            {/* Results */}
                            <div id="spotlight-results" role="listbox" aria-label="Search results" className="max-h-[56vh] overflow-y-auto py-2">
                                {groups.map(group => (
                                    <div key={group.kind} role="group" aria-label={group.label}>
                                        <p
                                            className="font-mono text-[0.4rem] tracking-[0.5em] uppercase px-5 pt-3 pb-1.5"
                                            style={{ color: '#7A6230' }}
                                        >
                                            {group.label}
                                        </p>
                                        {group.entries.map(({ item, index }) => {
                                            const active = index === activeIndex;
                                            const accent = item.accent ?? '#C9A84C';
                                            return (
                                                <div
                                                    key={item.key}
                                                    id={`spotlight-opt-${index}`}
                                                    role="option"
                                                    aria-selected={active}
                                                    tabIndex={-1}
                                                    onMouseEnter={() => setActiveIndex(index)}
                                                    onMouseDown={e => { e.preventDefault(); navigate(item); }}
                                                    className="flex items-center gap-3 px-5 py-2.5 cursor-pointer transition-colors duration-100"
                                                    style={{
                                                        background: active ? 'rgba(201,168,76,0.10)' : 'transparent',
                                                        borderLeft: `2px solid ${active ? accent : 'transparent'}`,
                                                    }}
                                                >
                                                    <div
                                                        className="w-9 h-9 shrink-0 relative overflow-hidden flex items-center justify-center"
                                                        style={{ border: '1px solid rgba(201,168,76,0.16)', background: '#0B0B12' }}
                                                    >
                                                        {item.cover ? (
                                                            <Image src={item.cover} alt="" fill className="object-cover" sizes="36px" />
                                                        ) : item.kind === 'track' ? (
                                                            <Play size={12} aria-hidden="true" style={{ color: accent }} />
                                                        ) : item.kind === 'artist' ? (
                                                            <User size={13} aria-hidden="true" style={{ color: accent }} />
                                                        ) : item.kind === 'album' ? (
                                                            <Disc3 size={14} aria-hidden="true" style={{ color: accent }} />
                                                        ) : (
                                                            <ArrowRight size={13} aria-hidden="true" style={{ color: accent }} />
                                                        )}
                                                    </div>
                                                    <div className="min-w-0 flex-1">
                                                        <p
                                                            className="text-sm truncate leading-snug"
                                                            style={{ fontFamily: 'var(--font-cormorant, Georgia, serif)', color: active ? '#FFE9A8' : '#F5F0E8', fontWeight: 500 }}
                                                        >
                                                            {item.label}
                                                        </p>
                                                        <p className="font-mono text-[0.42rem] tracking-widest uppercase truncate" style={{ color: '#7A6230' }}>
                                                            {item.sub}
                                                        </p>
                                                    </div>
                                                    {active && (
                                                        <span className="font-mono text-[0.4rem] tracking-[0.3em] uppercase shrink-0" style={{ color: accent }}>
                                                            Open
                                                        </span>
                                                    )}
                                                </div>
                                            );
                                        })}
                                    </div>
                                ))}

                                {trimmed && !loading && results && items.length === 0 && (
                                    <div className="px-5 py-10 text-center">
                                        <p className="text-lg" style={{ fontFamily: 'var(--font-cormorant, Georgia, serif)', color: '#8A8070' }}>
                                            No matches for &ldquo;{trimmed}&rdquo;
                                        </p>
                                        <p className="font-mono text-[0.42rem] tracking-[0.4em] uppercase mt-2" style={{ color: '#3D2F10' }}>
                                            {results.tracksOffline ? 'Track catalog offline · try an artist or album' : 'Try a track, artist or album name'}
                                        </p>
                                    </div>
                                )}
                                {trimmed && loading && items.length === 0 && (
                                    <div className="px-5 py-10 text-center font-mono text-[0.45rem] tracking-[0.4em] uppercase" style={{ color: '#3D2F10' }}>
                                        Searching...
                                    </div>
                                )}
                            </div>

                            {/* Key hints */}
                            <div
                                className="hidden sm:flex items-center gap-6 px-5 h-9 font-mono text-[0.4rem] tracking-[0.3em] uppercase"
                                style={{ borderTop: '1px solid rgba(201,168,76,0.12)', color: '#5A4A20' }}
                                aria-hidden="true"
                            >
                                <span>↑↓ Navigate</span>
                                <span>↵ Open</span>
                                <span>esc Close</span>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
}
