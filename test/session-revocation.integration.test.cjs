'use strict';
const request=require('supertest');
const app=require('../server.cjs').app;
const h={Host:'127.0.0.1',Origin:'http://127.0.0.1'};
const admin=request.agent(app), editor=request.agent(app), member=request.agent(app);
const auth=(a,kind,usuario,senha)=>a.post('/api/auth/'+kind).send({usuario,senha});
const full=async()=>(await admin.get('/api/full').expect(200)).body;
const write=(key,rows)=>admin.put('/api/state/'+key).set(h).send(rows);
beforeAll(async()=>{
  await auth(admin,'admin','admin','admin123').expect(200);
  await auth(editor,'admin','editor','editor123').expect(200);
  await auth(member,'member','membro','demo123').expect(200);
});
test('disabled and reactivated editor requires new login and stays in history',async()=>{
  let state=await full();
  await write('admin_users',state.admin_users.map(u=>u.usuario==='editor'?{...u,ativo:false}:u)).expect(200);
  await editor.get('/api/full').expect(401);
  await auth(request(app),'admin','editor','editor123').expect(401);
  state=await full();
  expect(state.admin_users.find(u=>u.usuario==='editor').ativo).toBe(false);
  await write('admin_users',state.admin_users.map(u=>u.usuario==='editor'?{...u,ativo:true}:u)).expect(200);
  await editor.get('/api/full').expect(401);
  await auth(editor,'admin','editor','editor123').expect(200);
  const after=await full();
  expect(after.admin_users.find(u=>u.usuario==='editor').sessionNonce).toBeUndefined();
});
test('cannot disable or demote self or last active admin',async()=>{
  const state=await full();
  await write('admin_users',state.admin_users.map(u=>u.usuario==='admin'?{...u,ativo:false}:u)).expect(400);
  await write('admin_users',state.admin_users.map(u=>u.usuario==='admin'?{...u,perfil:'editor'}:u)).expect(400);
  await write('admin_users',state.admin_users.filter(u=>u.usuario!=='admin')).expect(400);
  await admin.get('/api/full').expect(200);
});
test('member access is denied immediately after disable and stays revoked after reactivation',async()=>{
  let state=await full();
  await write('members',state.members.map(m=>m.usuario==='membro'?{...m,ativo:false}:m)).expect(200);
  await member.get('/api/member-bootstrap').expect(401);
  await member.post('/api/member/mensagem').set(h).send({tipo:'suporte',assunto:'QA',mensagem:'QA'}).expect(401);
  state=await full();
  await write('members',state.members.map(m=>m.usuario==='membro'?{...m,ativo:true}:m)).expect(200);
  await member.get('/api/member-bootstrap').expect(401);
  await auth(member,'member','membro','demo123').expect(200);
  const body=(await member.get('/api/member-bootstrap').expect(200)).body;
  expect(body.members[0].sessionNonce).toBeUndefined();
});
test('role change and password change invalidate prior session',async()=>{
  let state=await full();
  await write('admin_users',state.admin_users.map(u=>u.usuario==='editor'?{...u,perfil:'admin'}:u)).expect(200);
  await editor.get('/api/full').expect(401);
  await auth(editor,'admin','editor','editor123').expect(200);
  state=await full();
  await write('admin_users',state.admin_users.map(u=>u.usuario==='editor'?{...u,perfil:'editor'}:u)).expect(200);
  await editor.get('/api/full').expect(401);
  await auth(editor,'admin','editor','editor123').expect(200);
  await member.post('/api/member/change-password').set(h).send({senhaAtual:'demo123',senhaNova:'QA-changed-1234'}).expect(200);
  await member.get('/api/member-bootstrap').expect(401);
  await auth(member,'member','membro','QA-changed-1234').expect(200);
});
test('simultaneous account writes reject the stale snapshot',async()=>{
  const state=await full();
  const rows1=state.admin_users.map(u=>u.usuario==='editor'?{...u,nome:'QA A'}:u);
  const rows2=state.admin_users.map(u=>u.usuario==='editor'?{...u,nome:'QA B'}:u);
  const etag=state._keyEtags.admin_users;
  const rs=await Promise.all([admin.put('/api/state/admin_users').set({...h,'If-Match':etag}).send(rows1),
    admin.put('/api/state/admin_users').set({...h,'If-Match':etag}).send(rows2)]);
  expect(rs.map(r=>r.status).sort()).toEqual([200,409]);
});
