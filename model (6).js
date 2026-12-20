import {changeBooking, withBookingDemo} from './booking.js';

export const categories = {
  Furniture: ['FUR','Lounge Seating','Tables','Chairs'], Production: ['PRO','Stage','Scenic Structures','Display Systems'],
  Technology: ['TEC','Lighting','Audio','Video'], Vehicle: ['VEH','Models','Transport','Show Vehicles'],
  Venue: ['VEN','Exhibition Halls','Ballrooms','Outdoor Spaces'], 'Decoration & Props': ['DEC','Props','Florals','Plinths'],
  'Logo & Brand Identity': ['LBI','Logo Systems','Brand Guidelines','Templates']
};
export const divisions = ['Set & Stage','Event Team','Visual Merchandising','RII','TTI'];
export const users = ['Master Admin','Aditya Pratama','Nadia Putri','Clara Wijaya','Rizky Ananda','Dimas Saputra'].map((fullName,i)=>({
  id:String(i),fullName,division:divisions[i-1]||'MAXIMUM Group',role:i===0?'admin':i===1?'designer':'division',
  bookingAdmin:i>0, email:i===0?'mayang@maximum.example':fullName.toLowerCase().replace(' ','.')+'@maximum.example'
}));
export const statuses = ['Pitching','Confirmed','Completed'];
export const realizations = ['Existing / Produced','Not Yet Produced','In Production'];
export const docs = ['Event Brief','Event Deck','Design Deck','Final Artwork','SketchUp Files','Production Drawings'];
export const inventoryStates = ['Available','Partially Available','In Use','Unavailable'];
export const inventory = a => a.nature!=='Physical' ? '' : a.unavailable || !a.total ? 'Unavailable' : a.available===a.total?'Available':a.available===0?'In Use':'Partially Available';
export const mayCreateProject = user => !!user;
export const may = (user,kind,action,record={}) => !!user && (user.role==='admin' || (action==='delete' ? false :
  kind==='project' ? user.role==='designer' && action!=='restore' : record.division===user.division));
