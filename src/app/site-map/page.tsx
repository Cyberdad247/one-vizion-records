import Link from 'next/link';
import {links,seo} from '@/lib/site';
import {getRoster} from '@/lib/roster';
export const dynamic='force-dynamic';
export const metadata=seo('/site-map','Site map | One Vizion Records','Find the listening room, concert, artist profiles, masterclasses, merch and label opportunities.');
export default async function SiteMap(){
 const {artists}=await getRoster();
 return <div className="ov-wrap ov-page"><p className="ov-tag">One Vizion Records</p><h1>Site map</h1>
 <nav aria-label="Site directory" className="ov-directory">{links.map(([url,title])=><Link key={url} href={url}>{title}</Link>)}<Link href="/venue">Rhythm booth</Link><a href="/app">Vizionville app</a><Link href="/members">Members</Link></nav>
 <h2>Artists</h2><div className="ov-directory">{artists.map(a=><Link key={a.slug} href={'/artists/'+a.slug}>{a.name}</Link>)}</div></div>
}
