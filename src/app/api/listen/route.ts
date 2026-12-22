import { getTracks, getCollections, isNotebookConfigured } from '@/lib/notebook';
export async function GET(){
    const headers={'Cache-Control':'no-store'};
    if(!isNotebookConfigured())return Response.json({tracks:[],albums:[]},{headers});
    try{
        const [tracks,collections]=await Promise.all([getTracks(),getCollections()]);
        return Response.json({tracks,albums:collections.filter(c=>c.kind==='album')},{headers});
    }catch{return Response.json({error:'Catalog unavailable'},{status:503,headers})}
}
