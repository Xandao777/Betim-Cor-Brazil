'use strict';
const request=require('supertest');
const app=require('../server.cjs').app;
const admin=request.agent(app), member=request.agent(app);
const h={Host:'127.0.0.1',Origin:'http://127.0.0.1'};
beforeAll(async()=>{
  await admin.post('/api/auth/admin').send({usuario:'admin',senha:'admin123'}).expect(200);
  await member.post('/api/auth/member').send({usuario:'membro',senha:'demo123'}).expect(200);
  const state=(await admin.get('/api/full').expect(200)).body;
  await admin.put('/api/state/events').set(h).send([...state.events,{id:'old-qa',titulo:'Old',data:'2000-01-01',publicado:true,inscricoesAtivas:true},{id:'new-qa',titulo:'New',data:'2035-01-01',publicado:true,inscricoesAtivas:true}]).expect(200);
});
test('past event remains visible but signup is closed on public and member data',async()=>{
  for(const r of [await request(app).get('/api/public').expect(200),await member.get('/api/member-bootstrap').expect(200)]) {
    const old=r.body.events.find(e=>e.id==='old-qa');
    expect(old.inscricoesAtivas).toBe(false);
    expect(old.realizado).toBe(true);
    expect(r.body.events.find(e=>e.id==='new-qa').inscricoesAtivas).toBe(true);
  }
  await request(app).post('/api/inscricao/publica').send({eventoId:'old-qa',nome:'QA',email:'qa@example.invalid',consentimento:true}).expect(400);
});
test('optional registration comment is preserved only in restricted admin record',async()=>{
  const observacoes='Organizar assento perto da entrada';
  const input={eventoId:'new-qa',nome:'QA',email:'qa@example.invalid',consentimento:true,observacoes};
  await request(app).post('/api/inscricao/publica').send(input).expect(200);
  const full=(await admin.get('/api/full').expect(200)).body;
  expect(full.inscricoes.find(i=>i.eventoId==='new-qa').observacoes).toBe(observacoes);
  const pub=(await request(app).get('/api/public').expect(200)).body;
  expect(JSON.stringify(pub)).not.toContain(observacoes);
  const mem=(await member.get('/api/member-bootstrap').expect(200)).body;
  expect(JSON.stringify(mem)).not.toContain(observacoes);
});
