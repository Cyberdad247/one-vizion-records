import VenueGate from './components/VenueGate';
import RhythmBooth from './components/booth/RhythmBooth';

export default function Home() {
    return (
        <>
            <VenueGate />
            {/* Full-viewport venue — height minus GlobalNav; negative margin cancels main's pb-28 */}
            <div
                className="overflow-hidden bg-black text-white"
                style={{ height: 'calc(100dvh - 3.5rem)', marginBottom: '-7rem' }}
            >
                <RhythmBooth />
            </div>
        </>
    );
}
