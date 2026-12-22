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
        if(ready&&process.env.VERCEL_ENV==='preview'&&req.nextUrl.searchParams.get('probe')==='party'){
            if(!rateLimit('party-probe:'+getClientIp(req),2,60000).ok)return NextResponse.json({error:'Retry later'},{status:429});
            return NextResponse.json({delivery:await checkRoom(url,key)},{headers});
        }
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

// Protected previews can verify the full broadcast path in a disposable, isolated channel.
async function checkRoom(url:string,key:string):Promise<string>{
    const topic='realtime:vizion-'+crypto.randomUUID();
    return new Promise(resolve=>{
        const sockets:WebSocket[]=[];
        let joined=0,closed=false;
        function finish(result:string){
            if(closed)return;
            closed=true;clearTimeout(timer);
            sockets.forEach(s=>{try{s.close()}catch{}});
            resolve(result);
        }
        const timer=setTimeout(()=>finish('timeout-'+joined),7500);
        try{
            for(let i=0;i<2;i++){
                const ws=new WebSocket(url.replace('https:','wss:')+'/realtime/v1/websocket?apikey='+encodeURIComponent(key)+'&vsn=1.0.0');
                sockets.push(ws);
                ws.onerror=()=>finish('connection-error');
                ws.onopen=()=>ws.send(JSON.stringify({topic,event:'phx_join',ref:'join',payload:{config:{broadcast:{self:false,ack:false},presence:{enabled:false},postgres_changes:[],private:false}}}));
                ws.onmessage=e=>{
                    if(closed)return;
                    const m=JSON.parse(String(e.data));
                    if(m.topic!==topic)return;
                    if(m.event==='phx_reply'&&m.ref==='join'){
                        if(m.payload?.status!=='ok')return finish('join-denied');
                        if(++joined===2)sockets[0].send(JSON.stringify({topic,event:'broadcast',ref:'1',payload:{type:'broadcast',event:'cheer',payload:{k:1}}}));
                    }
                    if(i===1&&m.event==='broadcast'&&m.payload?.event==='cheer'&&m.payload?.payload?.k===1)finish('received');
                };
            }
        }catch{finish('socket-unavailable')}
    });
}
