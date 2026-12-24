'use strict';
const { test, expect } = require('@playwright/test');
test.describe.configure({mode:'serial'});

async function submit(page, form, key, method='POST') {
  const response=page.waitForResponse(r=>r.url().includes(key)&&r.request().method()===method);
  await page.locator(form+' button[type=submit]').click();
  expect((await response).status()).toBe(200);
}
async function adminLogin(page,user='admin',pass='admin123') {
  await page.goto('/admin/index.html');
  await page.fill('#admin-usuario',user);
  await page.fill('#admin-senha',pass);
  await page.locator('button[type=submit]').click();
  await page.waitForURL(/painel\.html/);
  await expect(page.locator('#admin-dashboard-cards')).toBeVisible();
}
async function memberLogin(page,user='membro',pass='demo123') {
  await page.goto('/area-membros.html');
  await page.fill('#login-email',user);
  await page.fill('#login-senha',pass);
  await page.locator('#form-login button[type=submit]').click();
  await expect(page.locator('#bloco-dashboard')).toBeVisible();
}
async function section(page,nav,name) {
  await page.locator(nav+' a[data-secao="'+name+'"]').click();
  await expect(page.locator('#secao-'+name)).toBeVisible();
}
async function fields(page,values) {
  for(const [id,v] of Object.entries(values)) {
    const el=page.locator('#'+id);
    const type=await el.evaluate(e=>e.tagName==='SELECT'?'select':e.type);
    if(type==='checkbox') await el.setChecked(v);
    else if(type==='select') await el.selectOption(v);
    else await el.fill(v);
  }
}
test('public pages and forms: contact, affiliation, donation, event signup',async({page})=>{
  const runtime=[];
  page.on('pageerror',e=>runtime.push(e.message));
  for(const path of ['index','eventos','noticias','blog','galeria','voluntariado','contato','filiacao','doar','privacidade','area-membros']) {
    expect((await page.goto('/'+path+'.html')).status()).toBe(200);
    await expect(page.locator('h1').first()).toBeVisible();
  }
  await page.goto('/contato.html');
  await fields(page,{nome:'QA Contact',email:'qa-contact@example.invalid',assunto:'duvida',mensagem:'=1+1', 'consent-contato':true});
  await submit(page,'#form-contato','/api/form/contato');
  await page.goto('/filiacao.html');
  await fields(page,{'filiacao-nome':'QA Applicant','filiacao-email':'qa-applicant@example.invalid','filiacao-whatsapp':'31999999999','filiacao-nascimento':'1998-01-01','filiacao-cidade':'Betim','filiacao-apoio':true,'filiacao-historico':'QA scenario: association application test only.','consent-filiacao':true});
  await submit(page,'#form-filiacao','/api/form/filiacao');
  await page.goto('/doar.html');
  await fields(page,{'valor-outro':'13.42','nome-doacao':'QA Donor','email-doacao':'qa-donor@example.invalid','consent-doacao':true});
  await submit(page,'#form-doacao','/api/form/doacao');
  await page.setViewportSize({width:390,height:700});
  await page.goto('/evento.html?id=1');
  await page.locator('.btn-hero-inscricao').click();
  await fields(page,{'nome-insc':'QA Visitor','email-insc':'qa-visitor@example.invalid','obs-insc':'QA recado para organizacao','consent-insc':true});
  await submit(page,'#form-inscricao','/api/inscricao/publica');
  await expect(page.locator('#comprovante-inscricao')).toBeVisible();
  expect(runtime).toEqual([]);
});

