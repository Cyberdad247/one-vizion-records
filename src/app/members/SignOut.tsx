'use client';
import {useState} from 'react';
import {useRouter} from 'next/navigation';

export default function SignOut() {
    const router=useRouter();
    const [state,setState]=useState<'idle'|'busy'|'failed'>('idle');
    async function signOut(){
        setState('busy');
        const res=await fetch('/api/members/logout',{method:'POST'}).catch(()=>null);
        if(!res?.ok){setState('failed');return;}
        router.replace('/members');
        router.refresh();
    }
    return <div>
        <button type="button" disabled={state==='busy'} onClick={signOut} className="ov-alt">
            {state==='busy'?'Signing out…':'Sign out'}
        </button>
        {state==='failed'&&<p role="alert">Sign-out failed. Reconnect and try again.</p>}
    </div>;
}
