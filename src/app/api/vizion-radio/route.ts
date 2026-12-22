import { hermesConfig } from '@/lib/concierge';
import { getClientIp, rateLimit } from '@/lib/rate-limit';
import { NextRequest, NextResponse } from 'next/server';

const districts = ['Sovereign City','December Boulevard','Celestial Cathedral','Royal District','North Pole Arena','Chaos Carnival'];
export const dynamic = 'force-dynamic';
export async function GET(req: NextRequest) {
    const cfg=hermesConfig();
    const id=req.nextUrl.searchParams.get('district');
    const headers={'Cache-Control':'private, no-store'};
    if(id===null){
        const url=process.env.OVR_REALTIME_URL||'';
        const key=process.env.OVR_REALTIME_PUBLISHABLE_KEY||'';
        const ready=/^https:\/\/[a-z0-9]+\.supabase\.co$/.test(url)&&key.startsWith('sb_publishable_');
        return NextResponse.json({time:Date.now(),ai:!!cfg,...(ready?{url,key}:{})},{headers});
    }
    if(!/^[0-5]$/.test(id))return NextResponse.json({error:'Unknown district'},{status:400});
    if(!cfg||!rateLimit('radio:'+getClientIp(req),12,60000).ok)return NextResponse.json({line:null},{headers});
    try{
        const response=await fetch(cfg.base+'/chat/completions',{
            method:'POST',cache:'no-store',redirect:'error',signal:AbortSignal.timeout(5000),
            headers:{Authorization:'Bearer '+cfg.key,'Content-Type':'application/json'},
            body:JSON.stringify({model:cfg.model,max_tokens:65,messages:[
                {role:'system',content:'Host Vizion FM. Write one upbeat, family-friendly radio introduction under 20 words. Include the supplied district name. No links, announcements, sponsors or artist claims.'},
                {role:'user',content:districts[Number(id)]}
            ]})
        });
        const line=response.ok?(await response.json()).choices?.[0]?.message?.content:null;
        if(typeof line==='string'&&line.length<=180&&line.includes(districts[Number(id)])&&!/https?:|www\.|[<>]/i.test(line))
            return NextResponse.json({line},{headers});
    }catch{ /* The station continues with a local intro. */ }
    return NextResponse.json({line:null},{headers});
}
