import {seo} from '@/lib/site';
import type { Metadata } from 'next';
import { TERMS_VERSION } from '@/lib/applications';

export const metadata: Metadata = seo('/terms','Terms in plain words · One Vizion Records','What artists, musicians and fans agree to when they use the label site.');

const SECTIONS: { h: string; p: string[] }[] = [
    { h: 'Your music is yours', p: [
        'When you apply or share songs, you keep the rights to your music. Sharing a link does not hand us ownership.',
        'You tell us you own the songs, or that you hold the commercial rights under the terms of the AI tool you made them with. If that is not true, we can take your page down.',
    ] },
    { h: 'We say when music is made with AI', p: [
        'Artists on the label are listed as AI artists, and we show the tools they use. Real musicians who help are credited by name on the songs they work on.',
    ] },
    { h: 'Working with a real musician', p: [
        'The Job Board helps people meet. It is not a contract. Before you work together, agree in writing who is paid, how much, and who owns the finished song. A short message that you both reply to is a good start.',
        'The label team passes messages between people. We do not promise pay, a deal or a reply.',
    ] },
    { h: 'Voting', p: [
        'Fans get 10 votes a week on the Billboard chart. The chart starts fresh every Monday. Votes are for fun and fairness, so please do not try to cheat. We can remove votes that look fake.',
    ] },
    { h: 'Your information', p: [
        'Your email is private. It is only seen by the label team. We never show it on the site and we do not sell it.',
        'We keep a scrambled code made from your connection, not your address, to stop spam.',
    ] },
    { h: 'Taking something down', p: [
        'Tell us and we will remove your page or listing. We can also remove a page or listing that breaks these terms.',
    ] },
];

export default function TermsPage() {
    return (
        <div className="min-h-screen px-4 sm:px-6 lg:px-16 pt-24 pb-24" style={{ background: 'var(--void)' }}>
            <div className="max-w-2xl mx-auto">
                <p className="font-mono text-[0.6rem] tracking-[0.4em] uppercase mb-3" style={{ color: '#9C7A2C' }}>Version {TERMS_VERSION}</p>
                <h1 className="text-4xl sm:text-5xl uppercase tracking-wider text-gold mb-4" style={{ fontFamily: 'var(--font-cormorant, Georgia, serif)', fontWeight: 600 }}>Terms in plain words</h1>
                <p role="note" className="mb-8 p-4 rounded-lg text-base" style={{ border: '1px solid #9C7A2C', background: 'rgba(201,168,76,0.06)', color: '#F6DC8A' }}>
                    This is a plain-language draft. It is not legal advice. Have a lawyer who knows music and AI review it before many artists sign up.
                </p>
                {SECTIONS.map(s => (
                    <section key={s.h} className="mb-7">
                        <h2 className="text-2xl mb-2 text-white" style={{ fontFamily: 'var(--font-cormorant, Georgia, serif)', fontWeight: 600 }}>{s.h}</h2>
                        {s.p.map(t => <p key={t} className="text-lg leading-relaxed mb-2" style={{ color: '#CDBF98' }}>{t}</p>)}
                    </section>
                ))}
            </div>
        </div>
    );
}
