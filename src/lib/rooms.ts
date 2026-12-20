// The label as a building. One list feeds the tour (/inside), the footer and the guide, so names and wording stay the same everywhere.
// Wording is on purpose short and plain: a 12-year-old should know what each room is for in one read.

export interface Room {
    id: string;
    name: string;
    /** Floor 1 is the ground floor. */
    floor: 1 | 2 | 3;
    /** Column 1-3 on that floor. */
    col: 1 | 2 | 3;
    href: string;
    /** What it is, in one short sentence. */
    what: string;
    /** What you can do there, as short action lines. */
    doHere: string[];
    /** Button text. Starts with a verb. */
    go: string;
    accent: string;
}

export const ROOMS: Room[] = [
    { id: 'listen', name: 'Listening Lounge', floor: 1, col: 1, href: '/catalog', accent: '#38bdf8',
        what: 'Every song in one place. Press play.',
        doHere: ['Play songs from the label', 'Look at the cover art', 'Vote for songs you love'], go: 'Go listen' },
    { id: 'cinema', name: 'Cinema Room', floor: 1, col: 2, href: '/watch', accent: '#f472b6',
        what: 'Music videos on a big screen.',
        doHere: ['Watch the Christmas 26 concert clips', 'Pick a video and press play'], go: 'Go watch' },
    { id: 'app', name: 'Get the App', floor: 1, col: 3, href: '/app', accent: '#34d399',
        what: 'Put the rhythm game on your phone.',
        doHere: ['Install it in two taps', 'Play on the bus, at home, anywhere'], go: 'Get the app' },

    { id: 'stage', name: 'Main Stage', floor: 2, col: 1, href: '/', accent: '#C9A84C',
        what: 'The big DJ booth. Tap the notes in time with the music.',
        doHere: ['Pick a song and play', 'Fill the crowd meter', 'Hit Surge for a lightning storm'], go: 'Hit the stage' },
    { id: 'billboard', name: 'Billboard', floor: 2, col: 2, href: '/charts', accent: '#fb923c',
        what: 'The weekly chart. You decide who climbs.',
        doHere: ['Vote for your favorite songs', 'See who moved up this week'], go: 'See the chart' },
    { id: 'artists', name: 'Artist Wall', floor: 2, col: 3, href: '/artists', accent: '#c084fc',
        what: 'Meet the artists. Every artist has a page.',
        doHere: ['Read their story', 'Hear their songs', 'Follow their links'], go: 'Meet the artists' },

    { id: 'ar', name: 'Talent Office', floor: 3, col: 1, href: '/apply', accent: '#facc15',
        what: 'Make music with AI? Ask to join the label.',
        doHere: ['Fill in a short form', 'Get your own artist page', 'Ask for a real musician to help'], go: 'Join the label' },
    { id: 'jobs', name: 'Job Board', floor: 3, col: 2, href: '/jobs', accent: '#22d3ee',
        what: 'Real musicians for hire, and artists who need them.',
        doHere: ['List yourself as a musician', 'Find a player for your song'], go: 'Open the board' },
    { id: 'vip', name: 'VIP Room', floor: 3, col: 3, href: '/members', accent: '#F6DC8A',
        what: 'Got an access code? The whole concert is in here.',
        doHere: ['Type your code', 'Hear every song in full', 'Play the full set list'], go: 'Enter the VIP Room' },
];

export interface Path {
    id: string;
    label: string;
    room: string;
}

/** The big "I want to…" buttons at the top of the tour. */
export const PATHS: Path[] = [
    { id: 'hear', label: 'Hear songs', room: 'listen' },
    { id: 'play', label: 'Play the game', room: 'stage' },
    { id: 'vote', label: 'Vote for a song', room: 'billboard' },
    { id: 'join', label: 'Join the label', room: 'ar' },
    { id: 'band', label: 'Find or be a musician', room: 'jobs' },
];

export function roomById(id: string): Room | undefined {
    return ROOMS.find(r => r.id === id);
}
