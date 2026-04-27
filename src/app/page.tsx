import VenueGate from './components/VenueGate';
import Stage3D from './components/stage/Stage3D';
import Titantron from './components/stage/Titantron';
import NowPlayingStrip from './components/dashboard/NowPlayingStrip';
import ModePanel from './components/dashboard/ModePanel';

export default function Home() {
    return (
        <>
            <VenueGate />
            <div
                className="flex flex-col bg-black text-white overflow-hidden"
                style={{ height: 'calc(100vh - 7rem)' }}
            >
                {/* Main venue grid */}
                <div className="flex-1 grid grid-cols-1 lg:grid-cols-[1fr_400px] xl:grid-cols-[1fr_460px] min-h-0">

                    {/* LEFT: Titantron → Stage → NowPlaying */}
                    <div className="flex flex-col min-h-0">

                        {/* Titantron */}
                        <div
                            className="shrink-0"
                            style={{ height: 'clamp(180px, 28%, 300px)', borderBottom: '1px solid rgba(255,255,255,0.05)' }}
                        >
                            <Titantron />
                        </div>

                        {/* 3D Stage */}
                        <div className="flex-1 min-h-0">
                            <Stage3D />
                        </div>

                        {/* Now Playing Strip */}
                        <div
                            className="shrink-0"
                            style={{ height: '72px', borderTop: '1px solid rgba(255,255,255,0.05)' }}
                        >
                            <NowPlayingStrip />
                        </div>
                    </div>

                    {/* RIGHT: Rhythm Engine or Artist Panel */}
                    <div className="min-h-0 h-full">
                        <ModePanel />
                    </div>
                </div>
            </div>
        </>
    );
}
