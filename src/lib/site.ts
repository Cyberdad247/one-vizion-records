import type {Metadata} from 'next';
export const base = new URL(process.env.SITE_URL || 'https://one-vizion-records-omega.vercel.app').origin;
export const absolute = (path:string) => new URL(path,base).href;
export const links = [
 ['/', 'Home'],['/listen','Listen'],['/artists','Artists'],['/christmas-26','Christmas 26'],['/watch','Videos'],['/catalog','Catalog'],['/charts','Fan charts'],['/academy','Academy'],['/merch','Merch'],['/apply','Join the label'],['/jobs','Musicians'],['/inside','Label tour'],['/about','About'],['/terms','Terms'],['/site-map','Site map']
] as const;
export function seo(path:string,title:string,description:string,image='/concert/art/01.jpg'):Metadata{
 const url=absolute(path);
 return {title,description,alternates:{canonical:url},openGraph:{type:'website',siteName:'One Vizion Records',url,title,description,images:[absolute(image)]},
 twitter:{card:'summary',title,description,images:[absolute(image)]}};
}
export const schema=(value:unknown)=>JSON.stringify(value).replaceAll('<','\\u003c');
