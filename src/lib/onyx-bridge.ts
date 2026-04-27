import { Midi } from '@tonejs/midi';

export interface OnyxAlbum {
    slug: string;
    album: string;
    artist: string;
    year: string;
    genre: string;
    subgenre?: string;
    coverUrl: string | null;
    autogenTheme?: string;
}

export async function fetchOnyxAlbums(): Promise<OnyxAlbum[]> {
    const res = await fetch('/api/onyx/albums');
    if (!res.ok) return [];
    const data = await res.json();
    return data.albums ?? [];
}

export interface NoteEvent {
    id: string;
    lane: number;
    time: number;
    duration: number;
}

export interface SongData {
    title: string;
    bpm: number;
    notes: NoteEvent[];
}

/**
 * Onyx-Inspired MIDI to JSON Converter
 * Translates standard MIDI tracks into our lane-based Rhythm Engine.
 * 
 * Logic mapping:
 * C, D, E, F (60, 62, 64, 65) -> Lanes 1-4
 */
export async function parseMidiToSong(arrayBuffer: ArrayBuffer): Promise<SongData> {
    const midi = new Midi(arrayBuffer);
    const notes: NoteEvent[] = [];

    // Find the primary track (usually track 1 or first one with notes)
    const track = midi.tracks.find(t => t.notes.length > 0) || midi.tracks[0];

    if (track) {
        track.notes.forEach((note, index) => {
            // Map MIDI pitches (60-64 range) to our 4 lanes
            // This is a simplified version of Onyx's "Expert Guitar" mapping
            const lane = note.midi % 4;

            notes.push({
                id: `note-${index}`,
                lane: lane,
                time: note.time,
                duration: note.duration,
            });
        });
    }

    return {
        title: midi.name || "Untitled Track",
        bpm: midi.header.tempos[0]?.bpm || 120,
        notes: notes.sort((a, b) => a.time - b.time),
    };
}
