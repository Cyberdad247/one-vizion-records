import Link from 'next/link';
import Image from 'next/image';
import {redirect} from 'next/navigation';
import {ArrowUpRight} from 'lucide-react';
import RecordShelf from './components/RecordShelf';
import {absolute,seo,schema} from '@/lib/site';
import {LABEL_LINKS} from '@/lib/label-links';
export const metadata=seo('/','One Vizion Records | AI artists, music and animated concerts','Explore One Vizion Records, an independent AI music label. Listen to releases, watch Christmas 26 previews, meet artists and find collaborators.');
const selections=[
 ['23','Christmas 26','Watch the concert previews','/christmas-26'],
 ['12','Fan charts','Vote for a favorite','/charts'],
 ['14','Creator Club','Take a free masterclass','/academy'],
 ['09','Artist merch','Get a free wallpaper','/merch']
];
export default async function Home({searchParams}:{searchParams:Promise<{play?:string}>}){
 const {play}=await searchParams;
 if(typeof play==='string'&&play)redirect('/listen?play='+encodeURIComponent(play));
 const label={'@context':'https://schema.org','@type':'Organization','@id':absolute('/#label'),name:'One Vizion Records',alternateName:'1vizionrcrds',url:absolute('/'),logo:absolute('/brand/ovr-logo.png'),sameAs:[LABEL_LINKS.youtube,LABEL_LINKS.suno],parentOrganization:{'@type':'Organization',name:'Invisioned Marketing Inc.'}};
 return <><script type="application/ld+json" dangerouslySetInnerHTML={{__html:schema(label)}}/>
 <RecordShelf/>
 <div className="ov-wrap">
 <section className="ov-picks"><div className="ov-between"><h2>Inside the label</h2><Link href="/inside">Take the tour →</Link></div>
 <div className="ov-grid">{selections.map(([art,title,action,url])=><Link key={url} href={url}><div><Image src={'/concert/art/'+art+'.jpg'} fill unoptimized alt=""/></div><h3>{title}<ArrowUpRight size={19}/></h3><p>{action}</p></Link>)}</div></section>
 <section className="ov-pair"><div><p className="ov-tag">For artists</p><h2>Bring us your sound.</h2><p>Submit your music for label review or find a vocalist, producer or player for your next recording.</p><div className="ov-actions"><Link href="/apply" className="ov-cta">Apply to the label</Link><Link href="/jobs" className="ov-alt">Find musicians</Link></div></div>
 <div><p className="ov-tag">For fans</p><h2>Play the beat.</h2><p>Visit Vizionville for the five-pad rhythm game. Prefer to listen? The listening room is separate from the game.</p><div className="ov-actions"><a href="/app" className="ov-cta">Play Vizionville</a><Link href="/venue" className="ov-alt">Rhythm booth</Link></div></div></section>
 <section className="ov-answers"><h2>About One Vizion Records</h2>
 <h3>What is 1vizionrcrds?</h3><p>One Vizion Records is an independent digital label from Invisioned Marketing Inc. It features AI artists including Vizion Wealth, Resonance and TRI, and connects creators with human musicians.</p>
 <h3>What can I explore for free?</h3><p>The <Link href="/academy">Creator Club</Link> offers twelve free labs. You can browse the <Link href="/artists">artist roster</Link> and preview the animated concert without an access code. Member streams require a code.</p>
 <h3>Where can I follow new releases?</h3><p>Follow the official <a href={LABEL_LINKS.youtube}>YouTube channel</a> and <a href={LABEL_LINKS.suno}>Suno profile</a> or browse the <Link href="/catalog">album catalog</Link>.</p></section>
 </div></>
}
