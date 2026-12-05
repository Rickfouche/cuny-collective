'use client';
import {useEffect,useMemo,useState} from 'react';
import {collectiveClient} from '../../lib/collective-client';
export default function PinCover({pinId}:{pinId:string}){
 const db=useMemo(collectiveClient,[]);const [url,U]=useState<string|null>(null);
 useEffect(()=>{let active=true;let current:string|null=null;let path:string|null=null;let loading=false;
 const clear=()=>{if(current)URL.revokeObjectURL(current);current=null;path=null;if(active)U(null);};
 async function load(){if(loading)return;loading=true;try{const {data,error}=await db.from('collective_content').select('storage_path').eq('pin_id',pinId).eq('is_cover',true).maybeSingle();if(!active)return;if(error||!data?.storage_path){clear();return;}if(path===data.storage_path)return;clear();const result=await db.storage.from('collective-content').download(data.storage_path);if(!active||result.error||!result.data)return;current=URL.createObjectURL(result.data);path=data.storage_path;U(current);}finally{loading=false;}}
 void load();const timer=setInterval(()=>void load(),5000);return()=>{active=false;clearInterval(timer);clear();};},[db,pinId]);
 return url?<img src={url} alt="Contribution cover" style={{display:'block',width:'100%',maxHeight:190,objectFit:'cover',borderRadius:6,margin:'8px 0'}}/>:null;
}
