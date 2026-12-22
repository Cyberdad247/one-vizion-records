'use client';
import SunoPlayer from './SunoPlayer';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { LABEL_LINKS } from '@/lib/label-links';
import { sunoIdFromAudioUrl,sunoSongUrl } from '@/lib/suno';
import type { Track,Collection } from '@/lib/notebook';
import { usePlayer,trackLink } from '../components/lobby/DJBooth';
import { getReleases } from '@/lib/releases';
import { CONCERT_TRACKS } from '@/data/concert';

export default function Listening(){
    const d=usePlayer(), params=useSearchParams();
    const [data,setData]=useState<{tracks:Track[],albums:Collection[]}|null>(null);
    const [error,failed]=useState(false);
    const [query,search]=useState('');
    useEffect(()=>{
        const controller=new AbortController();
        fetch('/api/listen',{signal:controller.signal}).then(r=>{if(!r.ok)throw Error();return r.json()}).then(setData).catch(()=>{if(!controller.signal.aborted)failed(true)});
        return ()=>controller.abort();
    },[]);
    const tracks=data?.tracks||[],albums=data?.albums||[];
    const view=params.get('view'), id=params.get('play'),slug=params.get('album');
    const album=albums.find(a=>a.id===slug);
    const archive=getReleases().find(a=>a.slug===slug);
    const selected=tracks.find(t=>t.id===id);
    const at=Math.max(0,Math.min(86400,Math.floor(Number(params.get('t'))||0)));
    const list=album?album.track_ids.flatMap(key=>tracks.filter(t=>t.id===key)):
        archive?albums.filter(a=>a.name.toLowerCase()===archive.album.toLowerCase()&&a.artist===archive.artist).flatMap(a=>tracks.filter(t=>a.track_ids.includes(t.id))):
        view==='queue'?d.queue:view==='saved'?tracks.filter(t=>d.saved.includes(t.id)):tracks;
    const results=list.filter(t=>(t.title+' '+t.artist).toLowerCase().includes(query.trim().toLowerCase()));
    const title=album?.name||archive?.album||selected?.title||(view==='saved'?'Favorites':view==='queue'?'Up next':'Listening room');
    const btn='inline-flex items-center justify-center rounded-full px-4 py-2 text-sm border border-[#c9a84c66] hover:bg-[#c9a84c25]';
    const primary='rounded-full bg-[#edcf85] text-black px-5 py-3 font-semibold';
    return <div className="min-h-screen bg-[radial-gradient(ellipse_at_top_left,#451026,#0b0207_65%)] text-[#fff6e5]">
        <div className="max-w-5xl mx-auto px-5 pt-12 pb-48">
        <p className="tracking-[.32em] text-xs text-[#edcf85] uppercase">One Vizion Records</p>
        <h1 className="text-5xl sm:text-7xl font-serif mt-4 mb-6 break-words">{title}</h1>
        {selected&&<div className="mb-6 flex flex-wrap gap-3 items-center">
            <span>{selected.artist}</span>
            <button className={primary} onClick={()=>d.play(selected,[selected,...tracks.filter(t=>t.id!==selected.id)],at)}>Play {at?'from '+at+'s':'song'}</button>
            <button className={btn} onClick={()=>d.share(selected,at)}>Share</button>
        </div>}
        {data&&id&&!selected&&<p role="status">This song is unavailable. Explore the label below.</p>}
        <nav className="flex flex-wrap gap-2 mb-6" aria-label="Music">
            <Link className={btn} href="/listen">All songs</Link>
            <Link className={btn} href="/listen?view=saved">Favorites</Link>
            <Link className={btn} href="/listen?view=queue">Queue</Link>
            <Link className={btn} href="/catalog">Album archive</Link>
            <a className={btn} href={LABEL_LINKS.suno} target="_blank" rel="noopener noreferrer">@1vizionrecords on Suno ↗</a>
        </nav>
        {album&&<a className="underline" href={'https://suno.com/playlist/'+encodeURIComponent(album.suno_playlist_id)}>Original Suno playlist ↗</a>}
        {!slug&&albums.length>0&&<div className="flex gap-3 overflow-x-auto py-4">{albums.map(a=><Link key={a.id} className="bg-white/5 rounded-xl p-5 min-w-48" href={'/listen?album='+encodeURIComponent(a.id)}>{a.name}<small className="block text-gold">{a.artist}</small></Link>)}</div>}
        {d.track&&<div className="flex gap-3 items-center flex-wrap py-4">
            <button className={btn} onClick={()=>d.track&&d.share(d.track,d.elapsed)}>Share current moment</button>
            <button className={btn} aria-pressed={d.repeat} onClick={()=>d.loop(!d.repeat)}>Repeat {d.repeat?'on':'off'}</button>
            <label>Volume <input aria-label="Volume" type="range" min="0" max="1" step=".01" value={d.volume} onChange={e=>d.setVolume(Number(e.target.value))}/></label>
        </div>}
        {!slug&&!view&&!id&&<SunoPlayer/>}
        {error?<p role="alert">The catalog is offline. <a className={primary} href={LABEL_LINKS.suno}>Listen on Suno ↗</a> <Link className={btn} href="/christmas-26">Concert previews</Link> <a href="/listen" className="underline">Retry</a></p>:!data?<p>Loading releases…</p>:list.length===0?<div className="border-y border-white/15 py-7">
            <p className="text-lg">{view==='saved'?'Tap a heart to save songs on this device.':view==='queue'?'Play a song to start your queue.':archive?'Full tracks are not in the public catalog.':'Explore our music on Suno while the catalog is being prepared.'}</p>
            {slug==='christmas-26'?<><Link className={btn} href="/members">Member listening</Link> <Link className={btn} href="/charts">Vote on the chart</Link>
            <ol className="mt-4">{CONCERT_TRACKS.map(t=><li key={t.n} className="py-2 border-b border-white/10">{t.n}. {t.title} · {t.cast.join(', ')} · {t.duration}</li>)}</ol></>:<div className="mt-4"><a className={primary} href={LABEL_LINKS.suno}>Listen on Suno ↗</a> <Link className={btn} href="/watch">Watch videos</Link></div>}
        </div>:<>
            <div className="flex flex-wrap gap-3 py-5">
                <input type="search" aria-label="Find a song or artist" placeholder="Find a song or artist" className="flex-1 min-w-40 bg-white/5 border border-white/20 px-4 rounded-xl py-3" value={query} onChange={e=>search(e.target.value)}/>
                {!!results.length&&<><button className={primary} onClick={()=>d.play(results[0],results)}>Play all</button>
                <button className={btn} onClick={()=>{const mix=[...results];for(let i=mix.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[mix[i],mix[j]]=[mix[j],mix[i]]}d.play(mix[0],mix)}}>Shuffle</button></>}
            </div>
            {!results.length&&<p>No matching songs.</p>}
            {results.map(t=>{
                const sid=sunoIdFromAudioUrl(t.audio_url);
                return <article key={t.id} className="flex flex-wrap gap-3 items-center border-t border-white/15 py-4">
                    <button className={btn} aria-label={'Play '+t.title} onClick={()=>d.play(t,results)}>▶</button>
                    <Link className="flex-1 min-w-32" href={trackLink(t.id)}><strong className={d.track?.id===t.id?'text-gold':''}>{t.title}</strong><span className="block text-sm opacity-75">{t.artist}</span></Link>
                    <div className="flex flex-wrap items-center gap-2 text-sm">
                    {sid&&<a className={btn} href={sunoSongUrl(sid)} target="_blank" rel="noreferrer">Suno ↗</a>}
                    <button className={btn} aria-pressed={d.saved.includes(t.id)} onClick={()=>d.save(t.id)}>{d.saved.includes(t.id)?'♥ Saved':'♡ Save'}</button>
                    <button className={btn} onClick={()=>d.share(t)}>Share</button>
                    {view==='queue'?<button disabled={t.id===d.track?.id} className={btn} onClick={()=>d.setQueue(d.queue.filter(x=>x.id!==t.id))}>Remove</button>:
                    <button disabled={d.queue.some(x=>x.id===t.id)} className={btn} onClick={()=>d.setQueue([...d.queue,t])}>{d.queue.some(x=>x.id===t.id)?'Queued':'+ Queue'}</button>}
                    </div>
                </article>
            })}
        </>}
        {!d.track&&<p role="status">{d.notice}</p>}
        </div>
    </div>
}
