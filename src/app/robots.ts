import {absolute} from '@/lib/site';
export default function robots(){
 return {rules:process.env.VERCEL_ENV==='preview'?{userAgent:'*',disallow:'/'}:
 {userAgent:'*',allow:'/',disallow:['/api/','/admin','/login','/members','/venue','/booth/']},sitemap:absolute('/sitemap.xml')};
}
