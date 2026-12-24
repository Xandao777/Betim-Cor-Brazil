'use strict';
const request=require('supertest');
const app=require('../server.cjs').app;
const domain='https://www.betimcorbrazil.com.br';
test('sitemap uses absolute official domain and home canonical path, not private pages',async()=>{
  const r=await request(app).get('/sitemap.xml').expect(200);
  expect(r.text).toContain('<loc>'+domain+'/</loc>');
  expect(r.text).toContain(domain+'/eventos.html');
  expect(r.text).not.toContain('up.railway.app');
  expect(r.text).not.toContain('area-membros.html');
  expect(r.text).not.toContain('/admin/');
  const bot=await request(app).get('/robots.txt').expect(200);
  expect(bot.text).toContain('Sitemap: '+domain+'/sitemap.xml');
});
test('home and details expose canonical and metadata on initial HTTP, no JavaScript needed',async()=>{
  const home=await request(app).get('/').expect(200);
  expect(home.text).toContain('rel="canonical" href="'+domain+'/"');
  expect(home.text).toContain('application/ld+json');
  expect(home.text).toContain('"@type":"Organization"');
  const detail=await request(app).get('/evento.html?id=1').expect(200);
  expect(detail.text).toContain('rel="canonical" href="'+domain+'/evento.html?id=1"');
  expect(detail.text).toContain('<title>Encontro Cultural');
  expect(detail.text).toContain('property="og:image" content="'+domain+'/img/logo.jpg"');
});
test('private and nonexistent pages carry noindex; draft content not leaked',async()=>{
  const members=await request(app).get('/area-membros.html').expect(200);
  expect(members.headers['x-robots-tag']).toContain('noindex');
  expect((await request(app).get('/admin/index.html').expect(200)).headers['x-robots-tag']).toContain('noindex');
  const missing=await request(app).get('/evento.html?id=missing-xyz').expect(404);
  expect(missing.headers['x-robots-tag']).toContain('noindex');
  const privateNews=await request(app).get('/noticia.html?id=2').expect(404);
  expect(privateNews.headers['x-robots-tag']).toContain('noindex');
  expect(privateNews.text).not.toContain('Assembleia geral');
});
test('public covers are served from packaged assets and missing paths do not become broken OG images',async()=>{
  const img=await request(app).get('/uploads/gallery/1795100140802-0.jpg').expect(200);
  expect(img.headers['content-type']).toContain('image/jpeg');
  const {filterPublic}=require('../server/public-filter.cjs');
  const published=filterPublic({events:[
    {id:'exists',publicado:true,imagemCapa:'/uploads/gallery/1795100140802-0.jpg'},
    {id:'missing',publicado:true,imagemCapa:'/uploads/gallery/dont-exist-qa.jpg'}
  ]});
  expect(published.events[0].imagemCapa).toContain('1795100140802-0.jpg');
  expect(published.events[1].imagemCapa).toBe('');
});
test('metadata escapes untrusted text and untrusted canonical override is ignored',()=>{
  const seo=require('../server/seo.cjs');
  const siteUrl=require('../server/site-url.cjs');
  const previous=process.env.SITE_CANONICAL_URL;
  try{
    process.env.SITE_CANONICAL_URL='javascript:alert(1)';
    expect(siteUrl.origin()).toBe(domain);
    const html=seo.render('<html><head><title>old</title></head></html>','/evento.html',{id:'qa',titulo:'QA " title',descricao:'<b>text</b> & quotes',imagemCapa:'javascript:alert(1)'});
    expect(html).toContain('QA &quot; title');
    expect(html).not.toContain('javascript:alert');
    expect(html).toContain('text &amp; quotes');
  } finally { if(previous===undefined)delete process.env.SITE_CANONICAL_URL; else process.env.SITE_CANONICAL_URL=previous; }
});
