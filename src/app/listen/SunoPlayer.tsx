'use client';
import {useState} from 'react';
import {parseSunoUrl,sunoEmbedUrl,sunoSongUrl} from '@/lib/suno';
import {usePlayer} from '../components/lobby/DJBooth';

export default function SunoPlayer(){
    const deck=usePlayer();
    const [input,change]=useState('');
    const [songs,update]=useState<string[]>([]);
    const [active,select]=useState('');
    const [note,tell]=useState('');
    const style="rounded-full border border-[#c9a84c66] px-4 py-2 text-sm hover:bg-white/10";
    function open(id:string){
        deck.audio.current?.pause();
        select(id);tell('');
    }
    function add(){
        const parsed=parseSunoUrl(input);
        if(!parsed||parsed.kind!=='song'){
            tell('Use a full suno.com/song/… link. For short links, open the song and copy the full address.');
            return;
        }
        const id=parsed.id.toLowerCase();
        if(!songs.includes(id))update([...songs,id]);
        change('');open(id);
    }
    async function share(){
        const url=sunoSongUrl(active);
        try{
            if(navigator.share)await navigator.share({url});
            else {await navigator.clipboard.writeText(url);tell('Suno song link copied.')}
        }catch(e){if((e as Error).name!=='AbortError')window.prompt('Copy Suno link',url)}
    }
    return <section aria-label="Suno player" className="p-5 my-6 bg-white/5 rounded-2xl border border-white/10">
        <h2 className="text-2xl font-serif text-gold">Play a Suno link</h2>
        <p className="text-sm text-stone-300 my-2">Build a temporary list from song links. Opening a song loads Suno’s player. Nothing gets added to the label catalog.</p>
        <form className="flex flex-wrap gap-2 mt-4" onSubmit={e=>{e.preventDefault();add()}}>
            <input className="rounded-lg px-4 py-3 bg-black/40 min-w-36 flex-1 border border-white/15" type="url" autoComplete="off" aria-label="Suno song URL" placeholder="https://suno.com/song/…" value={input} required onChange={e=>change(e.target.value)}/>
            <button className={style}>Load song</button>
        </form>
        <p role="status" className="text-sm text-gold mt-2">{note}</p>
        {songs.length>0&&<div className="flex flex-wrap gap-2 py-3">
            {songs.map((id,i)=><button key={id} className={style} aria-pressed={id===active} onClick={()=>open(id)}>{id===active?'▶ ':''}Song {i+1}</button>)}
            <button className={style} onClick={()=>{select('');update([]);tell('')}}>Clear list</button>
        </div>}
        {active&&!deck.playing&&<>
            <iframe key={active} title="Suno song player" src={sunoEmbedUrl(active)} className="w-full h-64 rounded-xl mb-4" allow="encrypted-media" referrerPolicy="no-referrer"/>
            <div className="flex flex-wrap gap-2"><a className={style} href={sunoSongUrl(active)} target="_blank" rel="noreferrer">Open on Suno ↗</a>
            <button className={style} onClick={share}>Share Suno link</button>
            <button className={style} onClick={()=>select('')}>Close player</button></div>
        </>}
    </section>
}
