import type { NextRequest } from 'next/server';
import { requireAdmin } from '@/lib/admin-auth';
import { LABEL_LINKS } from '@/lib/label-links';
import { parseSunoUrl } from '@/lib/suno';

export async function GET(req:NextRequest){
    const check=await requireAdmin(req);
    if(!check.ok)return Response.json({error:check.error},{status:check.status});
    try{
        const res=await fetch(LABEL_LINKS.suno,{redirect:'error',signal:AbortSignal.timeout(7000),next:{revalidate:900}});
        if(!res.ok)throw Error();
        const html=(await res.text()).slice(0,3000000);
        const links=new Set<string>();
        for(const match of html.matchAll(/href=["'](?:https:\/\/suno\.com)?(\/(?:song|playlist)\/[a-f0-9-]{36})["'?#]/gi)){
            const url='https://suno.com'+match[1];
            if(parseSunoUrl(url))links.add(url);
            if(links.size>=40)break;
        }
        return Response.json({links:[...links]},{headers:{'Cache-Control':'private, no-store'}});
    }catch{return Response.json({error:'Profile unavailable'},{status:502})}
}
