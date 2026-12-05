'use client';
import {useEffect,useMemo,useState} from 'react';
import {collectiveClient} from '../../lib/collective-client';
import type {Campus} from '../../types/collective';
export type CourseChoice={name:string;campus_id:string|null;course_code:string|null};
type Course={campus_id:string;course_code:string;title:string;source_url:string};
export default function CoursePicker({campuses,busy,onCreate}:{campuses:Campus[];busy:boolean;onCreate:(choice:CourseChoice)=>Promise<void>}){
 const db=useMemo(collectiveClient,[]);
 const [mode,setMode]=useState('course'),[school,setSchool]=useState(''),[courses,setCourses]=useState<Course[]>([]),[code,setCode]=useState(''),[name,setName]=useState(''),[query,setQuery]=useState(''),[error,setError]=useState(''),[loading,setLoading]=useState(false);
 useEffect(()=>{let active=true;setCourses([]);setCode('');setError('');if(!school){setLoading(false);return;}setLoading(true);db.from('collective_courses').select('*').eq('campus_id',school).order('course_code').then(({data,error})=>{if(!active)return;setLoading(false);if(error)setError(error.message);else setCourses(data as Course[]);});return()=>{active=false;};},[db,school]);
 const selected=courses.find(c=>c.course_code===code);
 return <form onSubmit={async e=>{e.preventDefault();if(mode==='course'&&selected)await onCreate({name:selected.course_code+' — '+selected.title,campus_id:school,course_code:selected.course_code});else if(mode==='custom'&&name.trim())await onCreate({name:name.trim(),campus_id:null,course_code:null});}}>
 <label>Collection type <select value={mode} onChange={e=>setMode(e.target.value)}><option value="course">CUNY course</option><option value="custom">Custom collection</option></select></label>
 {mode==='course'?<><label>School <select required value={school} onChange={e=>{setSchool(e.target.value);setQuery('');}}><option value="">Choose school</option>{campuses.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label><input placeholder="Filter courses" value={query} onChange={e=>setQuery(e.target.value)}/><label>Course <select required value={code} onChange={e=>setCode(e.target.value)}><option value="">Choose course</option>{courses.filter(c=>c.course_code===code||(c.course_code+' '+c.title).toLowerCase().includes(query.toLowerCase())).map(c=><option key={c.course_code} value={c.course_code}>{c.course_code} — {c.title}</option>)}</select></label>{loading?<p>Loading courses…</p>:school&&!courses.length?<p>No catalog entries imported for this school yet. Choose Custom collection to continue.</p>:null}{error&&<p role="alert">{error}</p>}<a href="https://explorer.cuny.edu/cunycatalog" target="_blank" rel="noreferrer">Official CUNY catalog</a>{selected&&<a href={selected.source_url} target="_blank" rel="noreferrer"> Course source</a>}</>:<input required maxLength={120} placeholder="Your collection name" value={name} onChange={e=>setName(e.target.value)}/>}
 <button disabled={busy||(mode==='course'?!selected:!name.trim())}>Create collection</button></form>;
}
