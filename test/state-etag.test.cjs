'use strict';
const {etagForPayload}=require('../server/state-etag.cjs');
const {filterPublic}=require('../server/public-filter.cjs');

test('ETag is unchanged by PostgreSQL JSONB object key ordering',()=>{
  const sent=[{id:'1',nome:'Patrocinador',publicado:false,extra:{z:1,a:2}}];
  const stored=[{id:'1',extra:{a:2,z:1},nome:'Patrocinador',publicado:false}];
  expect(etagForPayload(sent)).toBe(etagForPayload(stored));
  expect(etagForPayload(sent)).not.toBe(etagForPayload([{...sent[0],publicado:true}]));
  expect(etagForPayload([1,2])).not.toBe(etagForPayload([2,1]));
});

test('public gallery omits legacy placeholders without a media URL',()=>{
  const records=[{id:'empty',titulo:'Exemplo',url:'',publicado:true},{id:'valid',titulo:'Foto',url:'/img/logo.jpg',publicado:true},{id:'draft',url:'/img/logo.jpg',publicado:false}];
  expect(filterPublic({gallery:records}).gallery.map(g=>g.id)).toEqual(['valid']);
  expect(records).toHaveLength(3);
});
