import Link from 'next/link';
import {sections} from '@/lib/directory';
import {seo} from '@/lib/site';
import {getRoster} from '@/lib/roster';
export const dynamic='force-dynamic';
export const metadata=seo('/site-map','Site map | One Vizion Records','Find the listening room, concert, artist profiles, masterclasses, merch and label opportunities.');
export default async function SiteMap(){
 const {artists}=await getRoster();
 return <div className="ov-wrap ov-page"><p className="ov-tag">One Vizion Records</p><h1>Site map</h1>
 <nav aria-label="Site directory" className="ov-map">
 {sections.map(group=><section key={group.name}><h2>{group.name}</h2>{group.pages.map(([url,label,description])=><Link key={url} href={url}>{label}<small>{description}</small></Link>)}</section>)}
 <section><h2>Fan access</h2><Link href="/venue">Rhythm booth</Link><a href="/app">Vizionville app</a><Link href="/members">Members</Link><a href="/club.html#tips">Tip jar</a></section>
 <section><h2>Artist profiles</h2>{artists.map(a=><Link key={a.slug} href={'/artists/'+encodeURIComponent(a.slug)}>{a.name}</Link>)}</section>
 </nav></div>
}
