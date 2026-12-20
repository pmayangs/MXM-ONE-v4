import {categories,divisions,statuses,inventoryStates,inventory,may,mayCreateProject,compare,score,docs} from './model.js';
import {e,icon,header,navBtn,card,empty,select,field,badge,btn,gallery,safeDate,safeLink,image,avatar} from './ui.js';
import {divisionLinks, libraryUrl} from './booking.js';
import {bookButton} from './booking-view.js';
const all=[['','All']];
const assetSort=['Recently Added','Name A-Z','Name Z-A','Category','Last Updated','Availability','Quantity'];
const projectSort=['Recently Added','Name A-Z','Last Updated','Project Date','Name Z-A'];
export const searchForm=(query,t,cls='')=>'<form class="global-search '+cls+'" data-global>'+icon('search',21)+'<input name="q" aria-label="'+e(t('Global search'))+'" placeholder="'+e(t('Search assets, projects, IDs or keywords.'))+'" value="'+e(query)+'" required><button class="btn primary">'+e(t('Search'))+'</button></form>';
const list=(items,kind,t,view='grid')=>'<div class="records '+view+'">'+items.map(x=>card(x,kind,t)).join('')+'</div>';
const sectionHead=(title,action,t)=>'<div class="section-heading"><h2>'+e(t(title))+'</h2>'+action+'</div>';
const linkTo=(label,href,t)=>'<a class="subtle-link" href="'+href+'">'+e(t(label))+'</a>';
export function dashboard(db,user,t) {
 const assets=db.assets.filter(x=>!x.archivedAt), projects=db.projects.filter(x=>!x.archivedAt);
 const physical=assets.filter(x=>x.nature==='Physical');
 const stats=[['Total Assets',assets.length,'layers','#/assets'],['Total Projects',projects.length,'folder','#/projects'],['Physical Assets',physical.length,'box','#/search?scope=Physical+Assets'],['Digital Assets',assets.length-physical.length,'digital','#/search?scope=Digital+Assets']];
 const insight=[['Total Physical Quantity',physical.reduce((n,a)=>n+a.total,0)],['Available Quantity',physical.reduce((n,a)=>n+a.available,0)],['Partially Available Assets',physical.filter(a=>inventory(a)==='Partially Available').length],['Assets Currently In Use',physical.filter(a=>inventory(a)==='In Use').length]];
 const distribution=Object.keys(categories).map(category=>[category,assets.filter(a=>a.category===category).length]);
 const largest=Math.max(1,...distribution.map(([,n])=>n));
 return '<section class="hero"><div class="hero-content"><div class="eyebrow"><span></span>'+e(t('Internal workspace'))+'</div><h1>'+e(t('Welcome back'))+', '+e((user.role==='admin'?user.fullName:user.fullName.split(' ')[0]))+'.</h1><p>'+e(t('Your assets and projects, all in one place.'))+'</p>'+searchForm('',t,'hero-search')+'</div><div class="hero-art" aria-hidden="true"><div class="orbit"></div><div class="sculpture">'+Array.from({length:9},(_,i)=>[0,1,2,4,5,6,8].includes(i)?'<i></i>':'<b></b>').join('')+'</div></div></section>'+
 '<div class="stats">'+stats.map(([label,value,ic,url])=>'<a class="card stat" href="'+url+'"><span class="stat-icon">'+icon(ic,20)+'</span><span><small>'+e(t(label))+'</small><strong>'+value+'</strong></span></a>').join('')+'</div>'+
 '<section class="card panel division-panel">'+sectionHead('Browse by Source Division','',t)+'<div class="division-buttons">'+divisionLinks.map(([division,label])=>navBtn(label,libraryUrl({division}),t,'layers')).join('')+'</div></section>'+
 '<section class="card panel division-panel">'+sectionHead('Browse by Category','',t)+'<div class="division-buttons">'+Object.keys(categories).map(category=>navBtn(category,libraryUrl({category}),t,'layers')).join('')+'</div></section>'+
 '<div class="insights"><section class="card panel">'+sectionHead('Inventory Insights','',t)+'<div class="inventory-grid">'+insight.map(([label,value])=>'<div><small>'+e(t(label))+'</small><strong>'+value+'</strong></div>').join('')+'</div></section>'+
 '<section class="card panel">'+sectionHead('Category Distribution','',t)+'<div class="bars">'+distribution.map(([label,n])=>'<a href="#/assets?category='+encodeURIComponent(label)+'"><span>'+e(t(label))+'</span><i><b style="--bar:'+100*n/largest+'%"></b></i><strong>'+n+'</strong></a>').join('')+'</div></section></div>'+
 '<section>'+sectionHead('Recently Added Assets',linkTo('View all','#/assets',t),t)+(assets.length?list(assets.slice().sort((a,b)=>compare(a,b)).slice(0,4),'asset',t):empty('No assets have been added yet.','',t))+'</section><section>'+sectionHead('Recently Added Projects',linkTo('View all','#/projects',t),t)+(projects.length?list(projects.slice().sort((a,b)=>compare(a,b)).slice(0,4),'project',t):empty('No projects found.','',t))+'</section>';
}
const unique=(items,key)=>[...new Set(items.map(key).filter(Boolean))].sort();
const year=x=>x.eventDate?.slice(0,4)||x.code.split('-')[1];
function filters(db,f,t,asset,project){
 return '<form id="filters">'+(asset?'<div class="filter-set">'+(project?'<h3>'+e(t('Assets'))+'</h3>':'')+
 select('category','Category',[...all,...Object.keys(categories)],f.category,t)+select('subcategory','Subcategory',[...all,...unique(db.subcategories.filter(x=>!f.category||x.category===f.category),x=>x.name)],f.subcategory,t)+
 select('division','Source Division',[...all,...divisions],f.division,t)+select('nature','Asset Nature',[...all,'Digital','Physical'],f.nature,t)+select('availability','Availability',[...all,...inventoryStates],f.availability,t)+'</div>':'')+
 (project?'<div class="filter-set">'+(asset?'<h3>'+e(t('Projects'))+'</h3>':'')+select('status','Project Status',[...all,...statuses],f.status,t)+select('client','Client / Brand',[...all,...unique(db.projects,x=>x.client)],f.client,t)+
 select('year','Year',[...all,...unique(db.projects,year).reverse()],f.year,t)+select('venue','Venue',[...all,...unique(db.projects,x=>x.venue)],f.venue,t)+field('keywords','Keywords',f.keywords,t)+'</div>':'')+
 '<label class="check"><input name="archived" type="checkbox" '+(f.archived?'checked':'')+'>'+e(t('Include Archived'))+'</label></form>';
}
export function browse(db,user,page,f,query,scope,view,t) {
 const global=page==='search', hasAsset=page==='assets'||global&&scope!=='Projects', hasProject=page==='projects'||global&&!['Digital Assets','Physical Assets'].includes(scope);
 const currentSort=f.sort||(global?'Relevance':'Recently Added');
 const sortOptions=global?['Relevance','Recently Added','Name A-Z','Last Updated',...(hasAsset?['Category','Availability']:[]),...(hasProject?['Project Date']:[])]:hasAsset?assetSort:projectSort;
 const activeSort=sortOptions.includes(currentSort)?currentSort:sortOptions[0];
 const q=global?query:(f.local||'');
 const ordered=(items,kind)=>items.map(x=>({x,rank:score(x,kind,q)})).filter(r=>r.rank).sort((a,b)=>activeSort==='Relevance'?b.rank-a.rank||compare(a.x,b.x):compare(a.x,b.x,activeSort)).map(r=>r.x);
 const fits=(name,v)=>!f[name]||f[name]===v;
 const assets=hasAsset?ordered(db.assets.filter(x=>(f.archived||!x.archivedAt)&&fits('category',x.category)&&fits('subcategory',x.subcategory)&&fits('division',x.division)&&fits('nature',x.nature)&&fits('availability',inventory(x))&&(!global||!['Digital Assets','Physical Assets'].includes(scope)||scope.startsWith(x.nature))),'asset'):[];
 const projects=hasProject?ordered(db.projects.filter(x=>(f.archived||!x.archivedAt)&&fits('status',x.status)&&fits('client',x.client)&&fits('venue',x.venue)&&fits('year',year(x))&&(!f.keywords||x.keywords.some(k=>k.toLowerCase().includes(f.keywords.toLowerCase())))),'project'):[];
 const addAsset=navBtn('Add New Asset','#/asset/new',t,'plus','primary'), addProject=mayCreateProject(user)?navBtn('Add New Project','#/project/new',t,'plus','primary'):'';
 const single=hasAsset?assets:projects;
 const clear=btn('Clear filters','clear-filters',t,'','mini');
 const group=(items,kind)=>'<section class="result-group">'+sectionHead(kind==='asset'?'Assets':'Projects','<span class="muted">'+items.length+' '+e(t('results'))+'</span>',t)+(items.length?list(items,kind,t):empty('No results found','Try adjusting your search or filters.',t))+'</section>';
 return header(global?'Search Results':hasAsset?'Asset Library':'Project Archive',global?'':hasAsset?'Browse the shared asset catalogue.':'Browse ongoing and past MAXIMUM projects.',t,global?'':hasAsset?addAsset:addProject)+
 (global?searchForm(query,t,'results-search')+'<div class="scopes" role="group" aria-label="'+e(t('Global search'))+'">'+['All','Digital Assets','Physical Assets','Projects'].map(s=>'<button type="button" class="btn '+(scope===s?'selected':'')+'" aria-pressed="'+(scope===s)+'" data-action="scope" data-scope="'+e(s)+'">'+e(t(s))+'</button>').join('')+'</div>':'')+
 '<div class="browse"><aside class="card filter-panel"><div class="row spread"><h2>'+e(t('Filters'))+'</h2>'+clear+'</div>'+filters(db,f,t,hasAsset,hasProject)+'</aside><div class="browse-main"><div class="toolbar">'+
 (!global?'<form data-local class="local-search">'+icon('search',17)+'<input name="local" value="'+e(f.local)+'" aria-label="'+e(t('Search'))+'" placeholder="'+e(t(hasAsset?'Search assets.':'Search projects.'))+'"></form><span class="muted result-count">'+single.length+' '+e(t('results'))+'</span>':'')+
 select('sort','Sort by',sortOptions,activeSort,t)+' '+(!global&&hasAsset?'<div class="view-toggle">'+['grid','list'].map(v=>'<button class="icon-btn '+(v===view?'selected':'')+'" aria-pressed="'+(v===view)+'" title="'+e(t(v==='grid'?'Grid':'List'))+'" aria-label="'+e(t(v==='grid'?'Grid':'List'))+'" data-action="view" data-view="'+v+'">'+icon(v)+'</button>').join('')+'</div>':'')+'</div>'+
 (global?(hasAsset?group(assets,'asset'):'')+(hasProject?group(projects,'project'):''):single.length?list(single,hasAsset?'asset':'project',t,hasAsset?view:'grid'):empty(hasAsset&&!db.assets.length?'No assets have been added yet.':hasProject?'No projects found.':'No results found','Try adjusting your search or filters.',t,hasAsset?addAsset:addProject))+'</div></div>';
}
const facts=(entries,t)=>'<dl class="facts">'+entries.filter(([,v])=>v!==''&&v!=null).map(([label,v])=>'<div><dt>'+e(t(label))+'</dt><dd>'+e(v)+'</dd></div>').join('')+'</dl>';
const drivePlaceholder='https://drive.google.com/drive/';
const driveFile=(label,value,t)=>external(label,safeLink(value)||drivePlaceholder,t);
const external=(label,value,t)=>{const href=safeLink(value);return href?'<a class="btn" href="'+e(href)+'" target="_blank" rel="noopener noreferrer">'+icon('link',16)+e(t(label))+'</a>':value?'<p>'+e(value)+'</p>':''};
const tags=items=>items.map(k=>'<span class="tag">'+e(k)+'</span>').join(' ');
const detailSection=(name,content,t)=>'<section class="card panel detail-panel"><h2>'+e(t(name))+'</h2>'+content+'</section>';
export function detail(x,kind,user,db,t,lang,index,editor=''){
 const asset=kind==='asset';
 const controls=editor?'':(may(user,kind,'save',x)?btn('Edit','edit',t,'edit','primary'):'')+(may(user,kind,x.archivedAt?'restore':'archive',x)?btn(x.archivedAt?'Restore':'Archive',x.archivedAt?'restore':'archive',t,'archive'):'')+(may(user,kind,'delete',x)?btn('Delete permanently','delete',t,'','danger'):'')+(asset?bookButton(x,t):'');
 const top='<a class="breadcrumb" href="#/'+(asset?'assets':'projects')+'">'+icon('left',14)+e(t(asset?'Asset Library':'Project Archive'))+'</a><div class="page-heading"><div><div class="eyebrow">'+e(x.code)+'</div><h1>'+e(x.name)+'</h1><div class="detail-tags">'+badge(asset?x.nature:x.status,t)+badge(x.archivedAt?'Archived':'',t)+'</div></div><div class="row wrap">'+controls+'</div></div>';
 if(editor)return top+editor;
 const items=[x.images[x.cover],...x.images.filter((_,i)=>i!==x.cover)].filter(Boolean), media=gallery(items,index,t);
 const timestamps=[['Date Added',safeDate(x.createdAt,lang)],['Last Updated',safeDate(x.updatedAt,lang)]];
 if(asset){
   const related=db.relations.filter(r=>r.assetId===x.id).map(r=>db.projects.find(p=>p.id===r.projectId)).filter(p=>p&&!p.archivedAt);
   return top+'<div class="detail-overview">'+media+detailSection('Overview',facts([['Category',t(x.category)],['Subcategory',x.subcategory],['Source Division',x.division],...timestamps],t)+(x.description?'<p>'+e(x.description)+'</p>':'')+tags(x.keywords),t)+'</div><div class="detail-overview">'+detailSection('Specifications',facts([['Asset Nature',t(x.nature)],['Dimensions',x.dimensions],['Material',x.material],['Technical Specifications',x.specs],['File Format',x.format]],t),t)+detailSection('Availability & Files',facts([...(x.nature==='Physical'?[['Total Quantity',x.total],['Available Quantity',x.available],['Unavailable Quantity',x.total-x.available],['Availability',t(inventory(x))]]:[]),['Realization Status',x.realization?t(x.realization):'']],t)+driveFile('Google Drive Link',x.link,t),t)+'</div>'+(related.length?detailSection('Related Projects',list(related,'project',t),t):'');
 }
 const linked=db.relations.filter(r=>r.projectId===x.id).map(r=>db.assets.find(a=>a.id===r.assetId)).filter(Boolean);
 return top+'<div class="detail-overview">'+detailSection('Project Gallery',media,t)+detailSection('Overview',facts([['Client / Brand',x.client],['Project Status',t(x.status)],['Venue',x.venue],['Event Date',safeDate(x.eventDate,lang)],['Project PIC',x.pic],...timestamps],t)+(x.description?'<p>'+e(x.description)+'</p>':'')+tags(x.keywords),t)+'</div>'+
 detailSection('Project Documents','<div class="row wrap">'+docs.map(label=>driveFile(label,x.documents?.[label],t)).join('')+'</div>',t)+detailSection('Assets Used',linked.length?list(linked,'asset',t):'<p class="muted">-</p>',t)+
 (x.custom.length?detailSection('Custom Project Assets','<div class="custom-grid">'+x.custom.map(a=>'<article class="card panel">'+(a.images.length?'<div class="custom-images">'+a.images.map(src=>image(src,a.name)).join('')+'</div>':'')+'<h3>'+e(a.name)+'</h3>'+facts([['Category',a.category],['Description',a.description],['Dimensions',a.dimensions],['Technical Specifications',a.specs],['File Format',a.format]],t)+driveFile('Google Drive Link',a.link,t)+'</article>').join('')+'</div>',t):'');
}
export const account=(user,t)=>header('My Account','',t)+'<section class="card panel account-card">'+avatar(user)+facts([['Full Name',user.fullName],['Division',user.division],['Email',user.email]],t)+'</section>';
