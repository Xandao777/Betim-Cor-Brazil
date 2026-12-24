'use strict';
const siteUrl=require('./site-url.cjs');
const sanitizeHtml=require('sanitize-html');
const staticPages=['/','/eventos.html','/noticias.html','/blog.html','/galeria.html','/contato.html','/voluntariado.html','/filiacao.html','/doar.html','/privacidade.html'];
const details={'/evento.html':'events','/noticia.html':'news','/blog-post.html':'blog'};
function esc(value) {return String(value==null?'':value).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');}
function plain(value) {
  return sanitizeHtml(String(value||''),{allowedTags:[],allowedAttributes:{}})
    .replace(/&amp;/g,'&').replace(/&quot;/g,'"').replace(/&#39;|&#x27;/g,"'").replace(/&lt;/g,'<').replace(/&gt;/g,'>')
    .replace(/\s+/g,' ').trim().slice(0,200);
}
function metadata(html,path,record) {
  let title=(html.match(/<title>([^<]*)<\/title>/i)||[])[1]||'Betim Cor Brazil';
  let description=(html.match(/<meta name="description" content="([^"]*)"/i)||[])[1]||'Associação Cultural Afro-Brasileira Betim Cor Brazil.';
  let image=siteUrl.absolute('/img/logo.jpg');
  let ogType='website',ogTitle=title;
  if(path==='/') {
    title='Betim Cor Brazil | Associação de Cultura Afro-Brasileira em Betim';
    description='Conheça a Betim Cor Brazil, associação cultural afro-brasileira fundada em 1995 em Betim (MG). História, igualdade racial, eventos e participação comunitária.';
    ogTitle=title;
  }
  if(record) {
    const name=plain(record.titulo)||'Betim Cor Brazil';
    title=name+' | Betim Cor Brazil';
    ogTitle=name;
    description=plain(record.descricao||record.resumo||record.conteudo)||description;
    image=siteUrl.absolute(record.imagemCapa||'/img/logo.jpg')||image;
    ogType='article';
    path+='?id='+encodeURIComponent(String(record.id));
  }
  return {title,description,image,ogTitle,ogType,canonical:siteUrl.absolute(path)};
}
function metaTag(html,attr,name,value) {
  const tag='<meta '+attr+'="'+name+'" content="'+esc(value)+'">';
  const re=new RegExp('<meta\\s+'+attr+'="'+name+'"[^>]*>','i');
  if(re.test(html))return html.replace(re,()=>tag);
  return html.replace('</head>',()=>tag+'\n</head>');
}
function organization() {
  return {'@context':'https://schema.org','@type':'Organization',name:'Associação Cultural Afro-Brasileira Betim Cor BraZil',alternateName:'Betim Cor Brazil',url:siteUrl.absolute('/'),logo:siteUrl.absolute('/img/logo.jpg'),foundingDate:'1995-11-10',address:{'@type':'PostalAddress',addressLocality:'Betim',addressRegion:'MG',addressCountry:'BR'},sameAs:['https://www.instagram.com/betimcorbrazil/','https://www.youtube.com/@betimcorbrazil']};
}
function render(html,path,record) {
  const m=metadata(html,path,record);
  html=html.replace(/<title>[^<]*<\/title>/i,()=>'<title>'+esc(m.title)+'</title>');
  html=metaTag(html,'name','description',m.description);
  for(const [name,value] of Object.entries({'og:title':m.ogTitle,'og:description':m.description,'og:image':m.image,'og:type':m.ogType,'og:url':m.canonical,'og:site_name':'Betim Cor Brazil'}))html=metaTag(html,'property',name,value);
  for(const [name,value] of Object.entries({'twitter:card':'summary_large_image','twitter:title':m.ogTitle,'twitter:description':m.description,'twitter:image':m.image}))html=metaTag(html,'name',name,value);
  html=html.replace(/<link\s+rel="canonical"[^>]*>/gi,'');
  html=html.replace('</head>',()=>'<link rel="canonical" href="'+esc(m.canonical)+'">\n</head>');
  if(path==='/') html=html.replace('</head>',()=>'<script type="application/ld+json">'+JSON.stringify(organization()).replace(/</g,'\\u003c')+'</script>\n</head>');
  return html;
}
function sitemapPaths(pub) {
  const result=staticPages.slice();
  for(const [p,k] of Object.entries(details)) for(const r of pub[k]||[]) if(r.id!=null&&String(r.id)!=='')result.push(p+'?id='+encodeURIComponent(String(r.id)));
  return [...new Set(result)];
}
module.exports={staticPages,details,render,sitemapPaths,esc};
