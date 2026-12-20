import test from 'node:test';
import assert from 'node:assert/strict';
import {seed,change,users,may,inventory,score,statuses} from '../public/workspace/model.js';
const fixture=()=>{const base=seed(); const asset={...base.assets[0],id:undefined,name:'Prototype chair'};const project={...base.projects[0],id:undefined,linked:[base.assets[0].id,base.assets[8].id],custom:[{id:'local',name:'Entrance arch'}]};return{base,asset,project};};
test('asset create, browse by ID, edit, archive, restore and delete preserve sequence',()=>{
  const {base,asset}=fixture();
  const create=change(base,users[0],'asset','save',asset);
  let record=create.next.assets.find(x=>x.id===create.id);
  assert.equal(record.code,'FUR-009');
  assert.ok(score(record,'asset','fur-009 chair'));
  record={...record,name:'Revised chair'};
  const edit=change(create.next,users[0],'asset','save',record);
  assert.equal(edit.next.assets.find(x=>x.id===record.id).code,record.code);
  const archive=change(edit.next,users[0],'asset','archive',record);
  assert.ok(archive.next.assets.find(x=>x.id===record.id).archivedAt);
  const restore=change(archive.next,users[0],'asset','restore',record);
  assert.equal(restore.next.assets.find(x=>x.id===record.id).archivedAt,null);
  const deleteResult=change(restore.next,users[0],'asset','delete',record);
  assert.ok(!deleteResult.next.assets.some(x=>x.id===record.id));
  const next=change(deleteResult.next,users[0],'asset','save',asset);
  assert.equal(next.next.assets.find(x=>x.id===next.id).code,'FUR-010');
});
test('all division accounts can write their own assets and are blocked from cross-division writes or deletes',()=>{
  const {base,asset}=fixture();
  for(const user of users.slice(1)){
    const result=change(base,user,'asset','save',{...asset,division:user.division});
    const saved=result.next.assets.find(x=>x.id===result.id);
    assert.doesNotThrow(()=>change(result.next,user,'asset','save',{...saved,name:'New name'}));
    assert.throws(()=>change(result.next,user,'asset','save',{...saved,division:'Another division'}),/permission/);
    assert.throws(()=>change(result.next,user,'asset','archive',base.assets.find(x=>x.division!==user.division)),/permission/);
    assert.throws(()=>change(result.next,user,'asset','delete',saved),/permission/);
    assert.ok(may(user,'asset','restore',saved));
  }
});
test('inventory distinguishes quantity, availability and digital records',()=>{
  const {base,asset}=fixture();
  const sample={...asset,nature:'Physical',total:10,available:6,unavailable:false};
  const result=change(base,users[0],'asset','save',sample);
  const record=result.next.assets.find(x=>x.id===result.id);
  assert.equal(record.total-record.available,4);
  assert.equal(inventory(record),'Partially Available');
  assert.throws(()=>change(base,users[0],'asset','save',{...sample,available:11}),/between/);
  assert.throws(()=>change(base,users[0],'asset','save',{...sample,available:-1}),/between/);
  const digital=change(base,users[0],'asset','save',{...sample,nature:'Digital'});
  assert.equal(digital.next.assets.find(x=>x.id===digital.id).total,undefined);
});
test('project linking, custom assets, status, archive and restore follow the permission matrix',()=>{
  const {base,project}=fixture(), designer=users[1], admin=users[0];
  for(const user of users.slice(2)){
    const created=change(base,user,'project','save',project);
    assert.ok(created.next.projects.some(record=>record.id===created.id));
  }
  const result=change(base,designer,'project','save',project);
  const saved=result.next.projects.find(x=>x.id===result.id);
  assert.match(saved.code,/^PRJ-\d{4}-\d{3}$/);
  assert.equal(saved.custom[0].name,'Entrance arch');
  assert.equal(result.next.assets.length,base.assets.length);
  assert.deepEqual(result.next.relations.filter(x=>x.projectId===saved.id).map(x=>x.assetId),project.linked);
  const update=change(result.next,designer,'project','save',{...saved,status:statuses[1],linked:project.linked});
  assert.equal(update.next.projects.find(x=>x.id===saved.id).status,statuses[1]);
  const archive=change(update.next,designer,'project','archive',saved);
  assert.throws(()=>change(archive.next,designer,'project','restore',saved),/permission/);
  const restored=change(archive.next,admin,'project','restore',saved);
  assert.equal(restored.next.projects.find(x=>x.id===saved.id).archivedAt,null);
  const removed=change(restored.next,admin,'project','delete',saved);
  assert.ok(!removed.next.relations.some(x=>x.projectId===saved.id));
});
test('search indexes all required fields',()=>{
  const {base}=fixture(), a=base.assets[0],p=base.projects[0];
  for(const q of [a.name,a.code,a.category,a.subcategory,a.division,a.keywords[0]])assert.ok(score(a,'asset',q),q);
  for(const q of [p.name,p.code,p.client,p.venue,p.keywords[0],p.status])assert.ok(score(p,'project',q),q);
  assert.equal(score(a,'asset','no-matching-record'),0);
});
