import type {Metadata} from 'next';
export const base = new URL(process.env.SITE_URL || 'https://one-vizion-records-omega.vercel.app').origin;
export const absolute = (path:string) => new URL(path,base).href;
export {links} from './directory';
export function seo(path:string,title:string,description:string,image='/concert/art/01.jpg'):Metadata{
 const url=absolute(path);
 return {title,description,alternates:{canonical:url},openGraph:{type:'website',siteName:'One Vizion Records',url,title,description,images:[absolute(image)]},
 twitter:{card:'summary',title,description,images:[absolute(image)]}};
}
export const schema=(value:unknown)=>JSON.stringify(value).replaceAll('<','\\u003c');