test('member: all sections, profile, document filters, register and cancel, messages',async({page})=>{
  page.on('dialog',d=>d.accept());
  await memberLogin(page);
  for(const name of ['inicio','perfil','documentos','relatorios','eventos','noticias','voluntariado','suporte']) await section(page,'.membro-sidebar',name);
  await section(page,'.membro-sidebar','perfil');
  await fields(page,{'perfil-nome':'QA Member','perfil-email':'qa-member@example.invalid','perfil-telefone':'31999999999'});
  await submit(page,'#form-perfil','/api/member/perfil','PATCH');
  await section(page,'.membro-sidebar','documentos');
  await page.selectOption('#filtro-documentos','ata');
  await expect(page.locator('#lista-documentos-membro li')).toHaveCount(1);
  await section(page,'.membro-sidebar','relatorios');
  await expect(page.locator('#lista-relatorios-membro li')).toHaveCount(1);
  await section(page,'.membro-sidebar','eventos');
  let response=page.waitForResponse(r=>r.url().includes('/api/inscricao/membro')&&r.request().method()==='POST');
  await page.locator('.btn-inscrever').first().click();
  expect((await response).status()).toBe(200);
  await expect(page.locator('.btn-cancelar-inscricao')).toBeVisible();
  response=page.waitForResponse(r=>r.url().includes('/api/inscricao/membro/')&&r.request().method()==='DELETE');
  await page.locator('.btn-cancelar-inscricao').click();
  expect((await response).status()).toBe(200);
  await expect(page.locator('#inscricoes-vazio')).toBeVisible();
  await section(page,'.membro-sidebar','noticias');
  await expect(page.locator('#lista-noticias-internas')).not.toBeEmpty();
  await section(page,'.membro-sidebar','voluntariado');
  await fields(page,{'vol-area':'eventos','vol-mensagem':'QA volunteer message'});
  await submit(page,'#form-voluntariado','/api/member/mensagem');
  await section(page,'.membro-sidebar','suporte');
  await fields(page,{'sup-assunto':'duvida','sup-mensagem':'QA support message'});
  await submit(page,'#form-suporte','/api/member/mensagem');
  await page.locator('#btn-sair').click();
  await expect(page.locator('#bloco-login')).toBeVisible();
});

test('admin: CRUD on seven modules, create/edit admin users and navigate all sections',async({page})=>{
  test.setTimeout(120000);
  page.on('dialog',d=>d.accept());
  await adminLogin(page);
  for(const name of ['dashboard','formularios','eventos','inscricoes','noticias','blog','galeria','membros','documentos','patrocinadores','institucional','conta','utilizadores']) await section(page,'.admin-sidebar',name);
  const cases=[
    ['eventos','btn-novo-evento','form-evento','events','tabela-eventos','evento-titulo',{'evento-data':'2029-04-01','evento-inscricoes':true}],
    ['noticias','btn-nova-noticia','form-noticia','news','tabela-noticias','noticia-titulo',{'noticia-resumo':'QA summary'}],
    ['blog','btn-nova-postagem','form-blog','blog','tabela-blog','blog-titulo',{'blog-resumo':'QA blog'}],
    ['galeria','btn-nova-midia','form-galeria','gallery','tabela-galeria','galeria-titulo',{'galeria-url':'/img/logo.png','galeria-alt':'QA image'}],
    ['membros','btn-novo-membro','form-membro','members','tabela-membros','membro-nome',{'membro-usuario':'qa-new-member','membro-senha':'QA-test-1234','membro-email':'qa-new@example.invalid'}],
    ['documentos','btn-novo-doc','form-documento','documents','tabela-documentos','doc-titulo',{'doc-arquivo':'/qa-demo.pdf','doc-categoria':'ata'}],
    ['patrocinadores','btn-novo-patroc','form-patroc','sponsors','tabela-patrocinadores','patroc-nome',{'patroc-descricao':'QA sponsor'}],
    ['utilizadores','btn-novo-admin-user','form-admin-user','admin_users','tabela-admin-users','admin-user-nome',{'admin-user-usuario':'qa-new-editor','admin-user-senha':'QA-test-1234','admin-user-perfil':'editor'}]
  ];
  for(const [sec,button,form,key,table,field,extra] of cases) {
    await test.step(sec,async()=>{
      await section(page,'.admin-sidebar',sec);
      await page.locator('#'+button).click();
      const title='QA '+sec;
      await fields(page,{[field]:title,...extra});
      await submit(page,'#'+form,'/api/state/'+key,'PUT');
      let row=page.locator('#'+table+' tbody tr').filter({hasText:title});
      await expect(row).toHaveCount(1);
      await row.getByRole('button',{name:/editar/i}).click();
      await fields(page,{[field]:title+' edited'});
      await submit(page,'#'+form,'/api/state/'+key,'PUT');
      row=page.locator('#'+table+' tbody tr').filter({hasText:title+' edited'});
      await expect(row).toHaveCount(1);
      if(key==='admin_users') { await expect(row.getByRole('button',{name:/editar/i})).toBeVisible(); return; }
      const response=page.waitForResponse(r=>r.url().includes('/api/state/'+key)&&r.request().method()==='PUT');
      await row.getByRole('button',{name:/excluir|remover/i}).click();
      expect((await response).status()).toBe(200);
      await expect(row).toHaveCount(0);
    });
  }
});
test('admin handles inbox, registration list, CSVs, global search and editor roles',async({page,browser})=>{
  test.setTimeout(60000);
  await adminLogin(page);
  await section(page,'.admin-sidebar','formularios');
  for(const [table,name] of [['tabela-form-contato','QA Contact'],['tabela-form-filiacao','QA Applicant'],['tabela-form-doacao','QA Donor'],['tabela-form-membro','QA support message']]) await expect(page.locator('#'+table+' tbody')).toContainText(name);
  const donation=page.locator('#tabela-form-doacao tbody tr').filter({hasText:'QA Donor'});
  const response=page.waitForResponse(r=>r.url().includes('/api/state/pedidos_doacao')&&r.request().method()==='PUT');
  await donation.locator('select').selectOption('contactado');
  expect((await response).status()).toBe(200);
  for(const id of ['btn-export-contato-csv','btn-export-filiacao-csv','btn-export-doacao-csv']) {
    const download=page.waitForEvent('download');
    await page.locator('#'+id).click();
    const file=await download;
    expect(file.suggestedFilename()).toMatch(/\.csv$/i);
    if(id==='btn-export-contato-csv') expect(require('fs').readFileSync(await file.path(),'utf8')).toContain("'=1+1");
  }
  await section(page,'.admin-sidebar','inscricoes');
  await page.fill('#busca-inscricoes','QA Visitor');
  await expect(page.locator('#tabela-inscricoes tbody')).toContainText('QA Visitor');
  await expect(page.locator('#tabela-inscricoes tbody')).toContainText('QA recado para organizacao');
  const csv=page.waitForEvent('download');
  await page.locator('#btn-export-inscricoes-csv').click();
  expect((await csv).suggestedFilename()).toMatch(/\.csv$/i);
  await page.fill('#admin-busca-global','Encontro Cultural');
  await expect(page.locator('#admin-busca-resultados')).toContainText('Encontro Cultural');
  const editor=await browser.newPage();
  try {
    await adminLogin(editor,'editor','editor123');
    for(const name of ['eventos','noticias','blog','galeria','patrocinadores']) await section(editor,'.admin-sidebar',name);
    for(const name of ['membros','documentos','institucional','utilizadores','formularios','inscricoes']) await expect(editor.locator('.admin-sidebar a[data-secao="'+name+'"]')).not.toBeVisible();
  } finally { await editor.close(); }
});

