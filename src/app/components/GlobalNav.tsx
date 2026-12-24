'use client';
import Link from 'next/link';
import {usePathname} from 'next/navigation';
import {useRef} from 'react';
import {Disc3,Menu,X} from 'lucide-react';
import SpotlightSearch from './SpotlightSearch';
import {links,sections} from '@/lib/directory';
export default function GlobalNav(){
 const current=usePathname(),dialog=useRef<HTMLDialogElement>(null);
 return <><header className="ov-header"><div className="ov-wrap">
 <Link className="ov-brand" href="/" aria-label="One Vizion Records home"><Disc3 size={32} strokeWidth={1.4}/>1VIZION<span>RCRDS</span></Link>
 <nav aria-label="Primary" className="ov-primary">{links.filter(([p])=>['/listen','/artists','/watch','/charts','/academy','/merch'].includes(p)).map(([url,label])=><Link key={url} href={url} aria-current={current===url?'page':undefined}>{label}</Link>)}</nav>
 <div className="ov-tools"><SpotlightSearch/><Link className="ov-member" href="/members">Members</Link><button aria-label="Open menu" onClick={()=>dialog.current?.showModal()}><Menu size={22}/></button></div>
 <dialog ref={dialog} className="ov-menu" aria-label="Explore One Vizion"><div className="ov-between"><strong>Explore the label</strong><button aria-label="Close menu" onClick={()=>dialog.current?.close()}><X/></button></div>
 <nav onClick={()=>dialog.current?.close()}><button className="ov-guide-link" onClick={()=>window.dispatchEvent(new CustomEvent("ovr:open-guide"))}>Ask the guide</button>{sections.map(section=><div key={section.name}><h2 className="ov-tag">{section.name}</h2>{section.pages.map(([url,label])=><Link href={url} key={url} aria-current={current===url?'page':undefined}>{label}</Link>)}</div>)}<div className="ov-extra"><h2 className="ov-tag">Fan access</h2><Link href="/members">Members</Link><Link href="/venue">Rhythm booth</Link><a href="/booth/index.html?city=1">Vizionville</a><a href="/app">Install game</a><a href="/club.html#tips">Tip jar</a><Link href="/#install">Install label app</Link></div></nav></dialog>
 </div></header>
 {current!=='/venue'&&!current.startsWith('/admin')&&current!=='/login'&&<nav className="ov-compact" aria-label="Quick links">{links.filter(([path])=>['/listen','/artists','/watch','/academy'].includes(path)).map(([path,label])=><Link key={path} href={path} aria-current={current===path||current.startsWith(path+'/')?'page':undefined}>{label}</Link>)}</nav>}</>
}
