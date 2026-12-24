'use strict';
function hojeBetim(now) {
  return new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Sao_Paulo',year:'numeric',month:'2-digit',day:'2-digit'}).format(now || new Date());
}
function realizado(evento, hoje) {
  return !!(evento && evento.data && String(evento.data) < (hoje || hojeBetim()));
}
function publicado(evento, hoje) {
  const past=realizado(evento,hoje);
  return Object.assign({},evento,{realizado:past,inscricoesAtivas:!past && evento.inscricoesAtivas!==false});
}
module.exports={hojeBetim,realizado,publicado};
