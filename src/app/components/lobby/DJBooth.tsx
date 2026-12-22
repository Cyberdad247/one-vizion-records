"use client";
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { useEngine, type Track } from '../../context/EngineContext';
import { sunoIdFromAudioUrl, sunoSongUrl } from '@/lib/suno';
import { Heart, Pause, Play, SkipBack, SkipForward, Share2, ListMusic } from 'lucide-react';

const time = (n: number) => Math.floor(n/60)+':'+String(Math.floor(n%60)).padStart(2,'0');
export function trackLink(id:string, seconds=0) {
    return '/listen?play='+encodeURIComponent(id)+(seconds>0?'&t='+Math.floor(seconds):'');
}
function useDeck() {
    const audio = useRef<HTMLAudioElement>(null);
    const engine = useEngine();
    const [queue,setQueue] = useState<Track[]>([]);
    const [track,setTrack] = useState<Track|null>(null);
    const [playing,setPlaying] = useState(false);
    const [elapsed,setElapsed] = useState(0);
    const [duration,setDuration] = useState(0);
    const [notice,message] = useState('');
    const [saved,setSaved] = useState<string[]>([]);
    const [repeat,loop] = useState(false);
    useEffect(()=>{
        let current = true;
        queueMicrotask(() => {
            if (!current) return;
            try {
                const ids=JSON.parse(localStorage.getItem('ovr-favorites')||'[]');
                if(Array.isArray(ids)) setSaved(ids.filter(id=>typeof id==='string'));
            } catch { /* session only */ }
        });
        return () => { current = false; };
    },[]);
    function save(id:string){
        const ids=saved.includes(id)?saved.filter(x=>x!==id):[...saved,id];
        setSaved(ids);
        try {localStorage.setItem('ovr-favorites',JSON.stringify(ids))}
        catch {message('Saved for this visit only.')}
    }
    function start(){
        message('');
        audio.current?.play().catch(e=>{if(e.name!=='AbortError') message('Playback unavailable. Try again or open the source.')});
    }
    function play(song:Track, list:Track[], seconds=0){
        const el=audio.current;
        if(!el) return;
        setQueue(list); setTrack(song); setElapsed(seconds); setDuration(0);
        engine.setCurrentTrack(song); engine.setBpm(song.bpm||120);
        el.src=song.audio_url;
        if('mediaSession' in navigator && typeof MediaMetadata!=='undefined'){
            navigator.mediaSession.metadata=new MediaMetadata({title:song.title,artist:song.artist,album:'One Vizion Records'});
        }
        if(seconds>0) el.currentTime=seconds;
        start();
    }
    function skip(delta:number, ended=false){
        const idx=queue.findIndex(x=>x.id===track?.id)+delta;
        if(!queue.length || (ended && idx>=queue.length)) return;
        play(queue[(idx+queue.length)%queue.length],queue);
    }
    async function share(song:Track,seconds=0){
        const url=new URL(trackLink(song.id,seconds),process.env.NEXT_PUBLIC_SITE_URL||location.origin).href;
        try{
            if(navigator.share) await navigator.share({title:song.title,text:song.title+' · '+song.artist,url});
            else {await navigator.clipboard.writeText(url);message('Song link copied.')}
        }catch(e){if((e as Error).name!=='AbortError') window.prompt('Copy song link',url)}
    }
    function status(value:boolean){setPlaying(value);engine.setIsPlaying(value)}
    const [volume, rememberVolume] = useState(1);
    function setVolume(value:number) {
        if (audio.current) audio.current.volume=value;
        rememberVolume(value);
    }
    return {volume,setVolume,audio,queue,setQueue,track,playing,elapsed,duration,notice,message,saved,repeat,loop,save,start,play,skip,share,status,setElapsed,setDuration};
}
const Deck=createContext<ReturnType<typeof useDeck>|null>(null);
export function usePlayer(){
    const deck=useContext(Deck);
    if(!deck) throw new Error('Missing audio provider');
    return deck;
}
export default function DJBooth({children}:{children:ReactNode}){
    const d=useDeck();
    const path=usePathname();
    const hidden=path==='/venue' || /^\/(admin|login|app|members|watch)(\/|$)/.test(path);
    const {audio,track}=d;
    useEffect(()=>{
        if(hidden) audio.current?.pause();
        function pause(){audio.current?.pause()}
        document.addEventListener('play',eager,true);
        window.addEventListener('ovr:pause',pause);
        function eager(e:Event){if(e.target instanceof HTMLMediaElement && e.target!==audio.current)pause()}
        return ()=>{document.removeEventListener('play',eager,true);window.removeEventListener('ovr:pause',pause)}
    },[path,hidden,audio]);
    useEffect(()=>{
        if(!track||hidden||!('mediaSession' in navigator))return;
        const session=navigator.mediaSession;
        session.setActionHandler('nexttrack',()=>d.skip(1));
        session.setActionHandler('previoustrack',()=>d.skip(-1));
        return ()=>{session.setActionHandler('nexttrack',null);session.setActionHandler('previoustrack',null)};
    },[track,hidden,d]);
    const sid=sunoIdFromAudioUrl(track?.audio_url);
    return <Deck.Provider value={d}>
        {children}
        <audio ref={audio} loop={d.repeat} onPlaying={()=>d.status(true)} onPause={()=>d.status(false)}
            onError={()=>{d.status(false);d.message('Track unavailable. Try another song.')}}
            onTimeUpdate={e=>d.setElapsed(e.currentTarget.currentTime)}
            onDurationChange={e=>d.setDuration(Number.isFinite(e.currentTarget.duration)?e.currentTarget.duration:0)}
            onEnded={()=>{d.status(false);d.skip(1,true)}} />
        {!hidden && track && <section aria-label="Now playing" className="dj-booth-rail fixed inset-x-0 bottom-0 z-50 text-white px-4 pb-[max(12px,env(safe-area-inset-bottom))]">
            <input type="range" aria-label="Seek" className="w-full accent-[#D4AF37]" max={d.duration||1} value={Math.min(d.elapsed,d.duration)} onChange={e=>{if(audio.current) audio.current.currentTime=Number(e.target.value)}}/>
            <div className="flex items-center gap-2 max-w-5xl mx-auto">
                <Link className="min-w-0 flex-1" href={trackLink(track.id)}><strong className="block truncate text-gold">{track.title}</strong><span className="block truncate text-xs">{track.artist} · {time(d.elapsed)} / {time(d.duration)}</span></Link>
                <button aria-label="Previous" onClick={()=>d.skip(-1)}><SkipBack/></button>
                <button aria-label={d.playing?'Pause':'Play'} onClick={()=>d.playing?audio.current?.pause():d.start()} className="p-2 rounded-full bg-[#efd081] text-black">{d.playing?<Pause/>:<Play/>}</button>
                <button aria-label="Next" onClick={()=>d.skip(1)}><SkipForward/></button>
                <button aria-label="Favorite" aria-pressed={d.saved.includes(track.id)} onClick={()=>d.save(track.id)}><Heart fill={d.saved.includes(track.id)?'#d4af37':'none'}/></button>
                <button aria-label="Share song" onClick={()=>d.share(track)}><Share2/></button>
                <Link aria-label="Queue" href="/listen?view=queue"><ListMusic/></Link>
            </div>
            {d.notice && <p role="status" className="text-sm text-center">{d.notice} {sid&&<a className="underline" href={sunoSongUrl(sid)}>Open on Suno</a>}</p>}
        </section>}
    </Deck.Provider>
}
