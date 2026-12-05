'use client';
import {useEffect,useMemo,useState,useRef} from 'react';
import {collectiveClient} from '../../lib/collective-client';
import type {Pin} from '../../types/collective';
import PinContent from './PinContent';
type Person={id:string;name:string;role_in_context:string;notes:string};
type Task={id:string;title:string;is_complete:boolean;completed_at:string|null};
type Tab='Notes'|'Content'|'People'|'Tasks';
export default function PinWorkspace({pin,owned,onEdit}:{pin:Pin;owned:boolean;onEdit:()=>void}){
 const [tab,T]=useState<Tab>('Notes');
 return <section className="collective-pin-workspace" style={{marginTop:16}}>
 <nav aria-label="Pin workspace" className="collective-pin-tabs" style={{display:'flex',flexWrap:'wrap',gap:5,borderBottom:'1px solid #d5dce0',paddingBottom:8}}>{(['Notes','Content','People','Tasks'] as Tab[]).map(t=><button key={t} type="button" className={'collective-pin-tab'+(tab===t?' is-active':'')} aria-pressed={tab===t} onClick={()=>T(t)}>{t}</button>)}</nav>
 {tab==='Notes'&&<section className="collective-pin-notes"><h3>Notes</h3><p style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere'}}>{pin.notes||'No notes yet.'}</p>{owned&&<button type="button" onClick={onEdit}>Edit notes</button>}</section>}
 <div hidden={tab!=='Content'}>{tab==='Content'&&<PinContent pin={pin} owned={owned}/>}</div>
 {(tab==='People'||tab==='Tasks')&&(owned?<PersonalWorkspace key={tab} pinId={pin.id} tab={tab}/>:<p>Personal {tab.toLowerCase()} are visible only to the pin owner.</p>)}
 </section>;
}
function PersonalWorkspace({pinId,tab}:{pinId:string;tab:'People'|'Tasks'}){
 const db=useMemo(collectiveClient,[]),[people,P]=useState<Person[]>([]),[tasks,Q]=useState<Task[]>([]),[name,N]=useState(''),[role,R]=useState(''),[notes,M]=useState(''),[edit,E]=useState<string|null>(null),[error,S]=useState(''),[busy,B]=useState(false),[loading,L]=useState(true);const lock=useRef(false);
 const table=tab==='People'?'collective_pin_people':'collective_pin_tasks';
 async function load(){const r=await db.from(table).select('*').eq('pin_id',pinId).order('created_at');if(r.error)throw r.error;if(tab==='People')P(r.data as Person[]);else Q(r.data as Task[]);}
 useEffect(()=>{let active=true;void(async()=>{try{const r=await db.from(table).select('*').eq('pin_id',pinId).order('created_at');if(!active)return;if(r.error)throw r.error;if(tab==='People')P(r.data as Person[]);else Q(r.data as Task[]);}catch(e){if(active)S((e as {message?:string}).message||String(e));}finally{if(active)L(false);}})();return()=>{active=false;};},[db,table,pinId,tab]);
 async function run(fn:()=>Promise<void>){if(lock.current)return;lock.current=true;B(true);S('');try{await fn();await load();}catch(e){S((e as {message?:string}).message||String(e));}finally{B(false);lock.current=false;}}
 function reset(){N('');R('');M('');E(null);}
 async function save(){if(!name.trim())return;await run(async()=>{const values=tab==='People'?{name:name.trim(),role_in_context:role.trim(),notes:notes.trim()}:{title:name.trim()};const r=edit?await db.from(table).update(values).eq('id',edit).eq('pin_id',pinId):await db.from(table).insert({...values,pin_id:pinId});if(r.error)throw r.error;reset();});}
 async function remove(id:string){if(!confirm('Remove this entry?'))return;await run(async()=>{const r=await db.from(table).delete().eq('id',id).eq('pin_id',pinId);if(r.error)throw r.error;if(edit===id)reset();});}
 async function toggle(t:Task){await run(async()=>{const r=await db.from(table).update({is_complete:!t.is_complete,completed_at:t.is_complete?null:new Date().toISOString()}).eq('id',t.id).eq('pin_id',pinId);if(r.error)throw r.error;});}
 return <section className={'collective-pin-'+tab.toLowerCase()}><h3>{tab} · {tab==='People'?people.length:tasks.filter(t=>!t.is_complete).length+' open'}</h3><small>Private to you</small>
 <form onSubmit={e=>{e.preventDefault();void save();}} style={{display:'grid',gap:6,margin:'10px 0'}}><input aria-label={tab==='People'?'Person name':'Task title'} placeholder={tab==='People'?'Person name':'Add a task…'} value={name} maxLength={120} required onChange={e=>N(e.target.value)}/>{tab==='People'&&<><input aria-label="Role" placeholder="Role in context (e.g. classmate)" value={role} onChange={e=>R(e.target.value)}/><textarea aria-label="Person notes" placeholder="Notes" value={notes} onChange={e=>M(e.target.value)}/></>}<button disabled={busy||loading||!name.trim()} type="submit">{edit?'Save changes':tab==='People'?'Add person':'Add task'}</button>{edit&&<button type="button" onClick={reset}>Cancel</button>}</form>
 {error&&<p role="alert">{error}</p>}{loading&&<p>Loading…</p>}
 {tab==='People'&&people.map(p=><article key={p.id} style={{borderTop:'1px solid #ddd',padding:'8px 0'}}><strong>{p.name}</strong><p>{p.role_in_context}</p><p style={{whiteSpace:'pre-wrap'}}>{p.notes}</p><button disabled={busy} onClick={()=>{E(p.id);N(p.name);R(p.role_in_context);M(p.notes);}}>Edit</button> <button disabled={busy} onClick={()=>void remove(p.id)}>Remove</button></article>)}
 {tab==='Tasks'&&[false,true].map(done=><section key={String(done)}><h4>{done?'Completed':'Open'}</h4>{tasks.filter(t=>t.is_complete===done).map(t=><div key={t.id} style={{display:'flex',alignItems:'center',gap:6,margin:'8px 0'}}><label style={{flex:1,textDecoration:done?'line-through':'none'}}><input type="checkbox" checked={done} disabled={busy} onChange={()=>void toggle(t)}/> {t.title}</label><button disabled={busy} onClick={()=>{E(t.id);N(t.title);}}>Edit</button><button disabled={busy} onClick={()=>void remove(t.id)}>Remove</button></div>)}</section>)}
 </section>;
}
