'use client';
import Link from 'next/link';
import {usePathname} from 'next/navigation';
import {LABEL_LINKS} from '@/lib/label-links';
import InstallLabel from './InstallLabel';
import {following,type Card} from '@/lib/directory';
import Image from 'next/image';
export default function SiteFooter({cards}:{cards:Card[]}){
 const path=usePathname();
 if(path.startsWith('/admin')||path==='/venue'||path==='/login')return null;
 const more=following(path,cards);
 return <>{more.length>0&&<section className="ov-wrap ov-next" aria-label="Keep exploring">
 <h2>Keep exploring</h2><div>{more.map(c=><Link href={c.url} key={c.url}>
 <Image unoptimized alt="" src={'/concert/art/'+c.art+'.jpg'} width={86} height={86}/>
 <span><strong>{c.title}</strong>{c.subtitle}</span><b aria-hidden="true">↗</b></Link>)}</div>
 </section>}<footer className="ov-wrap ov-footer"><InstallLabel/><nav aria-label="More from the label"><Link href="/about">About</Link><Link href="/apply">Artist applications</Link><Link href="/jobs">Find musicians</Link><Link href="/catalog">Catalog</Link><Link href="/site-map">Site map</Link><Link href="/terms">Terms</Link><a href={LABEL_LINKS.youtube}>YouTube ↗</a><a href={LABEL_LINKS.suno}>Suno ↗</a><a href="/club.html#tips">Tip the label</a></nav>
 <small>One Vizion Records · Invisioned Marketing Inc.</small></footer></>
}
