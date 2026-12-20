import {availableUnits, bookable} from './booking.js';
import {users} from './model.js';
import {e, header, field, select, badge, navBtn, image} from './ui.js';

const zone='Asia/Jakarta', day=86400000;
const formatter=new Intl.DateTimeFormat('sv-SE',{timeZone:zone,dateStyle:'short',timeStyle:'short'});
const local=time=>formatter.format(time).replace(' ','T');
const display=time=>local(time).replace('T',' ');
export const bookingTime=(date,time)=>date&&time?Date.parse(date+'T'+time+':00+07:00'):NaN;
export function slideMonth(month,step){
  const date=new Date(month+'-01T00:00:00Z');
  date.setUTCMonth(date.getUTCMonth()+step);
  return date.toISOString().slice(0,7);
}
export const monthNow=()=>local(Date.now()).slice(0,7);
export const bookingItem=(assetId='')=>({assetId,quantity:1,month:monthNow(),from:'',until:'',startTime:'09:00',endTime:'17:00'});
export const newBooking=assetId=>({purpose:'',items:[bookingItem(assetId)]});
export function readBookingForm(form,draft){
  const data=new FormData(form);
  draft.purpose=data.get('purpose');
  draft.items.forEach((item,i)=>{
    for(const key of ['assetId','quantity','startTime','endTime']) item[key]=data.get(key+'-'+i);
  });
}
export function bookingPayload(draft){
  return {purpose:draft.purpose,items:draft.items.map(item=>({
    assetId:item.assetId,quantity:Number(item.quantity),
    start:bookingTime(item.from,item.startTime),end:bookingTime(item.until,item.endTime)
  }))};
}
export function pickBookingDate(item,date){
  if(!item.from||item.until||date<item.from){item.from=date;item.until='';}
  else item.until=date;
}
const assetPhoto=(asset,name)=>'<div class="booking-photo">'+image(asset?.images?.[asset.cover??0],name)+'</div>';
export const bookingAssetLabel=(asset,fallback={})=>[asset?.code||fallback.assetCode,asset?.name||fallback.assetName].filter(Boolean).join(' ');

