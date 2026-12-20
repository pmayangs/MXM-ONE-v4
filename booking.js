export const divisionLinks = [
  ['Set & Stage', 'Set & Stage Assets'], ['Visual Merchandising', 'VM Assets'],
  ['RII', 'RII Assets'], ['TTI', 'TTI Assets'], ['Event Team', 'Event Assets']
];
export const libraryUrl = (filters = {}) => '#/assets?' + new URLSearchParams(filters);
export const canApprove = (user, item) => !!user &&
  (user.role === 'admin' || user.bookingAdmin && user.division === item.division);

const active = item => item.status === 'Reserved' || item.status === 'Booked';
export const bookable = asset => asset.nature === 'Physical' && !asset.archivedAt;
export function availableUnits(db, asset, start, end) {
  const capacity = bookable(asset) && !asset.unavailable ? asset.available || 0 : 0;
  const events = (db.bookings || []).filter(item => item.assetId === asset.id && active(item) &&
    item.start < end && item.end > start).flatMap(item => [
      [Math.max(start, item.start), item.quantity], [Math.min(end, item.end), -item.quantity]
    ]);
  events.sort(([at, delta], [other, otherDelta]) => at - other || delta - otherDelta);
  let units = 0, peak = 0;
  for (const [, delta] of events) {
    units += delta;
    peak = Math.max(peak, units);
  }
  return Math.max(0, capacity - peak);
}

export function withBookingDemo(db) {
  if (db.bookings) return db;
  const now = Date.now();
  const sample = ['a0-0', 'a0-1'].map(id => db.assets.find(asset => asset.id === id))
    .filter(asset => asset && bookable(asset) && asset.available && !asset.unavailable);
  return {...db, bookings: sample.map(asset => ({
    id: 'demo-' + asset.id, requestId: 'demo-request', assetId: asset.id, assetName: asset.name, assetCode: asset.code,
    division: asset.division, start: now - 3600000, end: now + 172800000,
    quantity: Math.min(2, asset.available), requester: '3', purpose: 'Demo · Nusantara Design Week',
    status: 'Reserved', createdAt: now
  })), bookingReads: {}};
}

export function bookingNotices(db, user) {
  const reads = db.bookingReads?.[user.id] || [];
  return (db.bookings || []).flatMap(item => {
    const notices=[];
    const add=(type,tab,message,time=item.createdAt)=>notices.push({id:item.id+':'+type,item,tab,message,time});
    if(item.requester===user.id){
      add('sent','requests','Asset booking request sent');
      if(item.status!=='Reserved') add('decision','bookings',item.status==='Booked'?
        'Asset booking request approved':'Asset booking request declined',item.decidedAt);
    }
    if(item.status==='Reserved'&&canApprove(user,item)) add('request','approvals','New asset booking request');
    return notices;
  }).sort((a,b)=>b.time-a.time).map(notice=>({...notice,unread:!reads.includes(notice.id)}));
}

export function changeBooking(db, user, action, input) {
  if (!user) throw Error('Sign in to continue');
  const next = structuredClone(withBookingDemo(db));
  if (action === 'read') {
    const notice=bookingNotices(next,user).find(record=>record.id===input.id);
    if(notice) next.bookingReads[user.id]=[...new Set([...(next.bookingReads[user.id]||[]),notice.id])];
    return {next};
  }
  if (action === 'submit') {
    const {items} = input;
    const purpose = input.purpose?.trim();
    if (!purpose || !items?.length) throw Error('Enter a purpose and select at least one physical asset');
    const requestId = crypto.randomUUID(), selected = new Set();
    for (const {assetId,quantity,start=input.start,end=input.end} of items) {
      if(!Number.isFinite(start)||!Number.isFinite(end)||start>=end||start<Date.now()-60000) {
        throw Error('Choose a future start and a later end time for each asset');
      }
      const asset = next.assets.find(record => record.id === assetId);
      if (!asset || !bookable(asset)) throw Error('Only active physical assets can be booked');
      if (selected.has(assetId) || !Number.isInteger(quantity) || quantity < 1) throw Error('Enter a valid quantity for each asset');
      const remaining = availableUnits(next, asset, start, end);
      if (quantity > remaining) throw Error(asset.name + ': only ' + remaining + ' units available for these dates');
      selected.add(assetId);
      next.bookings.push({id: crypto.randomUUID(), requestId, assetId, assetName: asset.name, assetCode: asset.code,
        division: asset.division, start, end, quantity, requester: user.id, purpose,
        status: 'Reserved', createdAt: Date.now()});
    }
    return {next, id: requestId};
  }
  const item = next.bookings.find(record => record.id === input.id);
  if (!item || !canApprove(user, item)) throw Error('You do not have permission for this action');
  if (item.status !== 'Reserved') throw Error('This asset request has already been decided');
  if (!['approve', 'decline'].includes(action)) throw Error('Unknown action');
  item.status = action === 'approve' ? 'Booked' : 'Declined';
  item.decidedAt = Date.now();
  item.decidedBy = user.id;
  return {next, id: item.id};
}
