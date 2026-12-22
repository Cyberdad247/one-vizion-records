import VenueGate from '../components/VenueGate';
import BoothFrame from '../components/booth/BoothFrame';

import { redirect } from 'next/navigation';

export default async function Home({searchParams}:{searchParams:Promise<{play?:string}>}) {
    const {play}=await searchParams;
    if(typeof play==='string'&&play)redirect('/listen?play='+encodeURIComponent(play));
    return (
        <>
            <VenueGate />
            {/* Full-viewport venue — height minus GlobalNav; negative margin cancels main's pb-28 */}
            <div
                className="overflow-hidden bg-black text-white"
                style={{ height: 'calc(100dvh - 3.5rem)', marginBottom: '-7rem' }}
            >
                <BoothFrame />
            </div>
        </>
    );
}
