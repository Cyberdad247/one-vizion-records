// Christmas 26 — Animated Concert lineup, from Cyberdad247/christmas-26-animated-concert (generator/manifest.json).
// Cover art and the silent seven-second previews in public/concert/ are the parts that repo's RIGHTS.md allows in public.
// Full-length media never goes in this repository: members stream it from private storage (see src/lib/members.ts).

export interface ConcertAct { n: number; title: string }
export interface ConcertTrack { n: number; act: number; title: string; cast: string[]; duration: string; remix: boolean }

export const CONCERT = {
    title: 'Christmas 26',
    subtitle: 'The Animated Concert',
    tagline: "Dreams don't come true… visions do.",
    credit: 'Made by Invisioned Marketing Inc.',
    publicSite: 'https://christmas-26-animated-concert.vercel.app/',
} as const;

export const CONCERT_ACTS: ConcertAct[] = [
    {
        "n": 1,
        "title": "Arrival"
    },
    {
        "n": 2,
        "title": "Hearts"
    },
    {
        "n": 3,
        "title": "The Long Night"
    },
    {
        "n": 4,
        "title": "Dawn"
    },
    {
        "n": 5,
        "title": "Encore"
    }
];

export const CONCERT_TRACKS: ConcertTrack[] = [
    {
        "n": 1,
        "act": 1,
        "title": "Jingle Bell Rock",
        "cast": [
            "Resonance",
            "Breakout Boyz"
        ],
        "duration": "4:11",
        "remix": false
    },
    {
        "n": 2,
        "act": 1,
        "title": "Silver",
        "cast": [
            "Sir Julián Sol"
        ],
        "duration": "5:22",
        "remix": false
    },
    {
        "n": 3,
        "act": 1,
        "title": "Coming to Town",
        "cast": [
            "Resonance"
        ],
        "duration": "4:22",
        "remix": false
    },
    {
        "n": 4,
        "act": 1,
        "title": "Mr. Grinch",
        "cast": [
            "Mr. G"
        ],
        "duration": "3:11",
        "remix": false
    },
    {
        "n": 5,
        "act": 1,
        "title": "Santa Claus",
        "cast": [
            "Resonance",
            "TRI"
        ],
        "duration": "4:23",
        "remix": false
    },
    {
        "n": 6,
        "act": 1,
        "title": "Jingle Bells",
        "cast": [
            "Breakout Boyz",
            "Resonance"
        ],
        "duration": "4:16",
        "remix": false
    },
    {
        "n": 7,
        "act": 2,
        "title": "Gilded Winter",
        "cast": [
            "Sir Julián Sol"
        ],
        "duration": "3:47",
        "remix": false
    },
    {
        "n": 8,
        "act": 2,
        "title": "Rudolph Red Nose",
        "cast": [
            "Resonance"
        ],
        "duration": "3:41",
        "remix": false
    },
    {
        "n": 9,
        "act": 2,
        "title": "Only You Under My Tree",
        "cast": [
            "TRI"
        ],
        "duration": "3:52",
        "remix": false
    },
    {
        "n": 10,
        "act": 2,
        "title": "Gettin' Nuttin' For Christmas (Remix)",
        "cast": [
            "Mr. G"
        ],
        "duration": "3:37",
        "remix": true
    },
    {
        "n": 11,
        "act": 2,
        "title": "Only You Under My Tree (Remix)",
        "cast": [
            "TRI"
        ],
        "duration": "4:37",
        "remix": true
    },
    {
        "n": 12,
        "act": 2,
        "title": "Last December",
        "cast": [
            "Breakout Boyz",
            "TRI"
        ],
        "duration": "4:29",
        "remix": false
    },
    {
        "n": 13,
        "act": 3,
        "title": "Last Christmas",
        "cast": [
            "TRI",
            "Mr. G"
        ],
        "duration": "3:30",
        "remix": false
    },
    {
        "n": 14,
        "act": 3,
        "title": "North Pole Bounce (Remix)",
        "cast": [
            "Mr. G",
            "Breakout Boyz"
        ],
        "duration": "3:29",
        "remix": true
    },
    {
        "n": 15,
        "act": 3,
        "title": "Alone December",
        "cast": [
            "Sir Julián Sol"
        ],
        "duration": "5:01",
        "remix": false
    },
    {
        "n": 16,
        "act": 3,
        "title": "Dancing Around the Tree",
        "cast": [
            "Sir Julián Sol",
            "Breakout Boyz"
        ],
        "duration": "3:47",
        "remix": false
    },
    {
        "n": 17,
        "act": 3,
        "title": "Most Wonderful Time",
        "cast": [
            "Sir Julián Sol",
            "Resonance"
        ],
        "duration": "4:02",
        "remix": false
    },
    {
        "n": 18,
        "act": 4,
        "title": "Joy to the World",
        "cast": [
            "Mr. G",
            "TRI",
            "Sir Julián Sol"
        ],
        "duration": "5:06",
        "remix": false
    },
    {
        "n": 19,
        "act": 4,
        "title": "What's This",
        "cast": [
            "Sir Julián Sol"
        ],
        "duration": "3:41",
        "remix": false
    },
    {
        "n": 20,
        "act": 4,
        "title": "Best for Him",
        "cast": [
            "Vizion Wealth"
        ],
        "duration": "4:36",
        "remix": false
    },
    {
        "n": 21,
        "act": 4,
        "title": "Best 4 Him Pt. 2 (Remix)",
        "cast": [
            "Vizion Wealth",
            "Resonance"
        ],
        "duration": "4:07",
        "remix": true
    },
    {
        "n": 22,
        "act": 4,
        "title": "Let It Fall",
        "cast": [
            "Sir Julián Sol"
        ],
        "duration": "4:09",
        "remix": false
    },
    {
        "n": 23,
        "act": 4,
        "title": "Please Get Here",
        "cast": [
            "Resonance",
            "Vizion Wealth"
        ],
        "duration": "3:53",
        "remix": false
    },
    {
        "n": 24,
        "act": 5,
        "title": "This Christmas",
        "cast": [
            "London Frost"
        ],
        "duration": "4:34",
        "remix": true
    }
];

const pad = (n: number) => String(n).padStart(2, '0');
export const concertArt = (n: number) => `/concert/art/${pad(n)}.jpg`;
export const concertPreview = (n: number) => `/concert/previews/${pad(n)}.webm`;
