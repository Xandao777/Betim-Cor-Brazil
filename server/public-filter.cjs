'use strict';
const eventoStatus = require('./evento-status.cjs');
const fs=require('fs');
const path=require('path');
function cover(record) {
  const url=String(record.imagemCapa||'');
  const match=/^\/uploads\/gallery\/([^/]+)$/.exec(url);
  if(!match)return record;
  const name=match[1];
  if(fs.existsSync(path.join(__dirname,'../uploads/gallery',name))||fs.existsSync(path.join(__dirname,'../public/media-eventos',name)))return record;
  return Object.assign({},record,{imagemCapa:''});
}

/**
 * Dados expostos em GET /api/public (sem conteúdo exclusivo de membros nem rascunhos).
 */
function filterPublic(state) {
  var s = state || {};
  return {
    events: (s.events || []).filter(function (e) {
      return e.publicado !== false;
    }).map(function (e) { return cover(eventoStatus.publicado(e)); }),
    news: (s.news || []).filter(function (n) {
      return n.publicado !== false && !n.exclusivoMembros;
    }).map(cover),
    blog: (s.blog || []).filter(function (b) {
      return b.publicado !== false;
    }),
    gallery: (s.gallery || []).filter(function (g) { return g.publicado !== false && typeof g.url === 'string' && g.url.trim() !== ''; }),
    sponsors: (s.sponsors || []).filter(function (p) { return p.publicado !== false; }),
    institutional: s.institutional || {}
  };
}

module.exports = { filterPublic: filterPublic };
