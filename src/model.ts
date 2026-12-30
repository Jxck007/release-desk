export const STATUSES = ['Draft','In production','Scheduled','Released'] as const
export const TYPES = ['Song','Short film'] as const
export type Status = typeof STATUSES[number]
export type MediaType = typeof TYPES[number]
export type Release = {id:string;title:string;artist:string;type:MediaType;date:string;status:Status;notes:string;cover:number;views:number|null;clicks:number|null;sample:boolean}
export type Filters = {type:MediaType|'All';status:Status|'All';sort:'Date'|'Title'}
export const DEFAULT_FILTERS:Filters={type:'All',status:'All',sort:'Date'}
export const STORAGE='release-desk.v1'
export const todayISO=(d=new Date())=>new Date(d.getTime()-d.getTimezoneOffset()*60000).toISOString().slice(0,10)
export const relativeISO=(n:number,start=new Date())=>{const d=new Date(start);d.setDate(d.getDate()+n);return todayISO(d)}
export const validDate=(s:string)=>/^\d{4}-\d{2}-\d{2}$/.test(s)&&!Number.isNaN(Date.parse(s+'T12:00:00'))&&new Date(s+'T12:00:00Z').toISOString().slice(0,10)===s
export const formatDate=(s:string)=>new Intl.DateTimeFormat('en-US',{month:'short',day:'numeric',year:'numeric',timeZone:'UTC'}).format(new Date(s+'T12:00:00Z'))
export const daysUntil=(s:string,today=todayISO())=>Math.round((Date.parse(s+'T00:00:00Z')-Date.parse(today+'T00:00:00Z'))/86400000)
export const isPast=(r:Release,t=todayISO())=>r.date<t
export const isDue=(r:Release,t=todayISO())=>r.status!=='Released'&&daysUntil(r.date,t)<=7
export function demoReleases(base=new Date()):Release[]{
 const mk=(id:string,title:string,artist:string,type:MediaType,offset:number,status:Status,cover:number):Release=>({id,title,artist,type,date:relativeISO(offset,base),status,notes:'',cover,views:null,clicks:null,sample:true})
 return [mk('s1','After the Rain','Maren Solis','Song',3,'Scheduled',0),mk('s2','Last Train Home','Kaito Ren','Short film',11,'In production',1),mk('s3','Quiet Hours','Nadia Vance','Song',22,'Draft',2),mk('s4','Glass Harbor','Tomas Lind','Short film',39,'Draft',3),{...mk('s5','Copper Tape','Maren Solis','Song',-22,'Released',4),views:1240,clicks:83},{...mk('s6','Night Ferry','Kaito Ren','Short film',-47,'Released',5),views:890,clicks:49}]
}
export function validRelease(r:unknown):r is Release {
 if(!r||typeof r!=='object')return false
 const x=r as Release
 return typeof x.id==='string'&&typeof x.title==='string'&&x.title.trim().length>0&&typeof x.artist==='string'&&TYPES.includes(x.type)&&validDate(x.date)&&STATUSES.includes(x.status)&&typeof x.notes==='string'&&Number.isInteger(x.cover)&&x.cover>=0&&x.cover<6&&typeof x.sample==='boolean'&&[x.views,x.clicks].every(n=>n===null||(Number.isSafeInteger(n)&&n>=0))
}
export function loadReleases():{releases:Release[];error:string|null}{
 try{const raw=localStorage.getItem(STORAGE);if(raw===null)return{releases:demoReleases(),error:null};const parsed:unknown=JSON.parse(raw);if(!Array.isArray(parsed)||!parsed.every(validRelease))throw Error('Invalid saved data');return{releases:parsed,error:null}}
 catch{return{releases:demoReleases(),error:'Saved data could not be read. Showing example releases; changes may only last for this session.'}}
}
export function filterReleases(rows:Release[],query:string,filters:Filters,today=todayISO()){
 const q=query.trim().toLowerCase()
 const list=rows.filter(r=>(filters.type==='All'||filters.type===r.type)&&(filters.status==='All'||filters.status===r.status)&&(!q||[r.title,r.artist,r.type,r.status].some(x=>x.toLowerCase().includes(q))))
 const upcoming=list.filter(r=>!isPast(r,today)),past=list.filter(r=>isPast(r,today))
 const titleSort=(a:Release,b:Release)=>a.title.localeCompare(b.title)
 upcoming.sort(filters.sort==='Title'?titleSort:(a,b)=>a.date.localeCompare(b.date)||titleSort(a,b))
 past.sort(filters.sort==='Title'?titleSort:(a,b)=>b.date.localeCompare(a.date)||titleSort(a,b))
 return{upcoming,past}
}
export function summarize(rows:Release[],today=todayISO()){
 return {total:rows.length,upcoming:rows.filter(r=>!isPast(r,today)).length,past:rows.filter(r=>isPast(r,today)).length,due:rows.filter(r=>isDue(r,today)).sort((a,b)=>a.date.localeCompare(b.date)),status:STATUSES.map(name=>({name,count:rows.filter(r=>r.status===name).length})),manualViewRecords:rows.filter(r=>!r.sample&&r.views!==null).length,manualClickRecords:rows.filter(r=>!r.sample&&r.clicks!==null).length,manualViews:rows.filter(r=>!r.sample&&r.views!==null).reduce((s,r)=>s+(r.views??0),0),manualClicks:rows.filter(r=>!r.sample&&r.clicks!==null).reduce((s,r)=>s+(r.clicks??0),0)}
}
