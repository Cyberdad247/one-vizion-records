import {seo} from '@/lib/site';
export const metadata=seo('/merch','Artist wallpapers and merchandise | One Vizion Records','Download free phone and desktop wallpapers for Vizion Wealth, Resonance, TRI and Julian Sol. Save physical merch concepts to a wishlist.','/concert/art/09.jpg');
export default function Merch(){
 return <div className="ov-wrap ov-page"><p className="ov-tag">Artist merch · Collection 01</p><h1>Wear the sound.</h1><p>Choose a free wallpaper for your phone or desktop. Browse physical merch concepts and save favorites on this device. Physical items are not available for purchase.</p>
 <div className="ov-actions"><a className="ov-cta" href="/club.html#shop">Get free wallpapers</a><a href="/club.html#tips" className="ov-alt">Label tip jar</a></div>
 <div className="ov-pair">{['Vizion Wealth · Midnight Gold','Resonance · Afterglow','TRI · Three Crowns','Julian Sol · Blue Hour'].map((n,i)=><div key={n} className={'ov-print color'+i}><p className="ov-tag">Edition 0{i+1}</p><h2>{n}</h2></div>)}</div></div>
}
