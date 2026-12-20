// The members set list for the phone app. Order follows the Christmas 26 concert running order.
// Beat maps are pre-computed so phones start instantly. Audio and video files are NOT in this
// repository: they stream from private storage (MEMBERS_MEDIA_URL) through /api/members/media.

import jingleBellRock from './setlist/01-jingle-bell-rock.json';
import mrGrinch from './setlist/02-mr-grinch.json';
import rudolph from './setlist/03-rudolph.json';
import whatsThis from './setlist/04-whats-this.json';
import everyStar from './setlist/05-every-star-getting-closer.json';

export interface SetlistEntry {
    slug: string;
    title: string;
    artist: string;
    /** Number in the Christmas 26 concert, or null for a bonus track. */
    concert: number | null;
    beats: unknown;
}

export const SETLIST_NAME = 'Christmas 26';

export const SETLIST: SetlistEntry[] = [
    { slug: '01-jingle-bell-rock', title: 'Jingle Bell Rock', artist: 'Resonance & Breakout Boyz', concert: 1, beats: jingleBellRock },
    { slug: '02-mr-grinch', title: 'Mr. Grinch', artist: 'Mr. G', concert: 4, beats: mrGrinch },
    { slug: '03-rudolph', title: 'Rudolph Red Nose', artist: 'Resonance', concert: 8, beats: rudolph },
    { slug: '04-whats-this', title: "What's This", artist: 'Sir Julián Sol', concert: 19, beats: whatsThis },
    { slug: '05-every-star-getting-closer', title: 'Every Star Getting Closer', artist: 'One Vizion Records', concert: null, beats: everyStar },
];

/** File names members may stream, e.g. "01-jingle-bell-rock.mp4". Nothing else passes the media route. */
export const SETLIST_FILES: ReadonlySet<string> = new Set(SETLIST.flatMap(s => [`${s.slug}.mp3`, `${s.slug}.mp4`]));
