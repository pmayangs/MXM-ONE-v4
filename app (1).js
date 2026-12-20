import {users, may, database, readStore, writeStore} from './model.js';
import {e,icon,translate,logo,brand,avatar,btn,empty,header} from './ui.js';
import {dashboard,browse,detail,account,searchForm} from './views.js';
import {draftFor,formPage,syncDraft,loadImages,inventorySummary,assetPicker} from './forms.js';
import {libraryUrl, bookingNotices} from './booking.js';
import {bookingPage, newBooking, readBookingForm, bookingItem, bookingPayload, bookingAssetLabel, pickBookingDate, slideMonth} from './booking-view.js';
const root=document.querySelector('#root'), dialog=document.querySelector('#dialog'), toast=document.querySelector('#toast');
const nav=[['Dashboard','dashboard','home'],['Asset Library','assets','layers'],['Project Archive','projects','folder'],['Asset Booking','booking','box'],['Add New Asset','asset/new','plus'],['Add New Project','project/new','plus'],['My Account','account','user'],['Settings','settings','settings']];
let lang=localStorage.getItem('mxm-lang')||'en', user=users.find(x=>x.id===localStorage.getItem('mxm-user'));
const compactLayout=matchMedia('(max-width: 900px)');
let mobileNavOpen=false;
let collapsed=localStorage.getItem('mxm-collapsed')==='true', view=localStorage.getItem('mxm-view')||'grid';
let db,connection,routeKey='',filters={},draft=null,galleryIndex=0,timer,draftKey='',uploading=false, bookingDraft;
const t=k=>translate(lang,k);
const loc=()=>{
 const [path,search='']=location.hash.replace(/^#\/?/,'').split('?');
 const [page='dashboard',id]=path.split('/');
 return {page:page||'dashboard',id,query:new URLSearchParams(search)};
};
function notify(message,isError=false) {
 clearTimeout(timer);
 toast.innerHTML='<div class="notification '+(isError?'error':'')+'">'+e(t(message))+'</div>';
 timer=setTimeout(()=>toast.innerHTML='',4300);
}
const language=()=>'<button type="button" class="icon-btn lang" data-action="language" aria-label="'+e(t('Language'))+'">'+icon('globe',17)+'<strong>'+lang.toUpperCase()+'</strong></button>';
function accountButtons(){
 return users.map(x=>'<button type="button" class="account-option" data-action="sign-in" data-user="'+x.id+'">'+avatar(x)+'<span><strong>'+e(x.fullName)+'</strong><small>'+e(x.division)+'</small></span>'+(x.id===user?.id?'<span aria-hidden="true">✓</span>':'')+'</button>').join('');
}
function login(){
 return '<div class="login"><section class="login-brand"><div class="login-head">'+logo+'</div><div class="login-copy"><div class="eyebrow">'+e(t('Internal workspace'))+'</div><h1>MXM<br>ONE<span>.</span></h1><p>'+e(t('Digital asset and project management'))+'</p></div><div class="hero-art" aria-hidden="true"><div class="orbit"></div><div class="sculpture">'+Array.from({length:9},(_,i)=>[0,1,2,4,5,6,8].includes(i)?'<i></i>':'<b></b>').join('')+'</div></div><div class="maximum">'+brand+'<span><strong>MAXIMUM</strong><small>THE ULTIMATE</small></span></div></section><section class="login-controls"><div class="login-lang">'+language()+'</div><div class="login-panel"><h2>'+e(t('Choose a demo account'))+'</h2><button type="button" class="btn primary login-primary" data-action="sign-in" data-user="0">'+e(t('Continue as Master Admin'))+'</button><div class="accounts">'+accountButtons()+'</div></div></section></div>';
}
function shell(page,id,body){
 const {query}=loc();
 const nature=query.get('nature');
 const notices=bookingNotices(db,user), unread=notices.filter(notice=>notice.unread).length;
 const bell='<details class="notification-bell"><summary class="icon-btn" aria-label="'+e(t('Notifications'))+'">'+icon('bell')+(unread?'<b>'+unread+'</b>':'')+'</summary><div class="notification-popover card">'+(notices.length?notices.map(notice=>'<button type="button" class="notice-link '+(notice.unread?'unread':'')+'" data-action="open-notice" data-id="'+e(notice.id)+'"><strong>'+e(t(notice.message))+'</strong><small>'+e(bookingAssetLabel(db.assets.find(asset=>asset.id===notice.item.assetId),notice.item)+(notice.id.endsWith(':sent')?' · '+t(notice.item.status==='Reserved'?'Awaiting approval':notice.item.status):''))+'</small></button>').join(''):'<p>'+e(t('No notifications yet'))+'</p>')+'</div></details>';
 const libraryTree=[['','All Assets'],['Physical','Physical Assets'],['Digital','Digital Assets']].map(([type,label])=>'<a href="'+(type?libraryUrl({nature:type}):'#/assets')+'" '+(page==='assets'&&(nature||'')===type?'aria-current="page"':'')+'>'+e(t(label))+'</a>').join('');
 function navItems(start,end){return nav.slice(start,end).map(([title,path,ic])=>{
   const active=path===(id==='new'?page+'/new':page)||page==='asset'&&id!=='new'&&path==='assets'||page==='project'&&id!=='new'&&path==='projects';
   if(path==='assets') return '<details class="nav-library" '+(active?'open':'')+'><summary class="nav-link '+(active?'active':'')+'" title="'+e(t(title))+'">'+icon(ic,18)+'<span>'+e(t(title))+'</span>'+icon('chevron',14)+'</summary><div class="nav-tree">'+libraryTree+'</div></details>';
   return '<a href="#/'+path+'" class="nav-link '+(active?'active':'')+'" title="'+e(t(title))+'" '+(active?'aria-current="page"':'')+'>'+icon(ic,18)+'<span>'+e(t(title))+'</span></a>';
 }).join('');}
 return '<div class="app '+(collapsed?'collapsed':'')+(mobileNavOpen?' mobile-nav-open':'')+'"><button class="nav-backdrop" type="button" data-action="close-sidebar" tabindex="-1" aria-label="'+e(t('Close menu'))+'"></button><aside class="sidebar" id="workspace-sidebar"><a class="sidebar-brand" href="#/dashboard">'+logo+'</a><nav><div class="nav-group"><p>'+e(t('Workspace'))+'</p>'+navItems(0,4)+'</div><div class="nav-group"><p>'+e(t('Management'))+'</p>'+navItems(4,6)+'</div><div class="nav-group"><p>'+e(t('Account'))+'</p>'+navItems(6,8)+'</div></nav><a class="sidebar-footer" href="#/dashboard">'+brand+'<span><strong>MAXIMUM</strong><small>THE ULTIMATE</small></span></a></aside><div class="workspace"><header class="topbar"><div class="row"><button type="button" class="icon-btn sidebar-toggle" data-action="sidebar" aria-controls="workspace-sidebar" aria-expanded="'+(compactLayout.matches?mobileNavOpen:!collapsed)+'" title="'+e(t((compactLayout.matches?!mobileNavOpen:collapsed)?'Expand sidebar':'Collapse sidebar'))+'" aria-label="'+e(t((compactLayout.matches?!mobileNavOpen:collapsed)?'Expand sidebar':'Collapse sidebar'))+'">'+icon('menu')+'</button><span class="top-label">MXM ONE <b>/</b> '+e(t(nav.find(([,p])=>p===(id==='new'?page+'/new':page))?.[0]||(page==='search'?'Search Results':page==='asset'?'Asset Library':'Project Archive')))+'</span></div><div class="header-tools">'+searchForm('',t,'header-search')+language()+bell+'<details class="profile"><summary aria-label="'+e(t('Profile'))+'">'+avatar(user)+'<span>'+e(user.fullName)+'</span>'+icon('chevron',14)+'</summary><div class="profile-menu card"><div class="profile-info">'+avatar(user)+'<span><strong>'+e(user.fullName)+'</strong><small>'+e(user.division)+'</small><small>'+e(user.email)+'</small></span></div><h3>'+e(t('Switch account'))+'</h3>'+accountButtons()+'<div class="profile-actions"><a href="#/account" class="btn">'+e(t('My Account'))+'</a>'+btn('Sign out','sign-out',t)+'</div></div></details></div></header><main id="main">'+body+'</main></div></div>';
}
function render(){
 document.documentElement.lang=lang;
 if(!db){root.innerHTML='<div class="skeleton" aria-label="'+e(t('Loading'))+'"></div>';return;}
 root.setAttribute('aria-busy','false');
 if(!user){root.innerHTML=login();return;}
 const {page,id,query}=loc(), nextRoute=page+'/'+(id||'')+'?'+query;
 if(routeKey!==nextRoute){
   routeKey=nextRoute; mobileNavOpen=false; galleryIndex=0; draft=null;draftKey='';filters=Object.fromEntries(['category','nature','division'].map(key=>[key,query.get(key)||'']));
   bookingDraft=page==='booking'?newBooking(query.get('asset')||''):null;
   window.scrollTo(0,0);
 }
 let body='';
 if(page==='asset'||page==='project'){
   const records=page==='asset'?db.assets:db.projects;
   if(id==='new'){
     if(draftKey!=='new'){draft=draftFor(page,null,user,db);draftKey='new';}
     body=formPage(page,draft,user,db,t);
   } else{
     const record=records.find(x=>x.id===id);
     body=record?detail(record,page,user,db,t,lang,galleryIndex,draft?formPage(page,draft,user,db,t):''):empty('Record not found','',t);
   }
 } else if(['assets','projects','search'].includes(page)){
   const scope=query.get('scope')||'All';
   body=browse(db,user,page,filters,query.get('q')||'',scope,view,t);
 } else if(page==='booking') body=bookingPage(db,user,bookingDraft,t,query.get('tab')||'new',query.get('item')||'');
 else if(page==='account') body=account(user,t);
 else if(page==='settings') body=header('Settings','',t)+'<section class="card panel"><h2>'+e(t('Language'))+'</h2><div class="row">'+['en','id'].map(x=>'<button data-action="set-language" data-lang="'+x+'" class="btn '+(lang===x?'selected':'')+'">'+e(t(x==='en'?'English':'Bahasa Indonesia'))+'</button>').join('')+'</div></section>';
 else body=dashboard(db,user,t);
 root.innerHTML=shell(page,id,body);
 const target=page==='booking'&&query.get('item')?document.getElementById('booking-line-'+query.get('item')):null;
 if(target){target.focus({preventScroll:true});target.scrollIntoView({block:'nearest'});}
}
function renderFocused(name,start,end) {
 render();
 const next=root.querySelector('[name="'+CSS.escape(name)+'"]');
 if(next){next.focus();if(start!==null&&typeof next.setSelectionRange==='function')next.setSelectionRange(start,end);}
}
const persistAccount=(next)=>{user=next;draft=null;draftKey='';if(next)localStorage.setItem('mxm-user',next.id);else localStorage.removeItem('mxm-user');location.hash='#/dashboard';render();};
function setLanguage(next){const form=document.querySelector('#record-form');if(form&&draft)syncDraft(form,draft);lang=next;localStorage.setItem('mxm-lang',lang);render();}
async function commit(kind,action,input){
 const result=await writeStore(connection,user,kind,action,input);db=result.next;return result;
}
function confirmAction(action,kind,id) {
 const label=action==='delete'?'Delete permanently':'Archive';
 dialog.innerHTML='<form method="dialog"><h2>'+e(t(label))+'</h2><p>'+e(t(action==='delete'?'This action permanently removes the record and its links.':'This record will be hidden from the default view.'))+'</p><div class="row"><button class="btn" value="cancel">'+e(t('Cancel'))+'</button><button class="btn '+(action==='delete'?'danger':'primary')+'" value="confirm">'+e(t(label))+'</button></div></form>';
 dialog.returnValue='';
 dialog.addEventListener('close',async()=>{
   if(dialog.returnValue!=='confirm')return;
   try{
     await commit(kind,action,{id});
     if(action==='delete')location.hash=kind==='asset'?'#/assets':'#/projects';
     render();notify(action==='delete'?'Record deleted':'Record archived');
   }catch(error){notify(error.message,true);}
 },{once:true});
 dialog.showModal();
}
root.addEventListener('click',async event=>{
 const control=event.target.closest('[data-action]');
 if(!control){
   if(mobileNavOpen&&event.target.closest('.sidebar a')){mobileNavOpen=false;root.querySelector('.app')?.classList.remove('mobile-nav-open');root.querySelector('.sidebar-toggle')?.setAttribute('aria-expanded','false');}
   return;
 }
 const {action}=control.dataset,{page,id,query}=loc();
 const form=document.querySelector('#record-form');
 if(form&&draft)syncDraft(form,draft);
 if(action==='sign-in'){persistAccount(users.find(x=>x.id===control.dataset.user));return;}
 if(action==='sign-out'){persistAccount(null);return;}
 if(action==='language'||action==='set-language'){setLanguage(control.dataset.lang||(lang==='en'?'id':'en'));return;}
 if(action==='sidebar'||action==='close-sidebar'){
   if(compactLayout.matches){
     mobileNavOpen=action==='sidebar'&&!mobileNavOpen;
     root.querySelector('.app')?.classList.toggle('mobile-nav-open',mobileNavOpen);
     root.querySelector('.sidebar-toggle')?.setAttribute('aria-expanded',String(mobileNavOpen));
     if(mobileNavOpen)root.querySelector('.sidebar-brand')?.focus();
     else root.querySelector('.sidebar-toggle')?.focus();
   }else{collapsed=!collapsed;localStorage.setItem('mxm-collapsed',String(collapsed));render();}
   return;
 }
 if(action==='view'){view=control.dataset.view;localStorage.setItem('mxm-view',view);render();return;}
 if(action==='clear-filters'){filters=page==='assets'&&query.get('division')?{division:query.get('division')}:{};render();return;}
 if(action==='open-notice'){
   const notice=bookingNotices(db,user).find(record=>record.id===control.dataset.id);
   if(!notice)return;
   try{await commit('booking','read',{id:notice.id});
     location.hash='#/booking?'+new URLSearchParams({tab:notice.tab,item:notice.item.id});render();
   }catch(error){notify(error.message,true);}return;
 }
 if(action.startsWith('booking-')&&bookingDraft){
   const form=root.querySelector('#booking-form');
   if(form)readBookingForm(form,bookingDraft);
   const index=Number(control.dataset.index), item=bookingDraft.items[index];
   if(action==='booking-add')bookingDraft.items.push(bookingItem());
   if(action==='booking-remove')bookingDraft.items.splice(index,1);
   if(action==='booking-date')pickBookingDate(item,control.dataset.date);
   if(['booking-prev','booking-next'].includes(action))item.month=slideMonth(item.month,action==='booking-prev'?-1:1);
   if(['booking-approve','booking-decline'].includes(action)){
     control.disabled=true;
     try{await commit('booking',action.slice(8),{id:control.dataset.id});notify(action==='booking-approve'?'Booking approved':'Booking declined');}
     catch(error){notify(error.message,true);}
   }
   render();
   if(action==='booking-date')root.querySelector('[data-action="booking-date"][data-index="'+index+'"][data-date="'+control.dataset.date+'"]')?.focus();
   return;
 }
 if(action==='scope'){query.set('scope',control.dataset.scope);location.hash='#/search?'+query;return;}
 const record=(page==='asset'?db.assets:db.projects).find(x=>x.id===id);
 if(action==='edit'&&record&&may(user,page,'save',record)){draft=draftFor(page,record,user,db);draftKey=id;render();return;}
 if(action==='cancel-edit'){draft=null;draftKey='';render();return;}
 if(['archive','delete','restore'].includes(action)&&record){
   if(!may(user,page,action,record)){notify('You do not have permission for this action',true);return;}
   if(action==='restore'){try{await commit(page,action,{id});render();notify('Record restored');}catch(error){notify(error.message,true);}}else confirmAction(action,page,id);
   return;
 }
 if(action.startsWith('gallery-')&&record?.images.length){
   const length=record.images.length;
   galleryIndex=action==='gallery-index'?Number(control.dataset.index):(galleryIndex+(action==='gallery-next'?1:-1)+length)%length;render();return;
 }
 if(!draft)return;
 if(action==='new-subcategory'){
   const input=form.elements.subcategory;input.value='';input.placeholder=t('New subcategory');input.focus();draft.subcategory='';return;
 }
 if(action==='add-custom'){draft.custom.push({id:crypto.randomUUID(),name:'',images:[],cover:0});render();return;}
 if(action==='remove-custom'){draft.custom.splice(Number(control.dataset.index),1);render();return;}
 if(action.startsWith('image-')){
   const target=control.dataset.target==='main'?draft:draft.custom[Number(control.dataset.target)];
   const i=Number(control.dataset.index),cover=target.images[target.cover];
   if(action==='image-cover')target.cover=i;
   else{
     if(action==='image-remove')target.images.splice(i,1);
     else{const j=i+(action==='image-earlier'?-1:1);[target.images[i],target.images[j]]=[target.images[j],target.images[i]];}
     target.cover=Math.max(0,target.images.indexOf(cover));
   }
   render();
 }
});
root.addEventListener('input',event=>{
 const input=event.target;
 if(input.closest('[data-local]')){filters.local=input.value;renderFocused(input.name,input.selectionStart,input.selectionEnd);}
 if(input.closest('#filters')&&input.name==='keywords'){filters.keywords=input.value;renderFocused(input.name,input.selectionStart,input.selectionEnd);}
 const form=input.closest('#record-form');
 if(form&&draft){
   if(input.name==='assetFind'){draft.assetFind=input.value;root.querySelector('#link-picker').innerHTML=assetPicker(draft,db,t);}
   if(['total','available'].includes(input.name)){syncDraft(form,draft);root.querySelector('#inventory-preview').innerHTML=inventorySummary(draft,t);}
 }
});
root.addEventListener('change',async event=>{
 const input=event.target;
 if(bookingDraft&&input.closest('#booking-form')){
   readBookingForm(input.form,bookingDraft);
   if(/^(assetId|startTime|endTime)-/.test(input.name))renderFocused(input.name,null,null);
   return;
 }
 if(input.closest('#filters')||input.name==='sort'){
   filters[input.name]=input.type==='checkbox'?input.checked:input.value;
   if(input.name==='category')filters.subcategory='';
   renderFocused(input.name,null,null);return;
 }
 const form=input.closest('#record-form');
 if(!form||!draft)return;
 syncDraft(form,draft);
 if(input.name==='linked'){draft.linked=input.checked?[...new Set([...draft.linked,input.value])]:draft.linked.filter(id=>id!==input.value);return;}
 if(['category','nature','unavailable'].includes(input.name)){
   if(input.name==='category'){draft.subcategory='';draft.realization='';}
   render();return;
 }
 if(input.dataset.upload&&input.files.length){
   const activeDraft=draft, target=input.dataset.upload==='main'?draft:draft.custom[Number(input.dataset.upload)];
   uploading=true;
   try{const images=await loadImages(input.files);if(draft===activeDraft){target.images.push(...images);render();}}
   catch(error){notify(error.message,true);}
   finally{uploading=false;}
 }
});
root.addEventListener('submit',async event=>{
 const form=event.target;event.preventDefault();
 if(form.matches('[data-global]')){
   const query=new FormData(form).get('q').trim();
   if(query)location.hash='#/search?'+new URLSearchParams({q:query});
   return;
 }
 if(form.id==='booking-form'){
   readBookingForm(form,bookingDraft);
   const submit=form.querySelector('[type=submit]');submit.disabled=true;
   try{
     await commit('booking','submit',bookingPayload(bookingDraft));
     location.hash='#/booking?tab=requests';
     render();notify('Booking request submitted');
   }catch(error){form.querySelector('#booking-error').textContent=t(error.message);submit.disabled=false;}
   return;
 }
 if(form.id!=='record-form'||!draft||uploading)return;
 syncDraft(form,draft);
 const kind=form.dataset.kind, existing=!!draft.id, submit=form.querySelector('[type=submit]');
 submit.disabled=true;
 try{
   const result=await commit(kind,'save',draft);draft=null;draftKey='';
   location.hash='#/'+kind+'/'+result.id;render();
   notify(existing?'Changes saved':kind==='asset'?'Asset published successfully':'Project added successfully');
 }catch(error){form.querySelector('#form-error').textContent=t(error.message);submit.disabled=false;}
});
root.addEventListener('invalid',event=>{
 const form=event.target.closest('#record-form');
 if(form)form.querySelector('#form-error').textContent=t(form.dataset.kind==='asset'?'Complete the required asset fields':'Enter a name');
},true);
window.addEventListener('hashchange',render);
compactLayout.addEventListener('change',()=>{
 mobileNavOpen=false;
 root.querySelector('.app')?.classList.remove('mobile-nav-open');
 root.querySelector('.sidebar-toggle')?.setAttribute('aria-expanded',String(!compactLayout.matches&&!collapsed));
});
window.addEventListener('keydown',event=>{
 if(event.key==='Escape'&&mobileNavOpen)root.querySelector('.nav-backdrop')?.click();
});
window.addEventListener('focus',async()=>{if(connection&&!draft&&!bookingDraft){db=await readStore(connection);render();}});
try{connection=await database();db=await readStore(connection);render();}
catch(error){root.innerHTML=empty('Could not open the workspace storage','',t);console.error(error);}
