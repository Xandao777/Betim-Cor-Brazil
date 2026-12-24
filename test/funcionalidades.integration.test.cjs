'use strict';
const fs = require('fs');
const request = require('supertest');
const crypto = require('crypto');
const app = require('../server.cjs').app;
const headers = {Host:'127.0.0.1',Origin:'http://127.0.0.1'};
const admin = request.agent(app);
const member = request.agent(app);
const editor = request.agent(app);
const get = agent => agent.get('/api/full');
const write = (agent,key,value,etag) => agent.put('/api/state/'+key).set({...headers,...(etag?{'If-Match':etag}:{})}).send(value);
const post = (agent,url,body) => agent.post(url).set(headers).send(body);
beforeAll(async()=>{
  expect(process.env.NODE_ENV).toBe('test');
  expect(process.env.DATABASE_URL).toBeUndefined();
  await post(admin,'/api/auth/admin',{usuario:'admin',senha:'admin123'}).expect(200);
  await post(editor,'/api/auth/admin',{usuario:'editor',senha:'editor123'}).expect(200);
  await post(member,'/api/auth/member',{usuario:'membro',senha:'demo123'}).expect(200);
});

test('member and editor cannot access admin data or administration operations',async()=>{
  await get(member).expect(401);
  await member.get('/api/admin/status').expect(401);
  await editor.get('/api/admin/audit-log').expect(403);
  await post(editor,'/api/admin/mark-read',{collection:'pedidos_doacao',id:'x'}).expect(403);
  for(const key of ['members','admin_users','documents','institutional','inscricoes','pedidos_filiacao','pedidos_doacao','mensagens_membros','mensagens_contato']) await write(editor,key,[]).expect(403);
  await admin.get('/api/member-bootstrap').expect(401);
  await post(request(app),'/api/member/mensagem',{tipo:'suporte'}).expect(401);
});

test('member registration, duplicate, cancel, event date and private data',async()=>{
  const full=(await get(admin).expect(200)).body;
  const events=[...(full.events||[]),{id:'qa-future',titulo:'QA Future',data:'2035-01-01',publicado:true,inscricoesAtivas:true,vagas:2},{id:'qa-old',titulo:'QA Old',data:'2000-01-01',publicado:true,inscricoesAtivas:true}];
  await write(admin,'events',events,full._keyEtags.events).expect(200);
  await post(member,'/api/inscricao/membro',{eventoId:'qa-future'}).expect(200);
  await post(member,'/api/inscricao/membro',{eventoId:'qa-future'}).expect(409);
  await post(member,'/api/inscricao/membro',{eventoId:'qa-old'}).expect(400);
  await post(request(app),'/api/inscricao/publica',{eventoId:'qa-old',nome:'QA',email:'qa@example.invalid',consentimento:true}).expect(400);
  const data=(await member.get('/api/member-bootstrap').expect(200)).body;
  expect(data.inscricoes.some(i=>i.eventoId==='qa-future')).toBe(true);
  await member.delete('/api/inscricao/membro/qa-future').set(headers).expect(200);
  const after=(await member.get('/api/member-bootstrap').expect(200)).body;
  expect(after.inscricoes.some(i=>i.eventoId==='qa-future')).toBe(false);
});

test('member updates own profile, changes password, recovery token once and expiry',async()=>{
  await member.patch('/api/member/perfil').set(headers).send({nome:'QA Profile',email:'qa@example.invalid',telefone:'31999999999',ativo:false,tipoAssociado:'admin'}).expect(200);
  let data=(await get(admin).expect(200)).body;
  const m=data.members.find(m=>m.usuario==='membro');
  expect(m.nome).toBe('QA Profile');
  expect(m.ativo).toBe(true);
  expect(m.tipoAssociado).not.toBe('admin');
  await post(member,'/api/member/change-password',{senhaAtual:'wrong',senhaNova:'QA-new-1234'}).expect(401);
  await post(member,'/api/member/change-password',{senhaAtual:'demo123',senhaNova:'short'}).expect(400);
  await post(member,'/api/member/change-password',{senhaAtual:'demo123',senhaNova:'QA-new-1234'}).expect(200);
  await post(request(app),'/api/auth/member',{usuario:'membro',senha:'demo123'}).expect(401);
  await post(request(app),'/api/auth/member',{usuario:'membro',senha:'QA-new-1234'}).expect(200);
  const exists=await post(request(app),'/api/auth/member-forgot',{usuario:'membro'}).expect(200);
  const missing=await post(request(app),'/api/auth/member-forgot',{usuario:'nonexistent-qa'}).expect(200);
  expect(exists.body).toEqual(missing.body);
  // Inject a known token in the isolated test file to exercise redemption without sending email.
  const path=process.env.SITE_DATA_FILE;
  const state=JSON.parse(fs.readFileSync(path,'utf8'));
  const record=state.members.find(m=>m.usuario==='membro');
  const token='qa-reset-token-only';
  record.resetTokenHash=crypto.createHash('sha256').update(token).digest('hex');
  record.resetExpires=new Date(Date.now()-60000).toISOString();
  fs.writeFileSync(path,JSON.stringify(state));
  await post(request(app),'/api/auth/member-reset',{token,senhaNova:'QA-final-1234'}).expect(400);
  record.resetExpires=new Date(Date.now()+60000).toISOString();
  fs.writeFileSync(path,JSON.stringify(state));
  await post(request(app),'/api/auth/member-reset',{token,senhaNova:'QA-final-1234'}).expect(200);
  await post(request(app),'/api/auth/member-reset',{token,senhaNova:'QA-final-1234'}).expect(400);
  await post(request(app),'/api/auth/member',{usuario:'membro',senha:'QA-final-1234'}).expect(200);
  data=(await get(admin).expect(200)).body;
  expect(data.members.find(m=>m.usuario==='membro').resetTokenHash).toBeUndefined();
});

test('admin change password, invalid current password, logout',async()=>{
  await post(admin,'/api/admin/change-password',{senhaAtual:'wrong',senhaNova:'QA-admin-1234'}).expect(401);
  await post(admin,'/api/admin/change-password',{senhaAtual:'admin123',senhaNova:'QA-admin-1234'}).expect(200);
  await post(request(app),'/api/auth/admin',{usuario:'admin',senha:'admin123'}).expect(401);
  await post(request(app),'/api/auth/admin',{usuario:'admin',senha:'QA-admin-1234'}).expect(200);
  await post(member,'/api/auth/logout-member',{}).expect(200);
  await member.get('/api/member-bootstrap').expect(401);
  await post(admin,'/api/auth/logout-admin',{}).expect(200);
  await get(admin).expect(401);
});