const ss = 'https://images.unsplash.com/';
const photo = ids => ids.map(id=>ss+'photo-'+id+'?auto=format&fit=crop&w=950&q=82');
export const photos = [
  photo(['1567538096630-e0c55bd6374c','1503602642458-232111445657','1494438639946-1ebd1d20bf85','1538688525198-9b88f6f53126']),
  photo(['1506157786151-b8491531f063','1492684223066-81342ee5ff30','1521334884684-d80222895322']),
  photo(['1514525253161-7a46d19cd819','1516280440614-37939bbacd81','1598488035139-bdbb2231ce04']),
  photo(['1503376780353-7e6692767b70','1492144534655-ae79c964c9d7']),
  photo(['1519167758481-83f550bb49b3','1511578314322-379afb476865','1517457373958-b7bdd4587205']),
  photo(['1470229722913-7c0e2dbbafd3','1505236858219-8359eb29e329','1490312278390-ab64016e0aa9']),
  photo(['1634942537034-2531766767d1','1541701494587-cb58502866ab'])
];
const assetNames = [
  ['Forma Lounge Chair','Arc Side Table','Alto Bar Stool','Raya Modular Sofa','Studio Task Chair','Linea Bench','Nusa Cocktail Table','Cove Armchair'],
  ['Aperture Main Stage','Modular LED Portal','Horizon Scenic Wall','Nimbus Display Frame','Axis Projection Truss','Folding Presentation Deck','Lantern Entrance Arch','Halo Stage Riser'],
  ['Beam 300 Moving Head','Line Array Kit','Cinema LED Wall','Wireless Presenter Kit','Studio Audio Console','Pocket Uplight','Media Playback Rack','Optical Capture Rig'],
  ['Electric Show Coupe','Logistics Box Van','Display Scooter','Compact Utility Cart','Classic Shuttle','Showroom SUV','Cargo Sprinter','Concept Track Car'],
  ['Meridian Exhibition Hall','Grand Atrium','Parkside Pavilion','Harbour Terrace','Northpoint Ballroom','Gallery 12','Studio Courtyard','Summit Hall'],
  ['Brushed Steel Plinth','Paper Lantern Set','Orbit Sculptural Prop','Botanical Divider','Amber Table Centrepiece','Satin Display Cylinder','Mirror Column','Fabric Canopy'],
  ['MAXIMUM Brand Kit','Meridian Wordmark','Forma Presentation Kit','Raya Signage System','Alto Brand Guidelines','Crossfade Motion Mark','Orbit Event Lockup','Horizon Partner Marks']
];
const projectNames = ['Nusantara Design Week','Velocity Electric Launch','Meridian Partner Summit','Orbit Immersive Showcase','Forma Retail Experience','Horizon Creative Forum','Raya Awards Night','Altura Technology Expo','Crossfade Festival','Nocturne Gallery Opening','Lumen Brand Pavilion','Archipelago Media Preview'];
const date = (i,year=2026)=>new Date(Date.UTC(year,8,i+1,10)).toISOString();
export function seed() {
  const assets = Object.keys(categories).flatMap((category,c)=>assetNames[c].map((name,i)=>{
    const digital=c===6 || i===6 || (c===1 && i===1);
    return {id:'a'+c+'-'+i,code:categories[category][0]+'-'+String(i+1).padStart(3,'0'),name,category,subcategory:categories[category][1+i%3],
      division:divisions[(i+c)%5],nature:digital?'Digital':'Physical',total:digital?undefined:8+i*2,available:digital?undefined:[8+i*2,4,0][i%3],unavailable:i===7,
      realization:c===1?realizations[i%3]:'',images:[photos[c][i%photos[c].length],...(i%3===0?[photos[c][(i+1)%photos[c].length]]:[])],cover:0,
      dimensions:i%2===0?'120 x 60 x 85 cm':'',material:['Powder-coated steel','Aluminium','Oak veneer','Textured polymer'][i%4],
      specs:i%3===0?'Modular components with a protective transport case.':'',
      description:name+' is part of the '+category.toLowerCase()+' collection for show environments, exhibits and studio projects.',
      keywords:['event', ['modular','exhibition','studio','lighting'][i%4]],format:digital?'SKP, PNG':'',link:i%3===0?'https://drive.google.com/drive/':'',
      createdAt:date(i+c*2),updatedAt:date(i+c*2),archivedAt:null};
  }));
  const projects = projectNames.map((name,i)=>({id:'p'+i,code:'PRJ-2026-'+String(i+1).padStart(3,'0'),name,status:statuses[i%3],
    client:['Nusantara Studio','Velocity Motors','Meridian Collective','Orbit Media'][i%4],venue:['Jakarta Convention Hall','The Meridian Atrium','Northpoint Ballroom'][i%3],
    eventDate:'2026-'+String(1+i).padStart(2,'0')+'-19',description:'Concept design and event delivery for '+name+', including scenic production, lighting and the guest journey.',
    keywords:[['Exhibition','Launch','Conference'][i%3],'Jakarta'],pic:users[1+i%5].fullName,images:[photos[1][i%3],photos[4][i%3]],cover:0,
    documents:i%2===0?{'Event Brief':'https://drive.google.com/drive/','Design Deck':'https://drive.google.com/drive/'}:{},
    custom:i%3===0?[{id:'custom-'+i,name:'Bespoke entrance backdrop',category:'Production',description:'Client-specific scenic backdrop.',images:[]}]:[],
    createdAt:date(i+10),updatedAt:date(i+10),archivedAt:null}));
  return {assets,projects,relations:projects.flatMap((p,i)=>[assets[(i%4)*8+i%8].id,assets[8].id,assets[16+i%8].id].filter((id,index,all)=>all.indexOf(id)===index).map(assetId=>({projectId:p.id,assetId}))),
    subcategories:Object.entries(categories).flatMap(([category,[, ...names]])=>names.map(name=>({id:category+'-'+name,category,name,createdAt:date(0)}))),
    counters:Object.fromEntries([...Object.values(categories).map(([key])=>[key,8]),['PRJ-2026',projects.length]])};
}
export function change(db,user,kind,action,input={}) {
  if(kind==='booking') return changeBooking(db,user,action,input);
  const next=structuredClone(db), collection=kind==='asset'?next.assets:next.projects;
  const index=collection.findIndex(x=>x.id===input.id), old=collection[index];
  const now=new Date().toISOString();
  if ((action!=='save' && !old) || (input.id && !old)) throw Error('Record not found');
  if (!(kind==='project' && action==='save' && !old ? mayCreateProject(user) : may(user,kind,action,old||input)) || (kind==='asset' && action==='save' && !may(user,kind,action,input))) throw Error('You do not have permission for this action');
  if (action==='delete') {
    collection.splice(index,1);
    next.relations=next.relations.filter(row=>row[kind+'Id']!==old.id);
    return {next};
  }
  if (action==='archive'||action==='restore') {
    collection[index]={...old,archivedAt:action==='archive'?now:null,updatedAt:now};
    return {next,id:old.id};
  }
  if(action!=='save') throw Error('Unknown action');
  const {linked=[],...record}=input;
  record.name=record.name?.trim();
  if(!record.name) throw Error('Enter a name');
  if(kind==='asset') {
    if(!categories[record.category]||!divisions.includes(record.division)||!record.subcategory?.trim()||!['Physical','Digital'].includes(record.nature)||!record.images?.length) throw Error('Complete the required asset fields');
    if(record.category==='Production'&&!realizations.includes(record.realization)) throw Error('Select a realization status');
    if(record.category!=='Production') record.realization='';
    if(record.nature==='Physical') {
      if(![record.total,record.available].every(Number.isInteger)||record.total<0||record.available<0||record.available>record.total) throw Error('Available quantity must be between zero and total quantity');
    } else { delete record.total; delete record.available; delete record.unavailable; }
    record.subcategory=record.subcategory.trim();
    const existing=next.subcategories.find(x=>x.category===record.category&&x.name.toLowerCase()===record.subcategory.toLowerCase());
    if(existing) record.subcategory=existing.name;
    else next.subcategories.push({id:crypto.randomUUID(),category:record.category,name:record.subcategory,createdAt:now});
  } else {
    if(!statuses.includes(record.status)) throw Error('Select a project status');
    if(record.custom?.some(x=>!x.name?.trim())) throw Error('Enter a name for every custom asset');
  }
  const prefix=kind==='asset'?categories[record.category][0]:'PRJ-'+now.slice(0,4);
  if(!old) next.counters[prefix]=(next.counters[prefix]||0)+1;
  const saved={...record,id:old?.id||crypto.randomUUID(),code:old?.code||prefix+'-'+String(next.counters[prefix]).padStart(3,'0'),createdAt:old?.createdAt||now,updatedAt:now,archivedAt:old?.archivedAt||null};
  if(old) collection[index]=saved; else collection.push(saved);
  if(kind==='project') {
    next.relations=next.relations.filter(x=>x.projectId!==saved.id);
    next.relations.push(...[...new Set(linked)].filter(id=>next.assets.some(x=>x.id===id)).map(assetId=>({projectId:saved.id,assetId})));
  }
  return {next,id:saved.id};
}
export const searchFields = (x,kind) => kind==='asset'?[x.name,x.code,x.category,x.subcategory,x.description,...x.keywords,x.division]:[x.name,x.code,x.client,x.venue,...x.keywords,x.description,x.status];
export function score(x,kind,query) {
  const terms=query.toLocaleLowerCase().trim().split(/\s+/).filter(Boolean);
  const fields=searchFields(x,kind).map(s=>(s||'').toLocaleLowerCase());
  const scores=terms.map(term=>fields.reduce((acc,s,index)=>Math.max(acc,s===term?12:s.includes(term)?(index<2?6:2):0),0));
  return scores.some(n=>!n)?0:1+scores.reduce((a,b)=>a+b,0);
}
export function compare(a,b,sort) {
  switch(sort) {
    case 'Name A-Z': return a.name.localeCompare(b.name);
    case 'Name Z-A': return b.name.localeCompare(a.name);
    case 'Category': return (a.category||'').localeCompare(b.category||'');
    case 'Last Updated': return b.updatedAt.localeCompare(a.updatedAt);
    case 'Availability': return (a.nature==='Physical'?inventoryStates.indexOf(inventory(a)):4)-(b.nature==='Physical'?inventoryStates.indexOf(inventory(b)):4);
    case 'Quantity': return (b.total??-1)-(a.total??-1);
    case 'Project Date': return (b.eventDate||'').localeCompare(a.eventDate||'');
    default: return b.createdAt.localeCompare(a.createdAt);
  }
}
export function database() {
  return new Promise((resolve,reject)=>{
    const request=indexedDB.open('mxm-one',1);
    request.onupgradeneeded=()=>request.result.createObjectStore('workspace');
    request.onsuccess=()=>resolve(request.result);
    request.onerror=()=>reject(request.error);
  });
}
export function readStore(connection) {
  return new Promise((resolve,reject)=>{
    const tx=connection.transaction('workspace','readwrite'), store=tx.objectStore('workspace');
    const request=store.get('records');
    let records;
    request.onsuccess=()=>{
      records=withBookingDemo(request.result||seed());
      if(records!==request.result) store.put(records,'records');
    };
    tx.oncomplete=()=>resolve(records);
    tx.onerror=()=>reject(tx.error);
    tx.onabort=()=>reject(tx.error||Error('Could not open the workspace storage'));
  });
}
export function writeStore(connection,user,kind,action,input) {
  return new Promise((resolve,reject)=>{
    const tx=connection.transaction('workspace','readwrite'), store=tx.objectStore('workspace');
    const request=store.get('records');
    let result;
    request.onsuccess=()=>{
      try { result=change(withBookingDemo(request.result||seed()),user,kind,action,input); store.put(result.next,'records'); }
      catch(error) { reject(error); tx.abort(); }
    };
    tx.oncomplete=()=>resolve(result);
    tx.onerror=()=>reject(tx.error);
    tx.onabort=()=>reject(tx.error||Error('The change could not be saved'));
  });
}
