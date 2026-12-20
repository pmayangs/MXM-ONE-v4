import assert from 'node:assert/strict';
import test from 'node:test';
import {seed, users, change} from '../public/workspace/model.js';
import {availableUnits, bookingNotices, withBookingDemo} from '../public/workspace/booking.js';
import {bookingPage, newBooking, bookingPayload, pickBookingDate} from '../public/workspace/booking-view.js';

test('multi-division booking reserves stock and routes decisions and notifications by asset', () => {
  const base={...seed(),bookings:[],bookingReads:{}};
  const start=Date.now()+3600000, end=start+3600000;
  const input={purpose:'Expo',items:[{assetId:'a0-0',quantity:8,start,end},{assetId:'a0-1',quantity:4,start:end,end:end+3600000}]};
  const {next}=change(base,users[3],'booking','submit',input);
  assert.deepEqual(next.bookings.map(item=>item.status),['Reserved','Reserved']);
  assert.equal(new Set(next.bookings.map(item=>item.requestId)).size,1);
  assert.equal(next.bookings[1].start,end);
  assert.equal(availableUnits(next,base.assets[0],start,end),0);
  assert.equal(availableUnits(next,base.assets[0],end,end+3600000),8);
  assert.throws(()=>change(next,users[4],'booking','submit',input),/only 0/);
  assert.throws(()=>change(base,users[4],'booking','submit',{...input,items:[{assetId:'a6-0',quantity:1,start,end}]}),/physical/);
  const [first,second]=next.bookings;
  assert.deepEqual(bookingNotices(next,users[1]).map(x=>x.item.id),[first.id]);
  assert.throws(()=>change(next,users[1],'booking','approve',{id:second.id}),/permission/);
  const approved=change(next,users[1],'booking','approve',{id:first.id}).next;
  const declined=change(approved,users[0],'booking','decline',{id:second.id}).next;
  assert.deepEqual(declined.bookings.map(item=>item.status),['Booked','Declined']);
  assert.equal(availableUnits(declined,base.assets[1],end,end+3600000),4);
  const notices=bookingNotices(declined,users[3]);
  assert.equal(notices.filter(x=>x.tab==='requests').length,2);
  assert.equal(notices.filter(x=>x.tab==='bookings').length,2);
  assert.equal(bookingNotices(change(declined,users[3],'booking','read',{id:notices[0].id}).next,users[3]).filter(x=>x.unread).length,3);
});

test('demo has ongoing reservations and visible approval controls for Master Admin', () => {
  const db=withBookingDemo(seed());
  assert.equal(db.bookings.length,2);
  assert.ok(db.bookings.every(item=>item.start<Date.now()&&item.end>Date.now()));
  const page=bookingPage(db,users[0],newBooking(db.bookings[0].assetId),key=>key);
  assert.match(page,/Availability Calendar/);
  assert.match(page,/data-action="booking-date"/);
  assert.match(page,/booking-photo/);
  assert.match(page,/Submit Booking Request/);
  const approval=bookingPage(db,users[0],newBooking(),key=>key,'approvals',db.bookings[0].id);
  assert.match(approval,/data-action="booking-approve"/);
  assert.match(approval,/booking-highlight/);
  assert.match(approval,/booking-photo/);
  assert.match(approval,/href="#\/asset\/a0-0"/);
  assert.match(approval,/<b class="booking-code">FUR-002<\/b> Arc Side Table/);
  assert.match(approval,/Clara Wijaya · Visual Merchandising/);
  const requests=bookingPage(db,users[3],newBooking(),key=>key,'requests');
  assert.match(requests,/href="#\/asset\/a0-0"/);
  assert.match(requests,/FUR-002<\/b> Arc Side Table/);
  const booked=change(db,users[0],'booking','approve',{id:db.bookings[0].id}).next;
  assert.match(bookingPage(booked,users[3],newBooking(),key=>key,'bookings'),/href="#\/asset\/a0-0"/);
});

test('calendar chooses an inclusive date range and creates WIB timestamps',()=>{
  const draft=newBooking('a0-0');
  const [item]=draft.items;
  pickBookingDate(item,'2027-01-01');
  assert.equal(item.until,'');
  pickBookingDate(item,'2027-01-03');
  const [range]=bookingPayload(draft).items;
  assert.equal(new Date(range.start).toISOString(),'2027-01-01T02:00:00.000Z');
  assert.equal(new Date(range.end).toISOString(),'2027-01-03T10:00:00.000Z');
  pickBookingDate(item,'2027-01-05');
  assert.equal(item.until,'');
});
