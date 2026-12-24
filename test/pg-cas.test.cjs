'use strict';
const {saveKeyIfUnchanged}=require('../server/pg-store.cjs');
test('PostgreSQL account update compares old JSON before writing',async()=>{
  const pool={query:jest.fn().mockResolvedValueOnce({rowCount:1}).mockResolvedValueOnce({rowCount:0})};
  const prev=[{id:'a',ativo:true}],next=[{id:'a',ativo:false}];
  expect(await saveKeyIfUnchanged(pool,'members',prev,next)).toBe(true);
  expect(await saveKeyIfUnchanged(pool,'members',prev,next)).toBe(false);
  expect(pool.query).toHaveBeenCalledWith(expect.stringContaining('AND payload=$3::jsonb'),[JSON.stringify(next),'members',JSON.stringify(prev)]);
});
