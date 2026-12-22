'use client';
import { useEffect,useRef,useState } from 'react';
type Prompt=Event & {prompt:()=>Promise<void>};
export default function InstallLabel(){
 const event=useRef<Prompt|null>(null);
 const [ready,setReady]=useState(false),[installed,setInstalled]=useState(false);
 useEffect(()=>{
  const capture=(e:Event)=>{e.preventDefault();event.current=e as Prompt;setReady(true)};
  const done=()=>setInstalled(true);
  window.addEventListener('beforeinstallprompt',capture);
  window.addEventListener('appinstalled',done);
  return ()=>{window.removeEventListener('beforeinstallprompt',capture);window.removeEventListener('appinstalled',done)};
 },[]);
 return <aside id="install" className="ov-install"><h2>Take the label with you.</h2>
 <p>Save lessons and browse wallpapers offline after your first visit. Streaming and account access need a connection.</p>
 {installed?<p role="status">Installation complete.</p>:ready?<button className="ov-cta" onClick={async()=>{try{await event.current?.prompt()}finally{setReady(false);event.current=null}}}>Install label app</button>:null}
 <details><summary>How to install</summary><p>On iPhone or iPad, open this site in Safari and choose Share → Add to Home Screen. On Android or PC, open the Chrome or Edge menu and choose Install app or Add to Home screen when available.</p></details></aside>
}
