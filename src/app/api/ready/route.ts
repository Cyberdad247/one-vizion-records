import { canAcceptApplications,query } from '@/lib/db';

export const dynamic='force-dynamic';

// Separate dependency checks from process liveness. Never expose credentials or error text.
export async function GET(){
    let ready=false;
    try{
        if(await canAcceptApplications()){
            await query('select 1 from label_artists, musicians, chart_votes, collab_requests, label_documents limit 0');
            ready=true;
        }
    }catch{ready=false}
    return Response.json({database:ready?'ready':'unavailable'},{
        status:ready?200:503,
        headers:{'Cache-Control':'no-store','X-Robots-Tag':'noindex'}
    });
}
