import type { Metadata } from 'next';
import { cookies } from 'next/headers';
import ParallaxHero from '@/app/components/ParallaxHero';
import { CONCERT } from '@/data/concert';
import { getConcertParts } from '@/lib/concert-parts';
import { SETLIST, SETLIST_NAME } from '@/data/setlist';
import { isMembersConfigured, MEMBER_COOKIE, membersMedia, verifyMemberSession } from '@/lib/members';
import MemberGate from './MemberGate';
import ConcertLineup from './ConcertLineup';
import SignOut from './SignOut';

export const metadata: Metadata = {
    title: 'Members · ONE VIZION RECORDS',
    description: 'Christmas 26: The Animated Concert. Members stream the set list and play it in the 1VIZION app.',
};

// Reads the member cookie on every request.
export const dynamic = 'force-dynamic';

const gold = '#D4AF37';

export default async function MembersPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
    const { next } = await searchParams;
    const safeNext = typeof next === 'string' && /^\/(?!\/)[\w\-./?=&]*$/.test(next) ? next : null;
    const member = await verifyMemberSession((await cookies()).get(MEMBER_COOKIE)?.value);
    const mediaReady = membersMedia() !== null;
    const parts = await getConcertParts();
    const inSet = SETLIST.flatMap(s => (s.concert ? [s.concert] : []));

    return (
        <div className="min-h-screen text-white">
            <ParallaxHero eyebrow={member ? 'Members · Welcome in' : 'Members only'} title={CONCERT.title}>
                <p className="mt-4 font-serif italic text-lg" style={{ color: '#F6DC8A' }}>{CONCERT.subtitle}</p>
                <p className="mt-2 text-sm" style={{ color: '#F5F0E8', opacity: 0.7 }}>{CONCERT.tagline}</p>
            </ParallaxHero>

            <div className="px-6 lg:px-16 py-12 max-w-6xl mx-auto">
                {member ? (
                    <section aria-labelledby="setlist-h" className="mb-16">
                        <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
                            <div>
                                <p className="font-mono text-[0.55rem] tracking-[0.4em] uppercase" style={{ color: gold }}>Your set list</p>
                                <h2 id="setlist-h" className="text-3xl font-serif mt-2 text-gold">{SETLIST_NAME}</h2>
                            </div>
                            <SignOut />
                        </div>
                        <a
                            href="/app"
                            className="block text-center font-mono text-xs tracking-[0.35em] uppercase px-6 py-5 mb-3 transition-transform hover:scale-[1.01]"
                            style={{ background: 'linear-gradient(135deg,#F6DC8A,#D4AF37 55%,#8A6A1C)', color: '#12030a' }}
                        >
                            Play the set list in the app
                        </a>
                        <p className="text-sm mb-8" style={{ color: '#F5F0E8', opacity: 0.7 }}>
                            On your phone, open the app, then add it to your home screen (iPhone: Share → Add to Home Screen; Android: Install).
                        </p>
                        {!mediaReady && (
                            <p className="mb-6 px-4 py-3 text-sm" style={{ border: `1px solid ${gold}`, color: '#F6DC8A' }}>
                                The set list videos are being uploaded. Check back soon.
                            </p>
                        )}
                        <ol className="grid gap-3">
                            {SETLIST.map((s, i) => (
                                <li key={s.slug} className="flex flex-wrap items-center gap-4 px-4 py-3" style={{ background: 'rgba(42,6,20,.55)', border: '1px solid #3D0711' }}>
                                    <span className="font-mono text-sm w-6" style={{ color: gold }}>{i + 1}</span>
                                    <span className="flex-1 min-w-[12rem]">
                                        <span className="block font-serif text-lg">{s.title}</span>
                                        <span className="block text-xs" style={{ color: '#F5F0E8', opacity: 0.65 }}>
                                            {s.artist}{s.concert ? ` · Concert no. ${s.concert}` : ' · Bonus'}
                                        </span>
                                    </span>
                                    {mediaReady && (
                                        <audio controls preload="none" src={`/api/members/media/${s.slug}.mp3`} className="h-9 max-w-full" aria-label={`Listen to ${s.title}`} />
                                    )}
                                </li>
                            ))}
                        </ol>
                    </section>
                ) : (
                    <section aria-labelledby="gate-h" className="mb-16 max-w-md mx-auto text-center">
                        <h2 id="gate-h" className="text-2xl font-serif text-gold">Enter your access code</h2>
                        <p className="mt-3 mb-6 text-sm" style={{ color: '#F5F0E8', opacity: 0.75 }}>
                            Members stream the {SETLIST_NAME} set list and play it in the 1VIZION app. Codes come from One Vizion Records.
                        </p>
                        {isMembersConfigured() ? (
                            <MemberGate next={safeNext} />
                        ) : (
                            <p className="text-sm px-4 py-3" style={{ border: `1px solid ${gold}`, color: '#F6DC8A' }}>Members access opens soon.</p>
                        )}
                    </section>
                )}

                <ConcertLineup inSet={member ? inSet : []} parts={parts} />

                <p className="mt-12 text-center font-mono text-[0.5rem] tracking-[0.3em] uppercase" style={{ color: '#7A6230' }}>
                    {CONCERT.credit}
                </p>
            </div>
        </div>
    );
}
