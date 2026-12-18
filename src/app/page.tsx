import VenueGate from './components/VenueGate';
import Stage3D from './components/stage/Stage3D';
import Titantron from './components/stage/Titantron';
import Jukebox from './components/Jukebox';
import RhythmEngine from './components/RhythmEngine';
import { getTracks, isNotebookConfigured, type Track } from '@/lib/notebook';

export const dynamic = 'force-dynamic';

export default async function Home() {
    let initialTracks: Track[] = [];
    if (isNotebookConfigured()) {
        try {
            initialTracks = await getTracks();
        } catch (err) {
            console.error('[home] tracks prefetch failed:', err instanceof Error ? err.message : err);
        }
    }

    return (
        <>
            <VenueGate />
            {/* Full-viewport venue — height minus GlobalNav; negative margin cancels main's pb-28 */}
            <div
                className="flex bg-black text-white overflow-hidden"
                style={{ height: 'calc(100vh - 3.5rem)', marginBottom: '-7rem' }}
            >
                {/* LEFT COLUMN: Titantron → 3D Stage → Compact Jukebox */}
                <div
                    className="flex flex-col min-h-0"
                    style={{ width: 'clamp(340px, 55%, 700px)', borderRight: '1px solid #1a0f00' }}
                >
                    {/* Titantron */}
                    <div className="shrink-0" style={{ height: 'clamp(160px, 26%, 260px)' }}>
                        <Titantron />
                    </div>

                    {/* 3D Stage */}
                    <div className="flex-1 min-h-0">
                        <Stage3D />
                    </div>

                    {/* Compact Jukebox strip */}
                    <div className="shrink-0" style={{ height: '88px' }}>
                        <Jukebox compact initialTracks={initialTracks} />
                    </div>
                </div>

                {/* RIGHT COLUMN: Rhythm Game — always full */}
                <div className="flex-1 min-h-0 min-w-0 flex flex-col">
                    {/* Game header bar */}
                    <div
                        className="shrink-0 flex items-center justify-between px-4"
                        style={{ height: '36px', background: 'rgba(0,0,0,0.8)', borderBottom: '1px solid #1a0f00' }}
                    >
                        <span className="font-mono text-[0.45rem] tracking-[0.5em] uppercase" style={{ color: '#7A6230' }}>
                            OVR · Rhythm Arena
                        </span>
                        <div className="flex items-center gap-4">
                            {['A', 'S', 'D', 'F', 'J'].map((k, i) => {
                                const colors = ['#06b6d4', '#d946ef', '#eab308', '#22c55e', '#f97316'];
                                return (
                                    <span key={k} className="font-mono text-[0.4rem] tracking-widest" style={{ color: colors[i] }}>
                                        {k}
                                    </span>
                                );
                            })}
                            <span className="font-mono text-[0.4rem] tracking-widest" style={{ color: '#3D2F10' }}>5-LANE</span>
                        </div>
                    </div>

                    {/* Engine */}
                    <div className="flex-1 min-h-0">
                        <RhythmEngine />
                    </div>
                </div>
            </div>
        </>
    );
}
