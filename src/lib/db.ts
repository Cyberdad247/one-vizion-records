// Server-only database access. Deployed schemas are created by migration.
import postgres from 'postgres';
import { AsyncLocalStorage } from 'node:async_hooks';
import { SCHEMA_SQL } from '@/lib/db-schema';

type Row = Record<string, unknown>;
type Run = (text:string, params:unknown[])=>Promise<Row[]>;
type Runner = {run:Run; transaction:<T>(fn:(run:Run)=>Promise<T>)=>Promise<T>};
const context=new AsyncLocalStorage<Run>();
const shared=globalThis as typeof globalThis & {ovrDb?:Promise<Runner>};

function testDb(){return !process.env.VERCEL && process.env.OVR_TEST_DB==='pglite'}
export function isDbConfigured(){
    return !!process.env.DATABASE_URL?.trim()||testDb();
}

async function makeRunner():Promise<Runner>{
    if(testDb()){
        const mod=await import(/* webpackIgnore: true */ /* turbopackIgnore: true */ '@electric-sql/pglite');
        const db=new mod.PGlite();
        await db.exec(SCHEMA_SQL);
        return {
            run:async(text,params)=>(await db.query<Row>(text,params)).rows,
            transaction:fn=>db.transaction(tx=>fn(async(text,params)=>(await tx.query<Row>(text,params)).rows))
        };
    }
    const scope=process.env.OVR_DB_SCHEMA;
    if(scope && scope!=='ovr_label' && scope!=='ovr_review')throw Error('Invalid database schema');
    if(process.env.VERCEL_ENV==='preview' && scope!=='ovr_review')throw Error('Preview requires an isolated schema');
    if(process.env.VERCEL_ENV==='production' && scope!=='ovr_label')throw Error('Production requires the label schema');
    const url=process.env.DATABASE_URL!.trim();
    const local=['localhost','127.0.0.1'].includes(new URL(url).hostname);
    const sql=postgres(url,{ssl:local?false:'require',max:2,idle_timeout:15,connect_timeout:6,prepare:false});
    if(!scope)await sql.unsafe(SCHEMA_SQL);
    async function transaction<T>(fn:(run:Run)=>Promise<T>):Promise<T>{
        return await sql.begin(async tx=>{
            // SET LOCAL is scoped to this one transaction on the shared pooler.
            if(scope)await tx.unsafe('set local search_path = pg_catalog, '+scope);
            return fn(async(text,params)=>[...await tx.unsafe(text,params as never[])] as Row[]);
        }) as T;
    }
    return {run:(text,params)=>transaction(run=>run(text,params)),transaction};
}

async function runner(){
    if(!isDbConfigured())throw Error('Database unavailable');
    if(!shared.ovrDb){
        const init=makeRunner();
        init.catch(()=>{if(shared.ovrDb===init)shared.ovrDb=undefined});
        shared.ovrDb=init;
    }
    return shared.ovrDb;
}

export async function query<T=Row>(text:string,params:unknown[]=[]):Promise<T[]>{
    const run=context.getStore()??(await runner()).run;
    return await run(text,params) as T[];
}

export async function catalogWrite<T>(fn:()=>Promise<T>):Promise<T>{
    return (await runner()).transaction(async run=>{
        // Serialize changes across instances, including the first write to a document.
        await run("select pg_advisory_xact_lock(hashtext(current_user::text), 121)",[]);
        return context.run(run,fn);
    });
}

export async function canAcceptApplications(){
    if(!isDbConfigured())return false;
    try{
        const [row]=await query<{ok:boolean}>("select has_table_privilege(current_user,'artist_applications','INSERT') as ok");
        return row?.ok===true;
    }catch{return false}
}
