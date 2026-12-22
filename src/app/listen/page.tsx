import { Suspense } from 'react';
import Listening from './Listening';
import {seo} from '@/lib/site';
export const metadata=seo('/listen','Listening room | One Vizion Records','Listen to independent AI artists, build a queue and share a song or timestamp with friends.');
export default function Page(){return <Suspense fallback={<p>Opening the listening room…</p>}><Listening/></Suspense>}
