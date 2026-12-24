(function () {
  'use strict';
  var root=document.documentElement;
  var key='betim-acessibilidade-v1';
  var sizes=[100,125,150,175,200];
  var defaults={size:100,contrast:false,motion:false};
  var state=Object.assign({},defaults);
  try {
    var saved=JSON.parse(localStorage.getItem(key)||'{}');
    if(sizes.indexOf(saved.size)!==-1)state.size=saved.size;
    state.contrast=saved.contrast===true;
    state.motion=saved.motion===true;
  } catch(_e){}
  var toolbar=document.createElement('aside');
  toolbar.className='a11y-bar';
  toolbar.setAttribute('aria-label','Recursos de acessibilidade');
  toolbar.innerHTML='<div class="a11y-wrap"><button type="button" id="a11y-toggle" class="a11y-toggle" aria-expanded="false" aria-controls="a11y-panel"><span aria-hidden="true">Aa</span> Acessibilidade</button><div id="a11y-panel" class="a11y-panel" role="group" aria-label="Preferências de acessibilidade" hidden><button type="button" id="a11y-minus" aria-label="Diminuir texto">Diminuir texto</button><span id="a11y-size" role="status" aria-live="polite"></span><button type="button" id="a11y-plus" aria-label="Aumentar texto">Aumentar texto</button><button type="button" id="a11y-contrast" aria-pressed="false">Alto contraste</button><button type="button" id="a11y-motion" aria-pressed="false">Reduzir movimento</button><button type="button" id="a11y-reset">Restaurar configurações</button><p class="a11y-hint">Use Tab para navegar e Enter para selecionar. O site funciona com leitores de tela e zoom do navegador.</p></div></div>';
  var host=document.querySelector('.admin-conteudo');
  var login=document.querySelector('.admin-login-box');
  if(host) host.prepend(toolbar);
  else if(login) login.prepend(toolbar);
  else {
    var skip=document.querySelector('.skip-link');
    if(skip)skip.insertAdjacentElement('afterend',toolbar);
    else document.body.prepend(toolbar);
  }
  var toggle=toolbar.querySelector('#a11y-toggle'),panel=toolbar.querySelector('#a11y-panel');
  var minus=toolbar.querySelector('#a11y-minus'),plus=toolbar.querySelector('#a11y-plus');
  var contrast=toolbar.querySelector('#a11y-contrast'),motion=toolbar.querySelector('#a11y-motion');
  var size=toolbar.querySelector('#a11y-size');
  function apply(){
    root.setAttribute('data-text-size',String(state.size));
    if(state.contrast)root.setAttribute('data-contrast','high');else root.removeAttribute('data-contrast');
    if(state.motion)root.setAttribute('data-reduced-motion','true');else root.removeAttribute('data-reduced-motion');
    minus.disabled=state.size===sizes[0];plus.disabled=state.size===sizes[sizes.length-1];
    size.textContent='Texto '+state.size+'%';
    contrast.setAttribute('aria-pressed',String(state.contrast));
    motion.setAttribute('aria-pressed',String(state.motion));
    try{localStorage.setItem(key,JSON.stringify(state));}catch(_e){}
  }
  function close(){
    panel.hidden=true;toggle.setAttribute('aria-expanded','false');toggle.focus();
  }
  toggle.addEventListener('click',function(){
    panel.hidden=!panel.hidden;
    toggle.setAttribute('aria-expanded',String(!panel.hidden));
  });
  minus.addEventListener('click',function(){state.size=sizes[Math.max(0,sizes.indexOf(state.size)-1)];apply();});
  plus.addEventListener('click',function(){state.size=sizes[Math.min(sizes.length-1,sizes.indexOf(state.size)+1)];apply();});
  contrast.addEventListener('click',function(){state.contrast=!state.contrast;apply();});
  motion.addEventListener('click',function(){state.motion=!state.motion;apply();});
  toolbar.querySelector('#a11y-reset').addEventListener('click',function(){state=Object.assign({},defaults);apply();});
  document.addEventListener('keydown',function(e){if(e.key==='Escape'&&!panel.hidden)close();});
  apply();
})();
