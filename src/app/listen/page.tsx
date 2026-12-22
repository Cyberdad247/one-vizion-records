import { Suspense } from 'react';
import Listening from './Listening';
export const metadata={title:'Listen • One Vizion Records',description:'Discover the label, play releases and share a favorite moment.'};
export default function Page(){return <Suspense fallback={<p>Opening the listening room…</p>}><Listening/></Suspense>}
