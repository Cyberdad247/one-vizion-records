// The 1VIZION RCRDS eye: gold almond eye with a studio microphone as the iris, framed by deco rays.
// Vector version of the logo for large, sharp parallax scenes (the PNG mark is used at small sizes).
export default function VizionEmblem({ className, title = 'One Vizion Records' }: { className?: string; title?: string }) {
    return (
        <svg viewBox="0 0 200 124" className={className} role="img" aria-label={title}>
            <defs>
                <linearGradient id="vz-gold" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0" stopColor="#FFF3C4" />
                    <stop offset="0.35" stopColor="#F6DC8A" />
                    <stop offset="0.6" stopColor="#D4AF37" />
                    <stop offset="0.8" stopColor="#8A6A1C" />
                    <stop offset="1" stopColor="#E9C766" />
                </linearGradient>
                <radialGradient id="vz-iris-fill" cx="0.5" cy="0.45" r="0.6">
                    <stop offset="0" stopColor="#6E101F" />
                    <stop offset="1" stopColor="#1E0309" />
                </radialGradient>
            </defs>
            {/* rays above the lid */}
            <g stroke="url(#vz-gold)" strokeWidth="2.2" strokeLinecap="round">
                {[-60, -40, -20, 0, 20, 40, 60].map(a => (
                    <line key={a} x1="100" y1="30" x2="100" y2="6" transform={`rotate(${a} 100 62)`} />
                ))}
            </g>
            {/* almond eye */}
            <path d="M14 62 C 52 18, 148 18, 186 62 C 148 106, 52 106, 14 62 Z" fill="#1A0308" stroke="url(#vz-gold)" strokeWidth="5" strokeLinejoin="round" />
            <path d="M30 62 C 62 32, 138 32, 170 62" fill="none" stroke="url(#vz-gold)" strokeWidth="1.6" opacity="0.7" />
            <path d="M30 62 C 62 92, 138 92, 170 62" fill="none" stroke="url(#vz-gold)" strokeWidth="1.6" opacity="0.7" />
            {/* iris with a studio microphone */}
            <g className="vz-iris">
                <circle cx="100" cy="62" r="27" fill="url(#vz-iris-fill)" stroke="url(#vz-gold)" strokeWidth="4" />
                <rect x="91" y="42" width="18" height="26" rx="9" fill="url(#vz-gold)" />
                <g stroke="#3D0711" strokeWidth="1.2" opacity="0.8">
                    <line x1="93" y1="49" x2="107" y2="49" /><line x1="93" y1="54" x2="107" y2="54" /><line x1="93" y1="59" x2="107" y2="59" />
                </g>
                <path d="M86 62 q 0 14 14 14 q 14 0 14 -14" fill="none" stroke="url(#vz-gold)" strokeWidth="2.6" strokeLinecap="round" />
                <line x1="100" y1="76" x2="100" y2="83" stroke="url(#vz-gold)" strokeWidth="2.6" />
                <line x1="92" y1="84" x2="108" y2="84" stroke="url(#vz-gold)" strokeWidth="2.6" strokeLinecap="round" />
            </g>
        </svg>
    );
}
