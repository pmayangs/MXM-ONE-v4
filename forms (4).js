import {categories, divisions, statuses, realizations, docs, inventory, may} from './model.js';
import {e,icon,field,select,btn,navBtn,image,header} from './ui.js';
const blankAsset={name:'',category:'Furniture',subcategory:'',nature:'Digital',division:'Set & Stage',images:[],cover:0,keywords:[]};
const blankProject={name:'',status:'Pitching',images:[],cover:0,keywords:[],documents:{},custom:[],linked:[]};
export const draftFor=(kind,record,user,db)=>record?{...structuredClone(record),...(kind==='project'?{linked:db.relations.filter(r=>r.projectId===record.id).map(r=>r.assetId)}:{})}:kind==='asset'?{...structuredClone(blankAsset),division:user.role==='admin'?divisions[0]:user.division}:structuredClone(blankProject);
export function imageEditor(items,cover,t,target) {
  return '<div class="upload"><label class="drop-zone">'+icon('image',24)+'<strong>'+e(t('Add images'))+'</strong><small>JPG, JPEG, PNG</small><input type="file" accept=".jpg,.jpeg,.png,image/jpeg,image/png" multiple data-upload="'+target+'"></label><div class="upload-items">'+items.map((src,i)=>'<div class="upload-tile">'+image(src)+(i===cover?'<span class="badge">'+e(t('Cover'))+'</span>':'')+'<div class="tile-actions">'+[['cover','Set cover','image'],['earlier','Move earlier','left'],['later','Move later','right'],['remove','Remove','close']].filter(([k])=>k==='cover'?i!==cover:k==='earlier'?i>0:k==='later'?i+1<items.length:true).map(([a,label,ic])=>'<button class="icon-btn" type="button" data-action="image-'+a+'" data-target="'+target+'" data-index="'+i+'" title="'+e(t(label))+'" aria-label="'+e(t(label))+'">'+icon(ic,15)+'</button>').join('')+'</div></div>').join('')+'</div></div>';
}
const section=(label,body,t)=>'<section class="form-section card"><h2>'+e(t(label))+'</h2>'+body+'</section>';
export function formPage(kind,d,user,db,t) {
 if(!may(user,kind,'save',d)) return header('You do not have permission for this action','',t);
 const asset=kind==='asset';
 let body=field('name',asset?'Asset Name':'Project Name',d.name,t,{required:true});
 if(asset){
   const subcats=db.subcategories.filter(x=>x.category===d.category).map(x=>x.name);
   body+='<div class="fields">'+select('category','Category',Object.keys(categories),d.category,t)+
     '<div>'+field('subcategory','Subcategory',d.subcategory,t,{required:true,extra:'list="subcategories" autocomplete="off"'})+
     '<datalist id="subcategories">'+subcats.map(s=>'<option value="'+e(s)+'"></option>').join('')+'</datalist>'+btn('Add New Subcategory','new-subcategory',t,'plus','mini')+'</div>'+
     (user.role==='admin'?select('division','Source Division',divisions,d.division,t):field('division','Source Division',user.division,t,{extra:'readonly'}))+
     select('nature','Asset Nature',['Digital','Physical'],d.nature,t)+
     (d.category==='Production'?select('realization','Realization Status',[['','Choose an option'],...realizations],d.realization,t,'required'):'')+'</div>';
 } else {
   body+='<div class="fields">'+select('status','Project Status',statuses,d.status,t)+field('client','Client / Brand',d.client,t)+field('venue','Venue',d.venue,t)+field('eventDate','Event Date',d.eventDate,t,{type:'date'})+field('pic','Project PIC',d.pic,t)+'</div>';
 }
 body+=field('description','Description',d.description,t,{multi:true})+field('keywords','Keywords',d.keywords.join(', '),t);
 let sections=section('Overview',body,t)+section(asset?'Preview Images':'Project Gallery',imageEditor(d.images,d.cover,t,'main'),t);
 if(asset){
   sections+=section('Specifications','<div class="fields">'+field('dimensions','Dimensions',d.dimensions,t)+field('material','Material',d.material,t)+field('format','File Format',d.format,t)+'</div>'+field('specs','Technical Specifications',d.specs,t,{multi:true}),t);
   sections+=section('Availability & Files',(d.nature==='Physical'?'<div class="fields">'+field('total','Total Quantity',d.total,t,{type:'number',required:true,extra:'min="0" step="1"'})+field('available','Available Quantity',d.available,t,{type:'number',required:true,extra:'min="0" step="1"'})+'</div><label class="check"><input type="checkbox" name="unavailable" '+(d.unavailable?'checked':'')+'>'+e(t('Temporarily unavailable'))+'</label><p class="muted" id="inventory-preview">'+inventorySummary(d,t)+'</p>':'')+field('link','Google Drive Link',d.link,t),t);
 } else {
   sections+=section('Project Documents','<div class="fields">'+docs.map((label,i)=>field('doc-'+i,label,d.documents[label],t)).join('')+'</div>',t);
   sections+=section('Assets Used',field('assetFind','Search assets…',d.assetFind,t,{extra:'autocomplete="off"'})+'<div id="link-picker">'+assetPicker(d,db,t)+'</div>',t);
   sections+=section('Custom Project Assets',d.custom.map((x,i)=>'<article class="custom"><div class="row spread"><h3>'+e(x.name||t('Custom Project Assets'))+'</h3><button type="button" class="icon-btn" data-action="remove-custom" data-index="'+i+'" aria-label="'+e(t('Remove'))+'">'+icon('close')+'</button></div><div class="fields">'+[['name','Asset Name'],['category','Category'],['description','Description'],['dimensions','Dimensions'],['specs','Technical Specifications'],['format','File Format'],['link','Google Drive Link']].map(([key,label])=>field('custom-'+i+'-'+key,label,x[key],t,{required:key==='name'})).join('')+'</div>'+imageEditor(x.images,x.cover,t,String(i))+'</article>').join('')+btn('Add custom asset','add-custom',t,'plus'),t);
 }
 return (d.id?'':header(asset?'Add New Asset':'Add New Project','',t))+'<form id="record-form" data-kind="'+kind+'">'+sections+'<p class="error" id="form-error" role="alert"></p><div class="form-actions">'+(d.id?btn('Cancel','cancel-edit',t):navBtn('Cancel',asset?'#/assets':'#/projects',t))+'<button type="submit" class="btn primary">'+e(t(d.id?'Save changes':'Publish'))+'</button></div></form>';
}
export const inventorySummary=(d,t)=>Number.isInteger(d.total)&&Number.isInteger(d.available)&&d.available<=d.total&&d.available>=0?e(t('Unavailable Quantity'))+' · '+(d.total-d.available)+' — '+e(t(inventory(d))):'';
export function assetPicker(d,db,t){
  const terms=(d.assetFind||'').toLowerCase().trim();
  return '<div class="picker">'+db.assets.filter(x=>d.linked.includes(x.id)||(!x.archivedAt&&[x.name,x.code,x.category].join(' ').toLowerCase().includes(terms))).map(x=>'<label class="check"><input type="checkbox" name="linked" value="'+e(x.id)+'" '+(d.linked.includes(x.id)?'checked':'')+'><span><strong>'+e(x.name)+'</strong><small>'+e(x.code)+'</small></span></label>').join('')+'</div>';
}
export function syncDraft(form,d) {
 const data=new FormData(form);
 const keys=['name','category','subcategory','division','nature','realization','dimensions','material','format','specs','link','status','client','venue','pic','eventDate','description','assetFind'];
 for(const key of keys) if(data.has(key)) d[key]=data.get(key);
 d.keywords=String(data.get('keywords')||'').split(',').map(s=>s.trim()).filter(Boolean);
 for(const key of ['total','available']) if(data.has(key)) d[key]=data.get(key)===''?NaN:Number(data.get(key));
 if(d.nature==='Physical') d.unavailable=data.has('unavailable');
 if(d.documents) docs.forEach((label,i)=>{d.documents[label]=String(data.get('doc-'+i)||'');});
 for(const [i,x] of (d.custom||[]).entries()) for(const key of ['name','category','description','dimensions','specs','format','link']) x[key]=String(data.get('custom-'+i+'-'+key)||'');
}
export async function loadImages(files) {
  if([...files].some(file=>!['image/jpeg','image/png'].includes(file.type)&&!/\.(jpe?g|png)$/i.test(file.name))) throw Error('Use JPG or PNG images');
  return Promise.all([...files].map(async file=>{
    const bitmap=await createImageBitmap(file);
    const ratio=Math.min(1,1400/Math.max(bitmap.width,bitmap.height));
    const canvas=document.createElement('canvas');
    canvas.width=Math.max(1,Math.round(bitmap.width*ratio));canvas.height=Math.max(1,Math.round(bitmap.height*ratio));
    canvas.getContext('2d').drawImage(bitmap,0,0,canvas.width,canvas.height);bitmap.close();
    return canvas.toDataURL('image/webp',.87);
  }));
}