function calendar(db,asset,item,index,t){
  if(!asset)return '<p class="muted">'+e(t('Select a physical asset to see availability'))+'</p>';
  const month=item.month, origin=Date.parse(month+'-01T00:00:00+07:00');
  const count=Math.round((Date.parse(slideMonth(month,1)+'-01T00:00:00+07:00')-origin)/day);
  const offset=new Date(month+'-01T00:00:00Z').getUTCDay();
  const today=local(Date.now()).slice(0,10);
  const cells=Array.from({length:count},(_,i)=>{
    const start=origin+i*day,end=start+day,date=local(start).slice(0,10);
    const slots=db.bookings.filter(x=>x.assetId===asset.id&&['Reserved','Booked'].includes(x.status)&&x.start<end&&x.end>start);
    const states=[...new Set(slots.map(slot=>slot.status))];
    const times=slots.map(slot=>display(Math.max(slot.start,start)).slice(11)+'–'+
      (slot.end>=end?'24:00':display(slot.end).slice(11))+' · '+slot.quantity+' × '+t(slot.status)).join(', ');
    const selected=date===item.from||date===item.until||date>item.from&&date<item.until;
    const units=availableUnits(db,asset,start,end);
    return '<li><button type="button" data-action="booking-date" data-index="'+index+'" data-date="'+date+
      '" title="'+e(times)+'" aria-label="'+e(date+' · '+units+' '+t('units free throughout the day')+(times?' · '+times:''))+
      '" aria-pressed="'+selected+'" '+(date<today?'disabled':'')+'><strong>'+(i+1)+'</strong><small>'+units+' '+e(t('free'))+
      '</small>'+states.map(status=>badge(status,t)).join('')+'</button></li>';
  });
  return '<div class="row spread"><button class="btn" type="button" data-action="booking-prev" data-index="'+index+'">'+e(t('Previous month'))+
    '</button><strong>'+e(new Intl.DateTimeFormat(undefined,{month:'long',year:'numeric',timeZone:zone}).format(origin))+
    '</strong><button class="btn" type="button" data-action="booking-next" data-index="'+index+'">'+e(t('Next month'))+
    '</button></div><div class="calendar-days" aria-hidden="true">'+['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map(d=>'<span>'+e(t(d))+'</span>').join('')+
    '</div><ol class="booking-calendar">'+'<li class="calendar-gap" aria-hidden="true"></li>'.repeat(offset)+cells.join('')+
    '</ol><p class="muted">'+e(item.from?(item.until?item.from+' – '+item.until:item.from+' · '+t('Select an end date')):t('Select a start date, then an end date'))+'</p>';
}
function lines(items,db,t,section,focus){
  const approvals=section==='approvals';
  if(!items.length)return '<p class="muted">'+e(t(approvals?'No assets awaiting your approval':'No bookings to show'))+'</p>';
  return '<ul class="booking-lines">'+items.map(item=>{
    const asset=db.assets.find(record=>record.id===item.assetId);
    const requester=approvals?users.find(user=>user.id===item.requester):null;
    const assetName=bookingAssetLabel(asset,item);
    const code=asset?.code||item.assetCode;
    const title=(code?'<b class="booking-code">'+e(code)+'</b> ':'')+e(asset?.name||item.assetName);
    const assetTitle=asset?'<a class="subtle-link" href="#/asset/'+encodeURIComponent(asset.id)+'">'+title+'</a>':title;
    return '<li id="booking-line-'+e(item.id)+'" class="'+(focus===item.id?'booking-highlight':'')+'" tabindex="-1">'+
      assetPhoto(asset,assetName)+'<div class="booking-line-info"><strong>'+assetTitle+'</strong> '+badge(item.status,t)+
      '<p>'+e(item.division+' · '+item.quantity+' × · '+item.purpose)+'</p><p>'+e(display(item.start)+' – '+display(item.end)+' WIB')+
      '</p>'+(requester?'<small>'+e(requester.fullName)+' · '+e(t(requester.division))+'</small>':'')+'</div>'+
      (approvals?'<div class="row">'+['Approve','Decline'].map(label=>'<button type="button" class="btn booking-'+
      label.toLowerCase()+'" data-action="booking-'+label.toLowerCase()+'" data-id="'+e(item.id)+'">'+e(t(label))+'</button>').join('')+'</div>':'')+'</li>';
  }).join('')+'</ul>';
}
export function bookingPage(db,user,draft,t,requestedTab='new',focus=''){
  const isAdmin=user.role==='admin'||user.bookingAdmin;
  const tabs=[['new','New Booking Request'],['requests','My Requests'],['bookings','My Bookings'],...(isAdmin?[['approvals','Needs Approval']]:[])];
  const tab=tabs.some(([id])=>id===requestedTab)?requestedTab:'new';
  const top=header('Asset Booking','Book physical assets across divisions. All times use WIB (UTC+7).',t)+
    '<nav class="booking-tabs" aria-label="'+e(t('Asset Booking'))+'">'+tabs.map(([id,label])=>'<a class="btn '+(id===tab?'selected':'')+
    '" href="#/booking?tab='+id+'" '+(id===tab?'aria-current="page"':'')+'>'+e(t(label))+'</a>').join('')+'</nav>';
  if(tab!=='new'){
    const items=db.bookings.filter(item=>tab==='approvals'
      ? item.status==='Reserved'&&(user.role==='admin'||item.division===user.division)
      : item.requester===user.id&&(tab==='requests'||item.status==='Booked'||item.id===focus&&item.status==='Declined'));
    return top+'<section class="card panel booking-panel"><h2>'+e(t(tabs.find(([id])=>id===tab)[1]))+'</h2>'+
      lines(items.slice().reverse(),db,t,tab,focus)+'</section>';
  }
  const assets=db.assets.filter(bookable).sort((a,b)=>a.name.localeCompare(b.name));
  const options=[['','Choose a physical asset'],...assets.map(asset=>[asset.id,bookingAssetLabel(asset)+' · '+asset.division])];
  return top+'<form id="booking-form">'+draft.items.map((item,i)=>{
    const asset=assets.find(x=>x.id===item.assetId);
    const start=bookingTime(item.from,item.startTime),end=bookingTime(item.until,item.endTime);
    const available=asset&&start<end?availableUnits(db,asset,start,end):null;
    return '<section class="card panel booking-panel"><div class="row spread"><h2>'+e(t('Physical Asset'))+'</h2>'+
      (draft.items.length>1?'<button type="button" class="btn" data-action="booking-remove" data-index="'+i+'">'+e(t('Remove'))+'</button>':'')+
      '</div><div class="booking-selection">'+(asset?assetPhoto(asset,bookingAssetLabel(asset)):'')+
      select('assetId-'+i,'Physical Asset',options,item.assetId,t,'required')+'</div><h3>'+e(t('Availability Calendar'))+'</h3>'+
      calendar(db,asset,item,i,t)+'<div class="fields">'+
      field('startTime-'+i,'Start Time',item.startTime,t,{type:'time',required:true})+
      field('endTime-'+i,'End Time',item.endTime,t,{type:'time',required:true})+
      field('quantity-'+i,'Quantity',item.quantity,t,{type:'number',required:true,extra:'min="1" step="1"'})+'</div>'+
      (available===null?'':'<p class="muted">'+available+' '+e(t('units available for this time'))+'</p>')+'</section>';
  }).join('')+'<section class="card panel booking-panel">'+field('purpose','Project or purpose',draft.purpose,t,{required:true})+
    '<div class="row"><button type="button" class="btn" data-action="booking-add">'+e(t('Add Another Asset'))+
    '</button><button class="btn primary" type="submit">'+e(t('Submit Booking Request'))+
    '</button></div><p class="error" id="booking-error" role="alert"></p></section></form>';
}
export const bookButton=(asset,t)=>bookable(asset)?navBtn('Book Asset','#/booking?'+new URLSearchParams({asset:asset.id}),t,'box','primary'):'';

