'use client';
import PinWorkspace from './PinWorkspace';
import PinCover from './PinCover';
import type {Pin,Collection} from '../../types/collective';
export const categoryLabels={notes:'Class notes',events:'Event',community:'Community',questions:'Question',opportunities:'Opportunity',housing:'Housing',resources:'Resource'};
export const categoryIcons={notes:'▤',events:'▦',community:'◎',questions:'?',opportunities:'★',housing:'⌂',resources:'▣'};
type Props={pin:Pin; campusName?:string; expanded?:boolean; favorite:boolean; owned:boolean; busy:boolean; collections:Collection[]; collectedIds:string[]; onOpen:()=>void; onLocate:()=>void; onFavorite:()=>void; onCollect:(id:string)=>void; onEdit:()=>void; onDelete:()=>void; onClose:()=>void};
export default function PinCard({pin:p,campusName,expanded=false,favorite,owned,busy,collections,collectedIds,onOpen,onLocate,onFavorite,onCollect,onEdit,onDelete,onClose}:Props){
 return <article draggable={!expanded} onDragStart={e=>{if(!expanded){e.dataTransfer.setData('application/x-collective-pin',p.id);e.dataTransfer.effectAllowed='copy';}}} className={'collective-pin-card'+(expanded?' is-expanded':'')} style={{border:'1px solid #c9d3d9',borderRadius:10,padding:14,marginBottom:10,background:'#fff',color:'#173044',overflowWrap:'anywhere'}}>
  <div style={{display:'flex',alignItems:'center',gap:8,justifyContent:'space-between'}}><small>{categoryIcons[p.category]} {categoryLabels[p.category]} · {p.visibility==='private'?'Private':'Collective'}</small>{expanded&&<button type="button" onClick={onClose} aria-label="Close pin">×</button>}</div>
  <PinCover key={p.id} pinId={p.id}/>
  <h3 style={{margin:'8px 0'}}>{expanded?p.title:<button type="button" onClick={onOpen} style={{font:'inherit',fontWeight:700,textAlign:'left',background:'none',border:0,padding:0,cursor:'pointer',color:'inherit'}}>{p.title}</button>}</h3>
  {p.course_code&&<strong>{p.course_code}</strong>}
  {!expanded&&<p style={{whiteSpace:'pre-wrap',margin:'10px 0'}}>{expanded?p.notes:p.notes.length>180?p.notes.slice(0,180)+'…':p.notes||'No notes yet.'}</p>}
  <small style={{display:'block'}}>{p.author_name} · {new Date(p.created_at).toLocaleString()}</small>
  <small style={{display:'block',margin:'4px 0 12px'}}>{campusName||'Map location'}{expanded&&` · ${p.latitude.toFixed(5)}, ${p.longitude.toFixed(5)}`}</small>
  <div style={{display:'flex',flexWrap:'wrap',gap:6}}>{!expanded&&<button onClick={onOpen}>Open pin</button>}<button onClick={onLocate}>View on map</button><button disabled={busy} aria-pressed={favorite} onClick={onFavorite}>{favorite?'★ Favorited':'☆ Favorite'}</button></div>
  {expanded&&<div style={{display:'flex',flexDirection:'column',gap:8,marginTop:10}}><label>Collect into a class <select style={{maxWidth:'100%'}} disabled={busy||!collections.length} value="" onChange={e=>onCollect(e.target.value)}><option value="">{collections.length?'Choose collection':'Create a collection first'}</option>{collections.map(c=><option key={c.id} value={c.id} disabled={collectedIds.includes(c.id)}>{c.name}{collectedIds.includes(c.id)?' (collected)':''}</option>)}</select></label>{owned&&<div style={{display:'flex',gap:8}}><button onClick={onEdit} disabled={busy}>Edit / reposition</button><button onClick={onDelete} disabled={busy}>Delete</button></div>}</div>}
  {expanded&&<PinWorkspace key={p.id} pin={p} owned={owned} onEdit={onEdit}/>}
 </article>;
}
