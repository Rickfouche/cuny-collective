'use client';
import {useEffect,useRef} from 'react';
import {Map,Marker,Popup,type GeoJSONSource,type MapMouseEvent} from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import type {Campus,Pin,Position} from '../../types/collective';
type Props={selectedId:string|null; pins:Pin[]; campuses:Campus[]; placing:boolean; draft:Position|null; focus:Position|null; onPlace:(p:Position)=>void; onPin:(id:string)=>void; onHotspot:(ids:string[])=>void; onCampus:(campus:Campus)=>void};
const SOURCE='collective-pins';
export default function CollectiveMap(props:Props){
 const container=useRef<HTMLDivElement>(null), map=useRef<Map|null>(null), latest=useRef(props), draftMarker=useRef<Marker|null>(null), campusMarkers=useRef<Marker[]>([]);
 latest.current=props;
 const sync=()=>{const m=map.current;if(!m?.getSource(SOURCE))return;(m.getSource(SOURCE) as GeoJSONSource).setData({type:'FeatureCollection',features:latest.current.pins.map(p=>({type:'Feature',properties:{id:p.id,category:p.category,selected:p.id===latest.current.selectedId,title:p.title},geometry:{type:'Point',coordinates:[p.longitude,p.latitude]}}))});};
 useEffect(()=>{
  if(!container.current)return;
  const m=new Map({container:container.current,style:process.env.NEXT_PUBLIC_COLLECTIVE_MAP_STYLE||'https://tiles.openfreemap.org/styles/liberty',center:[-73.97,40.75],zoom:11.5});map.current=m;
  m.on('load',()=>{
   m.addSource(SOURCE,{type:'geojson',data:{type:'FeatureCollection',features:[]},cluster:true,clusterRadius:58,clusterMaxZoom:20});
   m.addLayer({id:'collective-cluster',type:'circle',source:SOURCE,filter:['has','point_count'],paint:{'circle-radius':20,'circle-color':'#173e55','circle-stroke-color':'#79c8ff','circle-stroke-width':2}});
   m.addLayer({id:'collective-count',type:'symbol',source:SOURCE,filter:['has','point_count'],layout:{'text-field':'{point_count_abbreviated}','text-size':13,'text-allow-overlap':true},paint:{'text-color':'#ffffff'}});
   m.addLayer({id:'collective-single',type:'circle',source:SOURCE,filter:['!', ['has','point_count']],paint:{'circle-radius':['case',['==',['get','selected'],true],12,8],'circle-color':['match',['get','category'],'notes','#4b82d0','events','#c59131','housing','#c65a70','community','#8056bc','#258c76'],'circle-stroke-width':['case',['==',['get','selected'],true],4,2],'circle-stroke-color':['case',['==',['get','selected'],true],'#173044','#ffffff']}});
   sync();
  });
  const click=async(e:MapMouseEvent)=>{
   if(m.getLayer('collective-single')){
    const f=m.queryRenderedFeatures(e.point,{layers:['collective-cluster','collective-single']})[0];
    if(f){if(f.properties?.cluster_id!=null){try{const leaves=await (m.getSource(SOURCE) as GeoJSONSource).getClusterLeaves(Number(f.properties.cluster_id),Number(f.properties.point_count),0);latest.current.onHotspot(leaves.map(x=>String(x.properties?.id)));}catch(err){console.error(err);} }else{latest.current.onPin(String(f.properties?.id));}return;}
   }
   if(latest.current.placing)latest.current.onPlace({longitude:e.lngLat.lng,latitude:e.lngLat.lat});
  };
  const popup=new Popup({closeButton:false,closeOnClick:false,offset:14});
  const hover=(e:MapMouseEvent)=>{if(latest.current.placing||!m.getLayer('collective-single')){popup.remove();return;}const feature=m.queryRenderedFeatures(e.point,{layers:['collective-single','collective-cluster']})[0];if(!feature||feature.geometry.type!=='Point'){popup.remove();m.getCanvas().style.cursor='';return;}m.getCanvas().style.cursor='pointer';const label=feature.properties?.point_count?`${feature.properties.point_count} contributions`:String(feature.properties?.title||'Contribution');const [lng,lat]=feature.geometry.coordinates;popup.setLngLat([lng,lat]).setText(label).addTo(m);};
  m.on('mousemove',hover);m.getCanvas().addEventListener('mouseleave',()=>popup.remove());
  m.on('click',click);const ro=new ResizeObserver(()=>m.resize());ro.observe(container.current);
  return()=>{ro.disconnect();popup.remove();m.remove();map.current=null;};
 },[]);
 useEffect(sync,[props.pins,props.selectedId]);
 useEffect(()=>{if(map.current)map.current.getCanvas().style.cursor=props.placing?'crosshair':'';},[props.placing]);
 useEffect(()=>{draftMarker.current?.remove();draftMarker.current=null;if(map.current&&props.draft)draftMarker.current=new Marker({color:'#e8aa32'}).setLngLat([props.draft.longitude,props.draft.latitude]).addTo(map.current);return()=>{draftMarker.current?.remove();};},[props.draft]);
 useEffect(()=>{campusMarkers.current.forEach(m=>m.remove());campusMarkers.current=[];const m=map.current;if(!m)return;for(const c of props.campuses){const el=document.createElement('button');el.type='button';el.textContent='🏫';el.title=c.name;el.setAttribute('aria-label',`Explore ${c.name}`);el.style.cssText='display:grid;place-items:center;width:30px;height:30px;background:white;color:#173e55;border:1px solid #173e55;border-radius:50%;padding:0;font-size:16px;cursor:pointer';el.onclick=e=>{e.stopPropagation();latest.current.onCampus(c);};campusMarkers.current.push(new Marker({element:el,anchor:'center'}).setLngLat([c.longitude,c.latitude]).addTo(m));}return()=>campusMarkers.current.forEach(x=>x.remove());},[props.campuses]);
 useEffect(()=>{if(props.focus&&map.current)map.current.easeTo({center:[props.focus.longitude,props.focus.latitude],zoom:Math.max(map.current.getZoom(),15),duration:550});},[props.focus]);
 return <div ref={container} style={{width:'100%',height:'100%',minHeight:350}}/>;
}