test('admin marks inbox messages, filters read records, edits institutional content and duplicates event',async({page})=>{
  test.setTimeout(60000);
  page.on('dialog',d=>d.accept());
  await adminLogin(page);
  await section(page,'.admin-sidebar','formularios');
  const row=page.locator('#tabela-form-contato tbody tr').filter({hasText:'QA Contact'});
  await expect(row).toHaveCount(1);
  const mark=page.waitForResponse(r=>r.url().includes('/api/admin/mark-read')&&r.request().method()==='POST');
  await row.locator('.btn-mark-read').click();
  expect((await mark).status()).toBe(200);
  await expect(row.locator('.btn-mark-read')).toHaveAttribute('data-lida','0');
  await page.selectOption('#filtro-form-lidas','nao_lidas');
  await expect(row).toHaveCount(0);
  await page.selectOption('#filtro-form-lidas','todas');
  await expect(row).toHaveCount(1);
  await section(page,'.admin-sidebar','institucional');
  const old=await page.locator('#inst-hero-titulo').inputValue();
  await fields(page,{'inst-hero-titulo':'QA Institutional title'});
  await submit(page,'#form-institucional','/api/state/institutional','PUT');
  const pub=await page.request.get('/api/public');
  expect((await pub.json()).institutional.homepage.titulo).toBe('QA Institutional title');
  await fields(page,{'inst-hero-titulo':old});
  await submit(page,'#form-institucional','/api/state/institutional','PUT');
  await section(page,'.admin-sidebar','eventos');
  const first=page.locator('#tabela-eventos tbody tr').filter({hasText:'Encontro Cultural'}).first();
  const dup=page.waitForResponse(r=>r.url().includes('/api/state/events')&&r.request().method()==='PUT');
  await first.getByRole('button',{name:/duplicar/i}).click();
  expect((await dup).status()).toBe(200);
  await expect(page.locator('#tabela-eventos tbody tr').filter({hasText:'Encontro Cultural'})).toHaveCount(2);
});

