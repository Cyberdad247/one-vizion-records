// Postgres access for the label platform (artist applications, signed roster, later charts and the job board).
// Works with any Postgres: Supabase (use the pooler "Transaction" connection string), Neon, or a local server.
// Server only. Every query uses numbered parameters ($1, $2 ...) with an explicit cast, never string building.
import postgres from 'postgres';
import { SCHEMA_SQL } from '@/lib/db-schema';

type Row = Record<string, unknown>;

interface Runner {
    run(text: string, params: unknown[]): Promise<Row[]>;
    exec(text: string): Promise<void>;
}

// Kept on globalThis so every route bundle (and hot reloads in dev) shares one connection pool, not one each.
interface Shared { ovrDb?: Promise<Runner> }
const shared = globalThis as typeof globalThis & Shared;

export function isDbConfigured(): boolean {
    return !!process.env.DATABASE_URL?.trim() || process.env.OVR_TEST_DB === 'pglite';
}

async function makeRunner(): Promise<Runner> {
    if (process.env.OVR_TEST_DB === 'pglite') {
        // Tests only: an in-memory Postgres. The ignore comments keep it out of the production bundle.
        const mod = await import(/* webpackIgnore: true */ /* turbopackIgnore: true */ '@electric-sql/pglite');
        const db = new mod.PGlite();
        return { run: async (text, params) => (await db.query<Row>(text, params)).rows, exec: async text => { await db.exec(text); } };
    }
    const url = process.env.DATABASE_URL!.trim();
    const local = /@(localhost|127\.0\.0\.1)[:/]/.test(url);
    const sql = postgres(url, {
        ssl: local ? false : 'require',
        max: 3,
        idle_timeout: 20,
        connect_timeout: 15,
        prepare: false, // required by Supabase's transaction pooler
    });
    return {
        run: async (text, params) => [...(await sql.unsafe(text, params as never[]))] as Row[],
        exec: async text => { await sql.unsafe(text); },
    };
}

function getRunner(): Promise<Runner> {
    if (!isDbConfigured()) return Promise.reject(new Error('DATABASE_URL is not set'));
    if (!shared.ovrDb) {
        // The promise is cached, so concurrent first calls share one runner. A failed setup is retried on the next call.
        const p = makeRunner().then(async r => { await r.exec(SCHEMA_SQL); return r; });
        p.catch(() => { if (shared.ovrDb === p) shared.ovrDb = undefined; });
        shared.ovrDb = p;
    }
    return shared.ovrDb;
}

/** Run one parameterized statement. Creates the tables on first use. */
export async function query<T = Row>(text: string, params: unknown[] = []): Promise<T[]> {
    const r = await getRunner();
    return (await r.run(text, params)) as T[];
}
