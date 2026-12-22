import Link from 'next/link';
import { notFound } from 'next/navigation';
import { isArtistCredit } from '@/lib/artists';
import { findRosterArtist } from '@/lib/roster';
import { getTracks, type Track } from '@/lib/notebook';
import ArtistTabs from '@/app/components/ArtistTabs';
import { LABEL_LINKS } from '@/lib/label-links';
import { sunoEmbedUrl, sunoIdFromAudioUrl } from '@/lib/suno';

import {cache} from 'react';
import {absolute,schema,seo} from '@/lib/site';
const lookup=cache(findRosterArtist);
export async function generateMetadata({params}:{params:Promise<{slug:string}>}){
    const {slug}=await params;
    const result=await lookup(slug);
    if(!result)return {robots:{index:false}};
    const {artist}=result;
    return seo('/artists/'+encodeURIComponent(slug),artist.name+' | One Vizion Records',artist.bio.slice(0,170));
}
export const dynamic = 'force-dynamic';

export default async function ArtistPage({ params }: { params: Promise<{ slug: string }> }) {
    const { slug } = await params;
    const found = await lookup(slug);
    if (!found) notFound();
    const { artist, albums } = found;

    let tracks: Track[] = [];
    try {
        tracks = await getTracks();
    } catch {
        tracks = [];
    }
    const credits = tracks.filter(track => isArtistCredit(track.artist, artist.name));
    const inAlbums = new Set(albums.flatMap(a => a.track_ids));
    const sunoSongs = credits
        .filter(track => !inAlbums.has(track.id))
        .map(track => ({ track, id: sunoIdFromAudioUrl(track.audio_url) }))
        .filter((s): s is { track: Track; id: string } => !!s.id)
        .slice(0, 12);
    const albumViews = albums.map(album => ({
        album,
        songs: album.track_ids
            .map(id => tracks.find(t => t.id === id))
            .filter((t): t is Track => !!t)
            .map(t => ({ track: t, sunoId: sunoIdFromAudioUrl(t.audio_url) })),
    }));
    const sunoLink = artist.links?.suno ?? LABEL_LINKS.suno;
    const youtubeLink = artist.links?.youtube ?? LABEL_LINKS.youtube;

    return (
        <div className="min-h-screen bg-black text-white overflow-x-hidden">

            <script type="application/ld+json" dangerouslySetInnerHTML={{__html:schema({
                '@context':'https://schema.org','@type':'ProfilePage',url:absolute('/artists/'+encodeURIComponent(slug)),
                mainEntity:{'@type':'MusicGroup',name:artist.name,genre:artist.genre,description:artist.bio}
            })}}/>
            {/* Artist hero */}
            <div
                className="relative h-[60vh] min-h-[420px] flex items-end overflow-hidden"
                style={{ background: 'linear-gradient(160deg, #0A0A0F 0%, #1A1208 40%, #0D0810 100%)' }}
            >
                <div
                    className="absolute inset-0 pointer-events-none"
                    style={{
                        background: `radial-gradient(ellipse 65% 75% at 55% 0%, ${artist.accent}1f 0%, transparent 60%)`,
                        animation: 'spotlight-sweep 12s ease-in-out infinite',
                    }}
                />

                {[15, 85].map(pos => (
                    <div
                        key={pos}
                        className="absolute top-0 bottom-0 w-px opacity-20"
                        style={{
                            left: `${pos}%`,
                            background: `linear-gradient(180deg, transparent 0%, ${artist.accent} 30%, ${artist.accent} 70%, transparent 100%)`,
                        }}
                    />
                ))}

                <Link
                    href="/artists"
                    className="absolute top-8 left-8 font-mono text-[0.6rem] tracking-[0.5em] uppercase transition-colors hover:text-[#C9A84C]"
                    style={{ color: '#7A6230' }}
                >
                    ← All Artists
                </Link>

                <div className="relative px-8 lg:px-16 pb-12 w-full">
                    <div className="flex items-center gap-3 mb-4">
                        <div className="h-px w-12" style={{ background: artist.accent }} />
                        <span className="font-mono text-[0.55rem] tracking-[0.6em] uppercase" style={{ color: '#7A6230' }}>
                            {artist.badge ?? 'Artist Suite · Christmas 26'}
                        </span>
                    </div>

                    <h1
                        className="text-6xl md:text-8xl lg:text-9xl uppercase tracking-wider text-gold mb-4"
                        style={{ fontFamily: 'var(--font-cormorant, Georgia, serif)', fontWeight: 600 }}
                    >
                        {artist.name}
                    </h1>

                    <p
                        className="max-w-lg text-lg md:text-xl italic leading-relaxed"
                        style={{ fontFamily: 'var(--font-cormorant, Georgia, serif)', color: '#F5F0E8', fontWeight: 300, opacity: 0.7 }}
                    >
                        &ldquo;{artist.quote ?? artist.tagline}&rdquo;
                    </p>
                </div>

                <div className="absolute bottom-0 inset-x-0 h-px" style={{ background: `linear-gradient(90deg, transparent 0%, ${artist.accent} 30%, ${artist.accent} 70%, transparent 100%)` }} />
            </div>

            {/* Tracks · Archive · About */}
            <ArtistTabs artist={artist} tracks={credits} />

            {/* Albums imported from Suno playlists */}
            {albumViews.length > 0 && (
                <section className="px-8 lg:px-16 pb-16" aria-labelledby="albums">
                    <h2 id="albums" className="text-3xl uppercase tracking-[0.15em] mb-6" style={{ fontFamily: 'var(--font-cormorant, Georgia, serif)', color: '#F5F0E8', fontWeight: 600 }}>
                        Albums
                    </h2>
                    {albumViews.map(({ album, songs }) => (
                        <div key={album.id} className="mb-10">
                            <div className="flex flex-wrap items-baseline justify-between gap-3 mb-4">
                                <h3 className="text-2xl" style={{ fontFamily: 'var(--font-cormorant, Georgia, serif)', color: artist.accent }}>{album.name}</h3>
                                <a href={`https://suno.com/playlist/${album.suno_playlist_id}`} target="_blank" rel="noopener noreferrer" className="font-mono text-[0.55rem] tracking-[0.35em] uppercase" style={{ color: '#7A6230' }}>
                                    {songs.length} songs · Suno ↗
                                </a>
                            </div>
                            <ul className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                                {songs.map(({ track, sunoId }) => (
                                    <li key={track.id}>
                                        {sunoId ? (
                                            <iframe src={sunoEmbedUrl(sunoId)} title={`${track.title} on Suno`} loading="lazy" className="w-full" style={{ height: 240, border: '1px solid #1a0f00', background: '#000' }} allow="autoplay; clipboard-write" />
                                        ) : (
                                            <p style={{ color: '#F5F0E8' }}>{track.title}</p>
                                        )}
                                    </li>
                                ))}
                            </ul>
                        </div>
                    ))}
                </section>
            )}

            {/* Suno players for this artist's Suno songs, plus channel links */}
            <section className="px-8 lg:px-16 pb-16" aria-labelledby="on-suno">
                <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
                    <h2 id="on-suno" className="text-3xl uppercase tracking-[0.15em]" style={{ fontFamily: 'var(--font-cormorant, Georgia, serif)', color: '#F5F0E8', fontWeight: 600 }}>
                        {sunoSongs.length ? 'Listen on Suno' : 'Follow the label'}
                    </h2>
                    <div className="flex gap-3">
                        <a href={sunoLink} target="_blank" rel="noopener noreferrer" className="font-mono text-[0.55rem] tracking-[0.35em] uppercase px-5 py-2.5" style={{ border: `1px solid ${artist.accent}`, color: artist.accent }}>Suno ↗</a>
                        <a href={youtubeLink} target="_blank" rel="noopener noreferrer" className="font-mono text-[0.55rem] tracking-[0.35em] uppercase px-5 py-2.5" style={{ border: '1px solid #3D2F10', color: '#C9A84C' }}>YouTube ↗</a>
                    </div>
                </div>
                {sunoSongs.length > 0 && (
                    <ul className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                        {sunoSongs.map(({ track, id }) => (
                            <li key={id}>
                                <iframe
                                    src={sunoEmbedUrl(id)}
                                    title={`${track.title} on Suno`}
                                    loading="lazy"
                                    className="w-full"
                                    style={{ height: 240, border: '1px solid #1a0f00', background: '#000' }}
                                    allow="autoplay; clipboard-write"
                                />
                            </li>
                        ))}
                    </ul>
                )}
            </section>

            {/* Back to venue */}
            <div className="text-center pb-20">
                <Link
                    href="/"
                    className="inline-block font-mono text-[0.5rem] tracking-[0.5em] uppercase px-8 py-3 transition-all duration-300 hover:scale-[1.02]"
                    style={{ border: '1px solid #3D2F10', color: '#7A6230', background: 'transparent' }}
                >
                    Hear it in the Venue
                </Link>
            </div>
        </div>
    );
}
