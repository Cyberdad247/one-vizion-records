'use client';
import Link from 'next/link';
import {usePathname} from 'next/navigation';
import {LABEL_LINKS} from '@/lib/label-links';
import InstallLabel from './InstallLabel';
export default function SiteFooter(){
 const path=usePathname();
 if(path.startsWith('/admin')||path==='/venue'||path==='/login')return null;
 return <footer className="ov-wrap ov-footer"><InstallLabel/><nav aria-label="More from the label"><Link href="/about">About</Link><Link href="/apply">Artist applications</Link><Link href="/jobs">Find musicians</Link><Link href="/catalog">Catalog</Link><Link href="/site-map">Site map</Link><Link href="/terms">Terms</Link><a href={LABEL_LINKS.youtube}>YouTube ↗</a><a href={LABEL_LINKS.suno}>Suno ↗</a><a href="/club.html#tips">Tip the label</a></nav>
 <small>One Vizion Records · Invisioned Marketing Inc.</small></footer>
}
