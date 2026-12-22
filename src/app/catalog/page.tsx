"use client";
import { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { fetchOnyxAlbums, OnyxAlbum } from '@/lib/onyx-bridge';

export default function CatalogPage() {
    const [albums, setAlbums] = useState<OnyxAlbum[]>([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [genreFilter, setGenreFilter] = useState('');

    useEffect(() => {
        const initial = new URLSearchParams(window.location.search).get('q');
        fetchOnyxAlbums().then(data => {
            setAlbums(data);
            if (initial) setSearch(initial);
        }).catch(()=>setAlbums([])).finally(()=>setLoading(false));
    }, []);

    const genres = useMemo(() => {
        const g = new Set(albums.map(a => a.genre).filter(Boolean));
        return Array.from(g).sort();
    }, [albums]);

    const filtered = useMemo(() => {
        const q = search.toLowerCase();
        return albums.filter(a => {
            const matchSearch = !q || a.album.toLowerCase().includes(q) || a.artist.toLowerCase().includes(q);
            const matchGenre = !genreFilter || a.genre === genreFilter;
            return matchSearch && matchGenre;
        });
    }, [albums, search, genreFilter]);

    return (
        <div className="min-h-screen bg-black text-white overflow-x-hidden pb-32">

            {/* Header */}
            <div className="relative px-8 lg:px-16 pt-16 pb-12 border-b border-white/5">
                <div
                    className="absolute inset-0 pointer-events-none"
                    style={{ background: 'radial-gradient(ellipse 80% 60% at 50% 0%, rgba(201,168,76,0.05) 0%, transparent 70%)' }}
                />
                <div className="relative">
                    <Link
                        href="/"
                        className="inline-block font-mono text-[0.6rem] tracking-[0.5em] uppercase mb-6 transition-colors hover:text-[#C9A84C]"
                        style={{ color: '#7A6230' }}
                    >
                        ← Label home
                    </Link>

                    <div className="flex items-center gap-3 mb-2">
                        <div className="h-px w-12" style={{ background: '#C9A84C' }} />
                        <span className="font-mono text-[0.55rem] tracking-[0.6em] uppercase" style={{ color: '#7A6230' }}>
                            One Vizion Records
                        </span>
                    </div>

                    <h1
                        className="text-5xl md:text-7xl uppercase tracking-widest text-gold mb-2"
                        style={{ fontFamily: 'var(--font-cormorant, Georgia, serif)', fontWeight: 600 }}
                    >
                        Album catalog
                    </h1>

                    <p className="font-mono text-[0.6rem] tracking-[0.4em] uppercase" style={{ color: '#7A6230' }}>
                        {loading ? 'indexing...' : `${albums.length} releases archived`}
                    </p>
                </div>
            </div>

            <Link href="/listen" className="inline-block mx-8 my-4 text-gold underline">Open the listening room →</Link>
            {/* Filters */}
            <div className="px-8 lg:px-16 py-6 flex flex-col sm:flex-row gap-4 border-b border-white/5">
                <input
                    type="text"
                    placeholder="Search album or artist..."
                    aria-label="Search album or artist"
                    value={search}
                    onChange={e => setSearch(e.target.value)}
                    className="flex-1 bg-transparent px-4 py-2.5 font-mono text-xs text-white placeholder:text-zinc-700 focus:outline-none transition-colors"
                    style={{ border: '1px solid rgba(255,255,255,0.08)', letterSpacing: '0.1em' }}
                />
                <select
                    value={genreFilter}
                    onChange={e => setGenreFilter(e.target.value)}
                    className="bg-black font-mono text-xs text-zinc-400 px-4 py-2.5 focus:outline-none cursor-pointer appearance-none"
                    aria-label="Filter by genre"
                    style={{ border: '1px solid rgba(255,255,255,0.08)', minWidth: '160px' }}
                >
                    <option value="">All Genres</option>
                    {genres.map(g => <option key={g} value={g}>{g}</option>)}
                </select>
                {(search || genreFilter) && (
                    <button
                        onClick={() => { setSearch(''); setGenreFilter(''); }}
                        className="font-mono text-[0.5rem] tracking-widest uppercase transition-colors hover:text-white"
                        style={{ color: '#7A6230' }}
                    >
                        Clear
                    </button>
                )}
            </div>

            {/* Result count */}
            {!loading && (search || genreFilter) && (
                <div className="px-8 lg:px-16 pt-6">
                    <span className="font-mono text-[0.5rem] tracking-widest uppercase" style={{ color: '#3D2F10' }}>
                        {filtered.length} result{filtered.length !== 1 ? 's' : ''}
                    </span>
                </div>
            )}

            {/* Grid */}
            <div className="px-8 lg:px-16 py-8">
                {loading ? (
                    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
                        {Array.from({ length: 15 }).map((_, i) => (
                            <div
                                key={i}
                                className="aspect-square animate-pulse"
                                style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.05)' }}
                            />
                        ))}
                    </div>
                ) : filtered.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-24 gap-4">
                        <div className="w-16 h-16 rounded-full border flex items-center justify-center" style={{ borderColor: '#3D2F10' }}>
                            <div className="w-3 h-3 rounded-full" style={{ background: '#3D2F10' }} />
                        </div>
                        <p className="font-mono text-[0.55rem] tracking-[0.5em] uppercase" style={{ color: '#3D2F10' }}>
                            {albums.length === 0 ? 'Vault offline — onyx catalog unavailable' : 'No results found'}
                        </p>
                    </div>
                ) : (
                    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
                        {filtered.map(album => (
                            <AlbumCard key={album.slug} album={album} />
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}

function AlbumCard({ album }: { album: OnyxAlbum }) {
    const [broken,setBroken]=useState(false);
    return (
        <Link href={`/listen?album=${encodeURIComponent(album.slug)}`}
            className="block group cursor-pointer transition-all duration-300 hover:scale-[1.03]"
            style={{
                border: '1px solid rgba(201,168,76,0.12)',
                background: 'linear-gradient(135deg, #0A0A0F 0%, #060606 100%)',
            }}
        >
            {/* Cover art */}
            <div className="aspect-square relative overflow-hidden" style={{ background: '#0D0D12' }}>
                {album.coverUrl && !broken ? (
                    <Image
                        src={album.coverUrl}
                        onError={()=>setBroken(true)}
                        alt={album.album}
                        fill
                        className="object-cover group-hover:scale-105 transition-transform duration-500"
                        sizes="(max-width: 768px) 50vw, (max-width: 1200px) 25vw, 20vw"
                    />
                ) : (
                    <div className="w-full h-full flex items-center justify-center">
                        <div
                            className="w-14 h-14 rounded-full border-2 flex items-center justify-center group-hover:rotate-[360deg] transition-transform duration-[2s] ease-linear"
                            style={{ borderColor: '#3D2F10', background: '#060504' }}
                        >
                            <div className="w-3 h-3 rounded-full" style={{ background: '#C9A84C', opacity: 0.35 }} />
                        </div>
                    </div>
                )}

                {album.autogenTheme && (
                    <div
                        className="absolute top-2 right-2 px-1.5 py-0.5"
                        style={{ background: 'rgba(0,0,0,0.8)', border: '1px solid rgba(201,168,76,0.25)' }}
                    >
                        <span className="font-mono text-[0.38rem] tracking-widest uppercase" style={{ color: '#C9A84C' }}>
                            {album.autogenTheme}
                        </span>
                    </div>
                )}

                <div
                    className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none"
                    style={{ background: 'linear-gradient(to top, rgba(0,0,0,0.55) 0%, transparent 50%)' }}
                />
            </div>

            {/* Metadata */}
            <div className="p-3">
                <h3
                    className="text-sm mb-0.5 truncate leading-snug"
                    style={{ fontFamily: 'var(--font-cormorant, Georgia, serif)', color: '#F5F0E8', fontWeight: 500 }}
                    title={album.album}
                >
                    {album.album}
                </h3>
                <p
                    className="font-mono text-[0.48rem] tracking-widest truncate mb-1.5 uppercase"
                    style={{ color: '#7A6230' }}
                    title={album.artist}
                >
                    {album.artist}
                </p>
                <div className="flex items-center justify-between gap-1">
                    <span
                        className="font-mono text-[0.44rem] tracking-wider truncate"
                        style={{ color: '#3D2F10' }}
                        title={`${album.genre}${album.subgenre ? ` · ${album.subgenre}` : ''}`}
                    >
                        {album.genre}{album.subgenre ? ` · ${album.subgenre}` : ''}
                    </span>
                    <span className="font-mono text-[0.44rem] shrink-0" style={{ color: '#3D2F10' }}>
                        {album.year}
                    </span>
                </div>
            </div>
        </Link>
    );
}
