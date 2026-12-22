import type {MetadataRoute} from 'next';
import {absolute,links} from '@/lib/site';
import {getRoster} from '@/lib/roster';
export const dynamic='force-dynamic';
export default async function sitemap():Promise<MetadataRoute.Sitemap>{
 const {artists}=await getRoster();
 return [...links.map(([path])=>path),...artists.map(a=>'/artists/'+encodeURIComponent(a.slug))].map(path=>({url:absolute(path)}));
}