test('admin account controls revoke active editor session and reactivate safely',async({page,browser})=>{
  await adminLogin(page);
  const editor=await browser.newPage();
  try {
    await adminLogin(editor,'editor','editor123');
    await section(page,'.admin-sidebar','utilizadores');
    const self=page.locator('#tabela-admin-users tbody tr').filter({hasText:'Administrador'});
    await expect(self.locator('.btn-toggle-admin-user')).toHaveCount(0);
    const row=page.locator('#tabela-admin-users tbody tr').filter({hasText:'Editor'}).filter({hasNotText:'QA'});
    const deactivate=page.waitForResponse(r=>r.url().includes('/api/state/admin_users')&&r.request().method()==='PUT');
    await row.getByRole('button',{name:'Desativar',exact:true}).click();
    await page.locator('#admin-confirm-ok').click();
    expect((await deactivate).status()).toBe(200);
    await expect(row.getByRole('button',{name:'Reativar',exact:true})).toBeVisible();
    expect((await editor.request.get('/api/full')).status()).toBe(401);
    const enable=page.waitForResponse(r=>r.url().includes('/api/state/admin_users')&&r.request().method()==='PUT');
    await row.getByRole('button',{name:'Reativar',exact:true}).click();
    await page.locator('#admin-confirm-ok').click();
    expect((await enable).status()).toBe(200);
    await expect(row.getByRole('button',{name:'Desativar',exact:true})).toBeVisible();
    expect((await editor.request.get('/api/full')).status()).toBe(401);
    await adminLogin(editor,'editor','editor123');
    expect((await editor.request.get('/api/full')).status()).toBe(200);
  } finally { await editor.close(); }
});
test('past event detail remains accessible without registration button',async({page,browser})=>{
  await adminLogin(page);
  const full=await page.request.get('/api/full');
  const state=await full.json();
  const save=await page.request.put('/api/state/events',{headers:{Origin:'http://127.0.0.1:3099','If-Match':state._keyEtags.events},data:[...state.events,{id:'old-qa-event',titulo:'QA Past Event',data:'2000-01-01',inscricoesAtivas:true,publicado:true}]});
  expect(save.status()).toBe(200);
  const visitor=await browser.newPage();
  try {
    await visitor.goto('/evento.html?id=old-qa-event');
    await expect(visitor.locator('h1')).toContainText('QA Past Event');
    await expect(visitor.locator('.evento-hero')).toContainText('Evento passado');
    await expect(visitor.locator('.btn-hero-inscricao')).toHaveCount(0);
  } finally { await visitor.close(); }
});
test('gallery and sponsors remain unpublished until explicitly published',async({page})=>{
  await adminLogin(page);
  for(const [sec,button,form,key,table,titleField,check,extra] of [
    ['galeria','btn-nova-midia','form-galeria','gallery','tabela-galeria','galeria-titulo','galeria-publicado',{'galeria-url':'/img/logo.jpg','galeria-alt':'QA photo'}],
    ['patrocinadores','btn-novo-patroc','form-patroc','sponsors','tabela-patrocinadores','patroc-nome','patroc-publicado',{}]]) {
    await section(page,'.admin-sidebar',sec);
    await page.locator('#'+button).click();
    const title='QA hidden '+sec;
    await fields(page,{[titleField]:title,[check]:false,...extra});
    await submit(page,'#'+form,'/api/state/'+key,'PUT');
    const row=page.locator('#'+table+' tbody tr').filter({hasText:title});
    await expect(row).toContainText('Rascunho');
    const pub=async()=>(await (await page.request.get('/api/public')).json())[key];
    expect((await pub()).some(r=>(r.titulo||r.nome)===title)).toBe(false);
    await row.getByRole('button',{name:/editar/i}).click();
    await expect(page.locator('#'+check)).not.toBeChecked();
    await page.locator('#'+check).check();
    await submit(page,'#'+form,'/api/state/'+key,'PUT');
    await expect(row).toContainText('Publicado');
    expect((await pub()).some(r=>(r.titulo||r.nome)===title)).toBe(true);
  }
});
