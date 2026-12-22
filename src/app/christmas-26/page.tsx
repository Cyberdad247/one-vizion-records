import Link from 'next/link';
import {CONCERT_TRACKS} from '@/data/concert';
import {seo} from '@/lib/site';
import RecordShelf from '../components/RecordShelf';
export const metadata=seo('/christmas-26','Christmas 26 | Animated concert by One Vizion Records','Preview the five acts of Christmas 26, with cast credits and silent clips for all 24 cuts.','/concert/art/23.jpg');
export default function Concert(){
 return <div className="ov-wrap ov-page"><p className="ov-tag">The animated concert</p><h1>Christmas 26</h1><p>{CONCERT_TRACKS.length} cuts across five acts. Choose a cover for a silent seven-second preview, or open the listening room for music.</p>
 <div className="ov-actions"><Link href="/listen" className="ov-cta">Listen now</Link><Link href="/members" className="ov-alt">Member access</Link></div><RecordShelf all/></div>
}
