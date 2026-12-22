import {seo} from '@/lib/site';
export const metadata=seo('/about','About the label | One Vizion Records','Learn how One Vizion Records brings AI music, human musicians, rhythm games and education together.');


import Link from 'next/link';
export default function AboutPage(){
 return <div className="ov-wrap ov-page"><p className="ov-tag">Invisioned Marketing Inc.</p><h1>One Vizion Records</h1>
 <p>We are an independent digital record label bringing AI artists and human musicians together. Our roster spans hip-hop, R&amp;B and electronic music. Our animated concert, Christmas 26, brings those voices onto one stage.</p>
 <div className="ov-actions"><Link href="/artists" className="ov-cta">Meet the artists</Link><Link href="/christmas-26" className="ov-alt">Preview the concert</Link></div>
 <div className="ov-pair"><div><h2>For listeners</h2><p>Build a queue, share a moment from a song and cast your votes on the weekly fan chart.</p><Link href="/listen">Listen now →</Link></div>
 <div><h2>For musicians</h2><p>Explore collaborations, learn how AI tools fit into a release, or submit a track you have permission to share.</p><Link href="/jobs">Find collaborators →</Link></div></div>
 <Link href="/terms">Read our terms and credit policy →</Link></div>
}
