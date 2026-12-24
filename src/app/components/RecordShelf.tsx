'use client';
import Image from 'next/image';
import Link from 'next/link';
import {ArrowLeft,ArrowRight,Play,X} from 'lucide-react';
import {useRef,useState} from 'react';
import {CONCERT_TRACKS} from '@/data/concert';

export default function RecordShelf({all=false}:{all?:boolean}){
 const [index,choose]=useState(0),[show,setShow]=useState(false);
 const list=all?CONCERT_TRACKS:[1,14,23,9,15].map(n=>CONCERT_TRACKS[n-1]);
 const track=list[index],number=String(track.n).padStart(2,'0');
 const dialog=useRef<HTMLDialogElement>(null);
 function preview(i:number){choose(i);setShow(true);dialog.current?.showModal()}
 return <>
 {all?<div className="ov-tracks">{list.map((t,i)=><button key={t.n} onClick={()=>preview(i)}>
 <Image src={'/concert/art/'+String(t.n).padStart(2,'0')+'.jpg'} alt="" width={70} height={70}/>
 <span>{t.title}<small>{t.cast.join(' · ')}</small></span><Play size={18}/></button>)}</div>:
 <section className="ov-hero"><div className="ov-wrap ov-hero-inner">
 <div className="ov-intro"><p className="ov-tag">Independent AI music label</p>
 <h1>One Vizion <br/><em>Records</em></h1>
 <p className="ov-copy">Discover our artists, hear their collaborations and preview Christmas 26, an animated concert in five acts.</p>
 <div className="ov-actions"><Link className="ov-cta" href="/listen"><Play size={16} fill="currentColor"/>Listen now</Link><Link className="ov-alt" href="/artists">Meet the artists <ArrowRight size={16}/></Link></div>
 </div>
 <div className="ov-showcase">
 <button className="ov-object" aria-label={'Watch silent preview of '+track.title} onClick={()=>preview(index)}>
 <span className="ov-vinyl"><span>1V</span></span>
 <span className="ov-sleeve"><Image alt="" src={'/concert/art/'+number+'.jpg'} fill unoptimized priority/><span className="ov-film">Christmas <i>26</i></span><span className="ov-play"><Play fill="currentColor" size={15}/> Preview</span></span></button>
 <div className="ov-selector"><button aria-label="Previous sleeve" onClick={()=>choose((index+list.length-1)%list.length)}><ArrowLeft/></button>
 <div aria-live="polite"><small>CHRISTMAS 26 · CUT {number}</small><strong>{track.title}</strong><span>{track.cast.join(' · ')}</span></div>
 <button aria-label="Next sleeve" onClick={()=>choose((index+1)%list.length)}><ArrowRight/></button></div>
 <div className="ov-cuts" role="group" aria-label="Featured concert cuts">{list.map((cut,i)=><button key={cut.n} aria-label={'Show '+cut.title} aria-pressed={i===index} onClick={()=>choose(i)}><Image unoptimized alt="" src={'/concert/art/'+String(cut.n).padStart(2,'0')+'.jpg'} width={48} height={48}/></button>)}</div>
 </div></div></section>}
 <dialog className="ov-preview" ref={dialog} aria-label="Concert preview" onClose={()=>setShow(false)}>
 <div className="ov-between"><span className="ov-tag">Silent film preview</span><button aria-label="Close preview" onClick={()=>dialog.current?.close()}><X/></button></div>
 {show&&<video key={number} playsInline controls autoPlay muted preload="metadata" poster={'/concert/art/'+number+'.jpg'} src={'/concert/previews/'+number+'.webm'}/>}
 <h2>{track.title}</h2><p>{track.cast.join(' · ')}</p>
 <div className="ov-actions"><Link className="ov-cta" href="/members">Member access</Link><Link className="ov-alt" href="/listen">Listen instead</Link></div>
 </dialog></>
}
