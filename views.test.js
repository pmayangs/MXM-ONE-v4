import test from 'node:test';
import assert from 'node:assert/strict';
import { seed, users } from '../public/workspace/model.js';
import { browse, dashboard, detail } from '../public/workspace/views.js';
import { draftFor, formPage } from '../public/workspace/forms.js';
import { translate } from '../public/workspace/ui.js';
const en=k=>translate('en',k), id=k=>translate('id',k);
test('asset and project detail pages provide clickable Drive links for empty files',()=>{
  const db=seed();
  for(const asset of db.assets.filter(record=>!record.link)){
    assert.match(detail(asset,'asset',users[0],db,en,'en',0),/href="https:\/\/drive.google.com\/drive\/"[^>]*>.*?Google Drive Link<\/a>/);
  }
  const project={...db.projects[0],documents:{'Event Deck':'https://drive.google.com/file/d/example/view'}};
  const html=detail(project,'project',users[0],db,en,'en',0);
  for(const label of ['Event Brief','Event Deck','SketchUp Files'])assert.match(html,new RegExp('href="https://drive.google.com/[^"]+"[^>]*>[^<]*(?:<svg[^>]*>.*?</svg>)?'+label+'</a>'));
  assert.ok(html.includes('https://drive.google.com/file/d/example/view'));
});
test('dashboard displays the required counts and localized navigation destinations',()=>{
  const html=dashboard(seed(),users[0],id);
  assert.match(html,/Selamat datang kembali, Master Admin/);
  for(const heading of ['Total Aset','Total Proyek','Aset Fisik','Aset Digital','Distribusi Kategori','Aset Terbaru','Proyek Terbaru'])assert.ok(html.includes(heading));
  assert.ok(html.indexOf('Browse by Source Division') < html.indexOf('Telusuri berdasarkan kategori'));
  assert.ok(html.includes('#/assets?category=Decoration+%26+Props'));
  assert.ok(html.includes('#/assets?category=Logo+%26+Brand+Identity'));
});
test('the all-scope search groups matching projects and assets with contextual filters',()=>{
  const html=browse(seed(),users[0],'search',{},'Meridian','All','grid',en);
  for(const heading of ['<h2>Assets</h2>','<h2>Projects</h2>','Meridian Wordmark','Meridian Partner Summit','name="availability"','name="venue"'])assert.ok(html.includes(heading),heading);
  const scoped=browse(seed(),users[0],'search',{},'Meridian','Projects','grid',en);
  assert.doesNotMatch(scoped,/<h2>Assets<\/h2>|name="availability"/);
});
test('details show project relationships and permission-specific actions',()=>{
  const db=seed();
  const asset=db.assets[8];
  const admin=detail(asset,'asset',users[0],db,en,'en',0);
  assert.match(admin,/Related Projects/);
  assert.match(admin,/Delete permanently/);
  const guest=users.find(x=>x.role==='division'&&x.division!==asset.division);
  const readOnly=detail(asset,'asset',guest,db,en,'en',0);
  assert.doesNotMatch(readOnly,/data-action="edit"|data-action="delete"/);
});
test('asset forms adapt to nature, category, and demo division',()=>{
  const db=seed(),event=users[2];
  const draft=draftFor('asset',null,event,db);
  assert.equal(draft.division,event.division);
  const digital=formPage('asset',draft,event,db,en);
  assert.doesNotMatch(digital,/name="total"|name="realization"/);
  const physical=formPage('asset',{...draft,nature:'Physical',category:'Production'},event,db,id);
  for(const field of ['name="total"','name="available"','name="realization"','Jumlah Tersedia'])assert.ok(physical.includes(field),field);
});
