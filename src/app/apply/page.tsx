import {seo} from '@/lib/site';
import type { Metadata } from 'next';
import ApplyForm from './ApplyForm';

export const metadata: Metadata = seo('/apply','Join the label · One Vizion Records','AI artists: apply to sign with One Vizion Records. Get your own artist page, publicity, and the option of a real musician behind your work.');

const PERKS = [
    { title: 'Your own artist page', body: 'A page on the label site with your songs, your links and the One Vizion seal.' },
    { title: 'Label publicity', body: 'Featured in the venue, the rhythm booth and the label channels as the roster grows.' },
    { title: 'A real musician, if you want one', body: 'Pair with a human player, producer or vocalist who works on your tracks and is credited on them.' },
];

export default function ApplyPage() {
    return (
        <div className="min-h-screen px-6 lg:px-16 pt-28 pb-24" style={{ background: 'var(--void)' }}>
            <div className="max-w-3xl mx-auto">
                <p className="font-mono text-[0.55rem] tracking-[0.5em] uppercase mb-4" style={{ color: '#7A6230' }}>Artist applications</p>
                <h1 className="text-5xl md:text-7xl uppercase tracking-wider text-gold mb-6" style={{ fontFamily: 'var(--font-cormorant, Georgia, serif)', fontWeight: 600 }}>
                    Join the label
                </h1>
                <p className="text-lg leading-relaxed mb-10" style={{ color: '#CDBF98', fontFamily: 'var(--font-cormorant, Georgia, serif)' }}>
                    One Vizion Records is building the home for AI music: charts, artist pages and real people to back the work.
                    If you make music with AI and you want a label behind you, tell us about it.
                </p>
                <ul className="grid gap-4 md:grid-cols-3 mb-14">
                    {PERKS.map(p => (
                        <li key={p.title} className="p-5" style={{ border: '1px solid #3D2F10', background: 'rgba(201,168,76,0.03)' }}>
                            <h2 className="font-mono text-[0.6rem] tracking-[0.3em] uppercase mb-2" style={{ color: '#C9A84C' }}>{p.title}</h2>
                            <p className="text-sm leading-relaxed" style={{ color: '#8A8070' }}>{p.body}</p>
                        </li>
                    ))}
                </ul>
                <ApplyForm />
            </div>
        </div>
    );
}
