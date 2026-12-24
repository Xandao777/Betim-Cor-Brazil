(async function () {
  'use strict';

  var D = window.DadosSite;
  if (!D) return;

  /** Sempre validar o cookie HttpOnly no servidor — não confiar só no sessionStorage (ex.: localhost vs 127.0.0.1 ou cookie expirado). */
  var sessao = null;
  try {
    var rs = await fetch('/api/auth/admin/session', { credentials: 'include' });
    if (rs.ok) {
      var sd = await rs.json();
      sessao = { nome: sd.nome, perfil: sd.perfil, usuario: sd.usuario };
      try {
        sessionStorage.setItem('site_admin_profile', JSON.stringify(sessao));
      } catch (e) {}
    }
  } catch (e) {}
  if (!sessao) {
    try {
      sessionStorage.removeItem('site_admin_profile');
    } catch (e2) {}
    window.location.href = 'index.html';
    return;
  }

  document.querySelectorAll('.admin-sidebar .sair a').forEach(function (a) {
    a.addEventListener('click', function (e) {
      e.preventDefault();
      fetch('/api/auth/logout-admin', { method: 'POST', credentials: 'include' }).then(function () {
        sessionStorage.removeItem('site_admin_profile');
        window.location.href = 'index.html';
      });
    });
  });

  var perfil = sessao.perfil || 'editor';
  var isAdmin = perfil === 'admin';

  function errSave(e) {
    var msg = (e && e.message) ? e.message : String(e);
    if (window.SiteToast) window.SiteToast.error(msg);
    else alert(msg);
  }

  function toastOk(msg) {
    if (window.SiteToast) window.SiteToast.success(msg);
    else alert(msg);
  }

  function toastWarn(msg) {
    if (window.SiteToast) window.SiteToast.info(msg);
    else alert(msg);
  }

  // Mostrar usuário e esconder itens restritos a admin
  var infoEl = document.getElementById('admin-usuario-info');
  if (infoEl) infoEl.textContent = sessao.nome + ' · ' + perfil;
  var saudacaoEl = document.getElementById('admin-saudacao');
  if (saudacaoEl) {
    var horaAtual = new Date().getHours();
    var saudacao = 'Olá';
    if (horaAtual < 12) saudacao = 'Bom dia';
    else if (horaAtual < 19) saudacao = 'Boa tarde';
    else saudacao = 'Boa noite';
    var primeiroNome = String(sessao.nome || '').split(/\s+/)[0] || sessao.nome || '';
    saudacaoEl.textContent = saudacao + ', ' + primeiroNome;
    saudacaoEl.hidden = false;
  }
  var sidebar = document.querySelector('.admin-sidebar');
  if (sidebar && !isAdmin) {
    [].slice.call(sidebar.querySelectorAll('a[data-secao]')).forEach(function (a) {
      var secao = a.getAttribute('data-secao');
      if (
        secao === 'formularios' ||
        secao === 'inscricoes' ||
        secao === 'membros' ||
        secao === 'documentos' ||
        secao === 'institucional'
      ) {
        a.style.display = 'none';
      }
    });
  }

  D.ready.then(function () {

  function id() { return Math.random().toString(36).slice(2, 10); }

  function uploadImagemGaleria(file) {
    var fd = new FormData();
    fd.append('file', file);
    return fetch('/api/upload/gallery', { method: 'POST', body: fd, credentials: 'include' }).then(function (res) {
      return res.json().then(function (j) {
        if (!res.ok) throw new Error(j.error || res.statusText);
        return j.url;
      });
    });
  }

  function countInscritosEvento(eventoId) {
    return (D.getInscricoes() || []).filter(function (i) {
      return String(i.eventoId || '') === String(eventoId || '');
    }).length;
  }

  function escHtml(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  /** Atribuída dentro de `if (isAdmin)` — referência estável para o menu lateral. */
  var renderDocumentos = function () {};

  // Navegação entre seções
  document.querySelectorAll('.admin-sidebar a[data-secao]').forEach(function (link) {
    link.addEventListener('click', function (e) {
      e.preventDefault();
      var secao = this.getAttribute('data-secao');
      document.querySelectorAll('.admin-sidebar a[data-secao]').forEach(function (a) { a.classList.remove('ativo'); a.removeAttribute('aria-current'); });
      this.classList.add('ativo');
      this.setAttribute('aria-current', 'page');
      var navSidebar = document.querySelector('.admin-sidebar');
      var navToggle = document.getElementById('admin-menu-toggle');
      if (navSidebar) navSidebar.classList.remove('admin-sidebar--open');
      if (navToggle) navToggle.setAttribute('aria-expanded', 'false');
      document.querySelectorAll('.admin-secao').forEach(function (s) { s.classList.remove('ativo'); });
      var el = document.getElementById('secao-' + secao);
      if (el) el.classList.add('ativo');
      if (secao === 'dashboard') (window.AdminPainel ? window.AdminPainel.atualizarDashboard : atualizarDashboard)();
      if (secao === 'formularios') (window.AdminPainel ? window.AdminPainel.renderFormularios : renderFormularios)();
      if (secao === 'inscricoes') renderInscricoes();
      if (secao === 'institucional' && isAdmin) carregarFormInstitucional();
      if (secao === 'patrocinadores') renderPatrocinadores();
      if (secao === 'galeria') renderGaleria();
      if (secao === 'documentos' && isAdmin) renderDocumentos();
      if (secao === 'blog') renderBlog();
    });
  });

  document.querySelectorAll('[data-admin-section]').forEach(function (button) {
    var link = document.querySelector('.admin-sidebar a[data-secao="' + button.getAttribute('data-admin-section') + '"]');
    if (!link || link.style.display === 'none') { button.hidden = true; return; }
    button.addEventListener('click', function () { link.click(); });
  });

  function atualizarDashboard() {
    var events = D.getEvents() || [];
    var news = D.getNews() || [];
    var members = D.getMembers() || [];
    var sponsors = D.getSponsors() || [];
    var elE = document.getElementById('dashboard-events-count');
    var elN = document.getElementById('dashboard-news-count');
    var elM = document.getElementById('dashboard-members-count');
    var elS = document.getElementById('dashboard-sponsors-count');
    if (elE) elE.textContent = String(events.length);
    if (elN) elN.textContent = String(news.length);
    if (elM) elM.textContent = String(members.length);
    if (elS) elS.textContent = String(sponsors.length);
    var cCont = D.getMensagensContato ? D.getMensagensContato() : [];
    var cFil = D.getPedidosFiliacao ? D.getPedidosFiliacao() : [];
    var cDoa = D.getPedidosDoacao ? D.getPedidosDoacao() : [];
    var cMem = D.getMensagensMembros ? D.getMensagensMembros() : [];
    var elC = document.getElementById('dashboard-contato-count');
    var elF = document.getElementById('dashboard-filiacao-count');
    var elD = document.getElementById('dashboard-doacao-count');
    var elMm = document.getElementById('dashboard-membro-msg-count');
    if (elC) elC.textContent = String((cCont || []).length);
    if (elF) elF.textContent = String((cFil || []).length);
    if (elD) elD.textContent = String((cDoa || []).length);
    if (elMm) elMm.textContent = String((cMem || []).length);
    var ins = D.getInscricoes ? D.getInscricoes() : [];
    var elIns = document.getElementById('dashboard-inscricoes-count');
    if (elIns) elIns.textContent = String((ins || []).length);
  }
  atualizarDashboard();

  function formatarDataHoraIso(iso) {
    if (!iso) return '—';
    try {
      return new Date(iso).toLocaleString('pt-BR');
    } catch (e) {
      return String(iso);
    }
  }

  function formatInteressesFiliacao(p) {
    var i = p.interesses || {};
    var parts = [];
    if (i.militante) parts.push('Militante');
    if (i.voluntarioProfissional) parts.push('Voluntário' + (p.areaProfissional ? ' (' + p.areaProfissional + ')' : ''));
    if (i.apoioNoticias) parts.push('Apoio/notícias');
    return parts.join(' · ') || '—';
  }

  function renderFormularios() {
    var cont = (D.getMensagensContato && D.getMensagensContato()) || [];
    var fil = (D.getPedidosFiliacao && D.getPedidosFiliacao()) || [];
    var doa = (D.getPedidosDoacao && D.getPedidosDoacao()) || [];
    var mem = (D.getMensagensMembros && D.getMensagensMembros()) || [];

    var tbC = document.querySelector('#tabela-form-contato tbody');
    var vazioC = document.getElementById('form-contato-vazio');
    var acoesC = document.getElementById('form-contato-acoes');
    if (tbC) {
      var rowsC = cont.slice().reverse().map(function (m) {
        return '<tr><td>' + escHtml(formatarDataHoraIso(m.criadoEm)) + '</td><td>' + escHtml(m.nome) + '</td><td>' + escHtml(m.email) + '</td><td>' + escHtml(m.assunto) + '</td><td class="admin-celula-texto">' + escHtml(m.mensagem) + '</td></tr>';
      }).join('');
      tbC.innerHTML = rowsC || '';
      if (vazioC) vazioC.style.display = cont.length ? 'none' : 'block';
      if (acoesC) acoesC.style.display = isAdmin && cont.length ? 'block' : 'none';
    }

    var tbF = document.querySelector('#tabela-form-filiacao tbody');
    var vazioF = document.getElementById('form-filiacao-vazio');
    var acoesF = document.getElementById('form-filiacao-acoes');
    if (tbF) {
      tbF.innerHTML = fil.slice().reverse().map(function (p) {
        var wa = p.whatsappLink
          ? '<a href="' + escHtml(p.whatsappLink) + '" target="_blank" rel="noopener">' + escHtml(p.whatsapp || 'WhatsApp') + '</a>'
          : escHtml(p.whatsapp || '—');
        return '<tr><td>' + escHtml(formatarDataHoraIso(p.criadoEm)) + '</td><td>' + escHtml(p.nomeCompleto || '—') + '</td><td>' + escHtml(p.email) + '</td><td>' + wa + '</td><td>' + escHtml(formatInteressesFiliacao(p)) + '<br><small>' + escHtml(p.bairroCidade || '') + ' · ' + escHtml(p.dataNascimento || '') + '</small></td><td class="admin-celula-texto">' + escHtml(p.historico || '') + '</td><td></td></tr>';
      }).join('');
      if (vazioF) vazioF.style.display = fil.length ? 'none' : 'block';
      if (acoesF) acoesF.style.display = isAdmin && fil.length ? 'block' : 'none';
    }

    var tbD = document.querySelector('#tabela-form-doacao tbody');
    var vazioD = document.getElementById('form-doacao-vazio');
    var acoesD = document.getElementById('form-doacao-acoes');
    if (tbD) {
      tbD.innerHTML = doa
        .slice()
        .reverse()
        .map(function (p, revIdx) {
          var vr = p.valorReais != null ? String(p.valorReais) : '—';
          var est = p.estado || 'pendente';
          var realIdx = doa.length - 1 - revIdx;
          var opts = ['pendente', 'contactado', 'concluido']
            .map(function (s) {
              return (
                '<option value="' +
                s +
                '"' +
                (est === s ? ' selected' : '') +
                '>' +
                s +
                '</option>'
              );
            })
            .join('');
          return (
            '<tr><td>' +
            escHtml(formatarDataHoraIso(p.criadoEm)) +
            '</td><td>' +
            escHtml(p.nome || '—') +
            '</td><td>' +
            escHtml(p.email) +
            '</td><td>' +
            escHtml(vr) +
            '</td><td><select class="select-estado-doacao" data-idx="' +
            realIdx +
            '" aria-label="Estado do pedido">' +
            opts +
            '</select></td></tr>'
          );
        })
        .join('');
      tbD.querySelectorAll('.select-estado-doacao').forEach(function (sel) {
        sel.addEventListener('change', function () {
          var ix = parseInt(this.getAttribute('data-idx'), 10);
          var list = (D.getPedidosDoacao && D.getPedidosDoacao()) || [];
          if (isNaN(ix) || ix < 0 || ix >= list.length) return;
          list[ix] = Object.assign({}, list[ix], { estado: this.value });
          D.setPedidosDoacao(list).catch(errSave);
        });
      });
      if (vazioD) vazioD.style.display = doa.length ? 'none' : 'block';
      if (acoesD) acoesD.style.display = isAdmin && doa.length ? 'block' : 'none';
    }

    var tbM = document.querySelector('#tabela-form-membro tbody');
    var vazioM = document.getElementById('form-membro-vazio');
    var acoesM = document.getElementById('form-membro-acoes');
    if (tbM) {
      tbM.innerHTML = mem.slice().reverse().map(function (x) {
        var tipoLabel = x.tipo === 'voluntariado' ? 'Voluntariado' : (x.tipo === 'suporte' ? 'Suporte' : escHtml(x.tipo));
        var det = '';
        if (x.tipo === 'voluntariado') {
          det = (x.area ? 'Área: ' + escHtml(x.area) + ' · ' : '') + escHtml(x.mensagem || '');
        } else {
          det = 'Assunto: ' + escHtml(x.assunto || '') + ' · ' + escHtml(x.mensagem || '');
        }
        var who = escHtml(x.membroNome || '') + (x.membroUsuario ? ' <small>(' + escHtml(x.membroUsuario) + ')</small>' : '');
        return '<tr><td>' + escHtml(formatarDataHoraIso(x.criadoEm)) + '</td><td>' + tipoLabel + '</td><td>' + who + '</td><td class="admin-celula-texto">' + det + '</td></tr>';
      }).join('');
      if (vazioM) vazioM.style.display = mem.length ? 'none' : 'block';
      if (acoesM) acoesM.style.display = isAdmin && mem.length ? 'block' : 'none';
    }
    atualizarDashboard();
  }

  var btnLimparCont = document.getElementById('btn-limpar-contato');
  if (btnLimparCont) {
    btnLimparCont.addEventListener('click', function () {
      if (!isAdmin) return;
      if (!confirm('Apagar todas as mensagens de contato?')) return;
      D.setMensagensContato([]).then(function () { return D.refresh(); }).then(renderFormularios).catch(errSave);
    });
  }
  var btnLimparFil = document.getElementById('btn-limpar-filiacao');
  if (btnLimparFil) {
    btnLimparFil.addEventListener('click', function () {
      if (!isAdmin) return;
      if (!confirm('Apagar todas as fichas de filiação?')) return;
      D.setPedidosFiliacao([]).then(function () { return D.refresh(); }).then(renderFormularios).catch(errSave);
    });
  }
  var btnLimparDoa = document.getElementById('btn-limpar-doacao');
  if (btnLimparDoa) {
    btnLimparDoa.addEventListener('click', function () {
      if (!isAdmin) return;
      if (!confirm('Apagar todos os pedidos de doação registados?')) return;
      D.setPedidosDoacao([]).then(function () { return D.refresh(); }).then(renderFormularios).catch(errSave);
    });
  }
  var btnLimparMem = document.getElementById('btn-limpar-membro-msg');
  if (btnLimparMem) {
    btnLimparMem.addEventListener('click', function () {
      if (!isAdmin) return;
      if (!confirm('Apagar todas as mensagens de membros (voluntariado e suporte)?')) return;
      D.setMensagensMembros([]).then(function () { return D.refresh(); }).then(renderFormularios).catch(errSave);
    });
  }

  function carregarFormInstitucional() {
    if (!isAdmin) return;
    var formInst = document.getElementById('form-institucional');
    if (!formInst) return;
    var inst = D.getInstitutional() || {};
    var hp = inst.homepage || {};
    var vol = inst.voluntariado || {};
    var cont = inst.contato || {};
    var cartoes = Array.isArray(vol.cartoes) && vol.cartoes.length ? vol.cartoes : [
      { titulo: 'Inscreva-se em eventos', texto: 'Muitos eventos precisam de voluntários.', linkUrl: 'eventos.html', linkLabel: 'Ver eventos' },
      { titulo: 'Entre em contato', texto: 'Use o formulário de contato para se candidatar como voluntário.', linkUrl: 'contato.html', linkLabel: 'Formulário de contato' },
      { titulo: 'Workshop de voluntários', texto: 'Participe do nosso workshop de formação para voluntários.', linkUrl: 'eventos.html', linkLabel: 'Ver datas na agenda' }
    ];
    function setVal(id, val) {
      var el = document.getElementById(id);
      if (el) el.value = val == null ? '' : val;
    }
    setVal('inst-hero-titulo', hp.titulo || 'Bem-vindo à nossa Associação');
    setVal('inst-hero-subtitulo', hp.subtitulo || 'Unindo pessoas, fortalecendo a comunidade e transformando vidas.');
    setVal('inst-hero-btn1-texto', hp.btn1Texto || 'Conheça-nos');
    setVal('inst-hero-btn1-url', hp.btn1Url || 'index.html#nos');
    setVal('inst-hero-btn2-texto', hp.btn2Texto || 'Fazer doação');
    setVal('inst-hero-btn2-url', hp.btn2Url || 'doar.html');
    setVal('inst-hero-imagem', hp.imagemFundo || '');
    document.getElementById('inst-historia').value = inst.historia || '';
    document.getElementById('inst-missao').value = inst.missao || '';
    document.getElementById('inst-visao').value = inst.visao || '';
    document.getElementById('inst-objetivos').value = Array.isArray(inst.objetivos) ? inst.objetivos.join('\n') : (inst.objetivos || '');
    document.getElementById('inst-email').value = inst.email || '';
    document.getElementById('inst-telefone').value = inst.telefone || '';
    document.getElementById('inst-facebook').value = inst.facebook || '';
    document.getElementById('inst-instagram').value = inst.instagram || '';
    document.getElementById('inst-youtube').value = inst.youtube || '';
    setVal('inst-vol-intro', vol.intro || 'Saiba como participar das atividades e contribuir com os projetos da associação.');
    [1, 2, 3].forEach(function (n) {
      var c = cartoes[n - 1] || {};
      setVal('inst-vol-card' + n + '-titulo', c.titulo);
      setVal('inst-vol-card' + n + '-texto', c.texto);
      setVal('inst-vol-card' + n + '-link-label', c.linkLabel);
      setVal('inst-vol-card' + n + '-link-url', c.linkUrl);
    });
    setVal(
      'inst-vol-contribuir',
      Array.isArray(vol.contribuir) && vol.contribuir.length
        ? vol.contribuir.join('\n')
        : [
            'Apoio em eventos (recepção, organização, divulgação)',
            'Projetos sociais e culturais (oficinas, palestras, acompanhamento)',
            'Comunicação e redes sociais',
            'Manutenção e infraestrutura da sede (quando necessário)'
          ].join('\n')
    );
    setVal('inst-vol-cta-texto', vol.ctaTexto || 'Quero ser voluntário');
    setVal('inst-vol-cta-url', vol.ctaUrl || 'contato.html');
    setVal('inst-contato-intro', cont.intro || 'Envie dúvidas, sugestões ou solicitações pelo formulário abaixo.');
    setVal(
      'inst-contato-assuntos',
      Array.isArray(cont.assuntos) && cont.assuntos.length
        ? cont.assuntos
            .map(function (a) {
              return String(a.value || '').trim() + '|' + String(a.label || a.value || '').trim();
            })
            .join('\n')
        : 'duvida|Dúvida\nsugestao|Sugestão\nsolicitacao|Solicitação / Inscrição\noutro|Outro'
    );
    var pixChave = document.getElementById('inst-pix-chave');
    var pixTit = document.getElementById('inst-pix-titular');
    var pixQr = document.getElementById('inst-pix-qr');
    if (pixChave) pixChave.value = inst.pixChave || '';
    if (pixTit) pixTit.value = inst.pixTitular || '';
    if (pixQr) pixQr.value = inst.pixQrUrl || '';
  }

  function parseAssuntosInstitucional(text) {
    return String(text || '')
      .split('\n')
      .map(function (line) {
        line = line.trim();
        if (!line) return null;
        var parts = line.split('|');
        var value = (parts[0] || '').trim();
        var label = (parts[1] || parts[0] || '').trim();
        if (!value) return null;
        return { value: value, label: label };
      })
      .filter(Boolean);
  }

  function buildInstitutionalFromForm() {
    var inst = D.getInstitutional() || {};
    var objetivos = document
      .getElementById('inst-objetivos')
      .value.split('\n')
      .map(function (s) {
        return s.trim();
      })
      .filter(Boolean);
    function val(id) {
      var el = document.getElementById(id);
      return el ? el.value.trim() : '';
    }
    function readVolCard(n) {
      return {
        titulo: val('inst-vol-card' + n + '-titulo'),
        texto: val('inst-vol-card' + n + '-texto'),
        linkLabel: val('inst-vol-card' + n + '-link-label'),
        linkUrl: val('inst-vol-card' + n + '-link-url')
      };
    }
    var assuntosParsed = parseAssuntosInstitucional(val('inst-contato-assuntos'));
    if (!assuntosParsed.length) {
      assuntosParsed = [
        { value: 'duvida', label: 'Dúvida' },
        { value: 'sugestao', label: 'Sugestão' },
        { value: 'solicitacao', label: 'Solicitação / Inscrição' },
        { value: 'outro', label: 'Outro' }
      ];
    }
    return Object.assign({}, inst, {
      homepage: {
        titulo: val('inst-hero-titulo'),
        subtitulo: val('inst-hero-subtitulo'),
        btn1Texto: val('inst-hero-btn1-texto'),
        btn1Url: val('inst-hero-btn1-url'),
        btn2Texto: val('inst-hero-btn2-texto'),
        btn2Url: val('inst-hero-btn2-url'),
        imagemFundo: val('inst-hero-imagem')
      },
      historia: val('inst-historia'),
      missao: val('inst-missao'),
      visao: val('inst-visao'),
      objetivos: objetivos,
      email: val('inst-email'),
      telefone: val('inst-telefone'),
      facebook: val('inst-facebook'),
      instagram: val('inst-instagram'),
      youtube: val('inst-youtube'),
      voluntariado: {
        intro: val('inst-vol-intro'),
        cartoes: [readVolCard(1), readVolCard(2), readVolCard(3)],
        contribuir: val('inst-vol-contribuir')
          .split('\n')
          .map(function (s) {
            return s.trim();
          })
          .filter(Boolean),
        ctaTexto: val('inst-vol-cta-texto'),
        ctaUrl: val('inst-vol-cta-url')
      },
      contato: {
        intro: val('inst-contato-intro'),
        assuntos: assuntosParsed
      },
      pixChave: val('inst-pix-chave'),
      pixTitular: val('inst-pix-titular'),
      pixQrUrl: val('inst-pix-qr')
    });
  }

  function exportInscricoesCsv() {
    var list = D.getInscricoes() || [];
    var filtro = document.getElementById('filtro-inscricao-evento');
    var filtroVal = filtro ? filtro.value : '';
    if (filtroVal) {
      list = list.filter(function (i) {
        return String(i.eventoId || '') === String(filtroVal);
      });
    }
    var header = ['dataInscricao', 'eventoTitulo', 'eventoData', 'origem', 'nome', 'email', 'telefone', 'membroUsuario'];
    var csvCell = window.SiteCsv.csvCell;
    var rows = [header.join(';')];
    list.forEach(function (i) {
      rows.push(
        [
          i.dataInscricao,
          i.eventoTitulo,
          i.eventoData,
          i.membroUsuario ? 'associado' : 'publico',
          i.nome,
          i.email,
          i.telefone,
          i.membroUsuario
        ]
          .map(csvCell)
          .join(';')
      );
    });
    var blob = new Blob(['\ufeff' + rows.join('\r\n')], { type: 'text/csv;charset=utf-8' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'inscricoes-' + new Date().toISOString().slice(0, 10) + '.csv';
    a.click();
    URL.revokeObjectURL(a.href);
    toastOk('CSV exportado.');
  }

  var btnExportCsv = document.getElementById('btn-export-inscricoes-csv');
  if (btnExportCsv) {
    btnExportCsv.addEventListener('click', exportInscricoesCsv);
  }

  // ---- EVENTOS ----
  var formEventoCard = document.getElementById('form-evento-card');
  var formEvento = document.getElementById('form-evento');
  var eventoCapaAtual = '';
  var eventoCapaRemovida = false;

  function atualizarPreviewCapaEvento(url) {
    var box = document.getElementById('evento-capa-preview');
    var btnRem = document.getElementById('evento-capa-remover');
    if (!box) return;
    if (!url) {
      box.style.display = 'none';
      box.innerHTML = '';
      if (btnRem) btnRem.style.display = 'none';
      return;
    }
    box.style.display = 'block';
    box.innerHTML =
      '<img src="' + attrSafe(url) + '" alt="Pré-visualização da capa" style="max-width:100%;max-height:180px;border-radius:12px;object-fit:cover;">';
    if (btnRem) btnRem.style.display = 'inline-block';
  }

  function limparCamposCapaEvento(removerDefinitivo) {
    if (removerDefinitivo) eventoCapaRemovida = true;
    eventoCapaAtual = '';
    var fileEl = document.getElementById('evento-capa-file');
    var urlEl = document.getElementById('evento-capa-url');
    if (fileEl) fileEl.value = '';
    if (urlEl) urlEl.value = '';
    atualizarPreviewCapaEvento('');
  }
  function moverEvento(id, dir) {
    var list = (D.getEvents() || []).slice();
    var i = list.findIndex(function (x) { return x.id === id; });
    if (i < 0) return;
    var j = i + dir;
    if (j < 0 || j >= list.length) return;
    var tmp = list[i];
    list[i] = list[j];
    list[j] = tmp;
    D.setEvents(list).then(renderEventos).catch(errSave);
  }
  function renderEventos() {
    var tbody = document.querySelector('#tabela-eventos tbody');
    if (!tbody) return;
    var list = D.getEvents() || [];
    tbody.innerHTML = list.map(function (e, idx) {
      var ins = countInscritosEvento(e.id);
      var ver =
        '<a href="../evento.html?id=' +
        encodeURIComponent(e.id || '') +
        '" class="btn btn-outline btn-sm" target="_blank" rel="noopener">Ver</a> ';
      var ordem =
        '<button type="button" class="btn btn-outline btn-sm btn-evento-up" data-id="' +
        escHtml(e.id) +
        '"' +
        (idx === 0 ? ' disabled' : '') +
        '>↑</button> <button type="button" class="btn btn-outline btn-sm btn-evento-down" data-id="' +
        escHtml(e.id) +
        '"' +
        (idx === list.length - 1 ? ' disabled' : '') +
        '>↓</button>';
      return (
        '<tr><td class="acoes">' +
        ordem +
        '</td><td>' +
        escHtml(e.titulo || '') +
        '</td><td>' +
        escHtml(e.data || '') +
        '</td><td>' +
        ins +
        '</td><td>' +
        (e.publicado ? 'Sim' : 'Não') +
        '</td><td class="acoes">' +
        ver +
        '<button type="button" class="btn btn-outline btn-edit-evento" data-id="' +
        e.id +
        '">Editar</button> <button type="button" class="btn btn-outline" data-dup-evento="' +
        e.id +
        '">Duplicar</button> <button type="button" class="btn btn-remove btn-remove-evento" data-id="' +
        e.id +
        '">Excluir</button></td></tr>'
      );
    }).join('');
    tbody.querySelectorAll('.btn-edit-evento').forEach(function (b) {
      b.addEventListener('click', function () { editarEvento(this.getAttribute('data-id')); });
    });
    tbody.querySelectorAll('.btn-remove-evento').forEach(function (b) {
      b.addEventListener('click', function () { if (confirm('Excluir este evento?')) removerEvento(this.getAttribute('data-id')); });
    });
    tbody.querySelectorAll('.btn-evento-up').forEach(function (b) {
      b.addEventListener('click', function () { moverEvento(this.getAttribute('data-id'), -1); });
    });
    tbody.querySelectorAll('.btn-evento-down').forEach(function (b) {
      b.addEventListener('click', function () { moverEvento(this.getAttribute('data-id'), 1); });
    });
  }
  function editarEvento(id) {
    var list = D.getEvents() || [];
    var e = list.find(function (x) { return x.id === id; });
    if (!e) return;
    document.getElementById('evento-id').value = e.id;
    document.getElementById('evento-titulo').value = e.titulo || '';
    document.getElementById('evento-descricao').value = e.descricao || '';
    document.getElementById('evento-data').value = e.data || '';
    document.getElementById('evento-hora').value = (e.hora || '').slice(0, 5);
    document.getElementById('evento-local').value = e.local || '';
    document.getElementById('evento-vagas').value = e.vagas !== undefined ? e.vagas : 0;
    document.getElementById('evento-inscricoes').checked = !!e.inscricoesAtivas;
    document.getElementById('evento-publicado').checked = e.publicado !== false;
    document.getElementById('evento-destaque').checked = !!e.destaque;
    eventoCapaRemovida = false;
    eventoCapaAtual = e.imagemCapa || '';
    var urlEl = document.getElementById('evento-capa-url');
    if (urlEl) urlEl.value = eventoCapaAtual;
    var fileEl = document.getElementById('evento-capa-file');
    if (fileEl) fileEl.value = '';
    atualizarPreviewCapaEvento(eventoCapaAtual);
    document.getElementById('form-evento-titulo').textContent = 'Editar evento';
    formEventoCard.style.display = 'block';
  }
  function removerEvento(id) {
    var list = (D.getEvents() || []).filter(function (x) { return x.id !== id; });
    D.setEvents(list).then(function () {
      renderEventos();
      formEventoCard.style.display = 'none';
    }).catch(errSave);
  }
  document.getElementById('btn-novo-evento').addEventListener('click', function () {
    document.getElementById('evento-id').value = '';
    document.getElementById('form-evento').reset();
    document.getElementById('evento-vagas').value = 0;
    document.getElementById('evento-publicado').checked = true;
    eventoCapaRemovida = false;
    limparCamposCapaEvento(false);
    document.getElementById('form-evento-titulo').textContent = 'Novo evento';
    formEventoCard.style.display = 'block';
  });
  document.getElementById('evento-cancelar').addEventListener('click', function () { formEventoCard.style.display = 'none'; });
  var btnRemoverCapa = document.getElementById('evento-capa-remover');
  if (btnRemoverCapa) {
    btnRemoverCapa.addEventListener('click', function () {
      limparCamposCapaEvento(true);
    });
  }
  var eventoCapaUrlEl = document.getElementById('evento-capa-url');
  if (eventoCapaUrlEl) {
    eventoCapaUrlEl.addEventListener('input', function () {
      var u = this.value.trim();
      if (u) {
        eventoCapaRemovida = false;
        eventoCapaAtual = u;
        atualizarPreviewCapaEvento(u);
      }
    });
  }
  var eventoCapaFileEl = document.getElementById('evento-capa-file');
  if (eventoCapaFileEl) {
    eventoCapaFileEl.addEventListener('change', function () {
      var f = this.files && this.files[0];
      if (!f) return;
      if (!/^image\//i.test(f.type)) {
        toastWarn('Use uma imagem (JPG, PNG ou WebP).');
        this.value = '';
        return;
      }
      var reader = new FileReader();
      reader.onload = function () {
        atualizarPreviewCapaEvento(reader.result);
      };
      reader.readAsDataURL(f);
    });
  }
  if (formEvento) {
    formEvento.addEventListener('submit', function (e) {
      e.preventDefault();
      var list = D.getEvents() || [];
      var recId = document.getElementById('evento-id').value || id();
      var prev = list.find(function (x) { return x.id === recId; });
      var rec = {
        id: recId,
        titulo: document.getElementById('evento-titulo').value.trim(),
        descricao: document.getElementById('evento-descricao').value.trim(),
        data: document.getElementById('evento-data').value,
        hora: document.getElementById('evento-hora').value || '',
        local: document.getElementById('evento-local').value.trim(),
        vagas: parseInt(document.getElementById('evento-vagas').value, 10) || 0,
        inscricoesAtivas: document.getElementById('evento-inscricoes').checked,
        publicado: document.getElementById('evento-publicado').checked,
        destaque: document.getElementById('evento-destaque').checked,
        imagemCapa: ''
      };
      var capaUrlInput = document.getElementById('evento-capa-url');
      var capaUrl = capaUrlInput ? capaUrlInput.value.trim() : '';
      var fileInput = document.getElementById('evento-capa-file');
      var file = fileInput && fileInput.files && fileInput.files[0];

      function gravarEvento(capaFinal) {
        rec.imagemCapa = capaFinal || '';
        var idx = list.findIndex(function (x) { return x.id === rec.id; });
        if (idx >= 0) list[idx] = rec;
        else list.push(rec);
        D.setEvents(list)
          .then(function () {
            renderEventos();
            formEventoCard.style.display = 'none';
            eventoCapaRemovida = false;
            limparCamposCapaEvento(false);
          })
          .catch(errSave);
      }

      if (file) {
        eventoCapaRemovida = false;
        uploadImagemGaleria(file)
          .then(function (url) {
            gravarEvento(url);
          })
          .catch(errSave);
        return;
      }
      var capaFinal = eventoCapaRemovida && !capaUrl ? '' : capaUrl || eventoCapaAtual || (prev && prev.imagemCapa) || '';
      gravarEvento(capaFinal);
    });
  }
  renderEventos();

  function duplicarEvento(eid) {
    var list = D.getEvents() || [];
    var e = list.find(function (x) {
      return x.id === eid;
    });
    if (!e) return;
    var copy = Object.assign({}, e, {
      id: id(),
      titulo: (e.titulo || '') + ' (cópia)',
      publicado: false,
      destaque: false
    });
    list.push(copy);
    D.setEvents(list)
      .then(function () {
        renderEventos();
        toastOk('Evento duplicado.');
      })
      .catch(errSave);
  }

  function attrSafe(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/"/g, '&quot;')
      .replace(/</g, '&lt;');
  }

  function contactoInscricaoHtml(i) {
    if (i.membroUsuario) {
      var m = (D.getMembers() || []).find(function (x) {
        return x.usuario === i.membroUsuario;
      });
      var bits = [];
      if (m && m.email) bits.push(escHtml(m.email));
      if (m && m.telefone) bits.push(escHtml(m.telefone));
      return bits.length ? bits.join(' · ') : '<small>—</small>';
    }
    var pub = [];
    if (i.email) pub.push(escHtml(i.email));
    if (i.telefone) pub.push(escHtml(i.telefone));
    return pub.length ? pub.join(' · ') : '—';
  }

  function nomeInscritoHtml(i) {
    if (i.membroUsuario) {
      var m = (D.getMembers() || []).find(function (x) {
        return x.usuario === i.membroUsuario;
      });
      var nome = m && m.nome ? m.nome : '';
      return escHtml(nome || '—') + ' <small>(' + escHtml(i.membroUsuario) + ')</small>';
    }
    return escHtml(i.nome || '—');
  }

  function renderInscricoes() {
    var tbody = document.querySelector('#tabela-inscricoes tbody');
    var vazio = document.getElementById('inscricoes-vazio');
    var sel = document.getElementById('filtro-inscricao-evento');
    if (!tbody) return;

    var filtroVal = sel ? sel.value : '';
    var buscaEl = document.getElementById('busca-inscricoes');
    var buscaQ = buscaEl ? buscaEl.value.trim().toLowerCase() : '';
    var events = D.getEvents() || [];
    if (sel) {
      var prev = filtroVal;
      var opts = '<option value="">Todos os eventos</option>';
      events.forEach(function (e) {
        opts += '<option value="' + attrSafe(e.id) + '">' + escHtml(e.titulo || e.id || '') + '</option>';
      });
      sel.innerHTML = opts;
      if (prev && [].some.call(sel.options, function (o) { return o.value === prev; })) sel.value = prev;
    }

    var list = D.getInscricoes() || [];
    var enriched = list.map(function (rec, idx) {
      return { rec: rec, idx: idx };
    });
    if (filtroVal) {
      enriched = enriched.filter(function (w) {
        return String(w.rec.eventoId || '') === String(filtroVal);
      });
    }
    if (buscaQ) {
      enriched = enriched.filter(function (w) {
        var i = w.rec;
        var blob = [i.nome, i.email, i.eventoTitulo, i.eventoId, i.membroUsuario].join(' ').toLowerCase();
        return blob.indexOf(buscaQ) >= 0;
      });
    }
    enriched.sort(function (a, b) {
      var da = a.rec.dataInscricao || '';
      var db = b.rec.dataInscricao || '';
      return db.localeCompare(da);
    });

    if (enriched.length === 0) {
      tbody.innerHTML = '';
      if (vazio) vazio.style.display = 'block';
      return;
    }
    if (vazio) vazio.style.display = 'none';

    tbody.innerHTML = enriched
      .map(function (w) {
        var i = w.rec;
        var origem = i.membroUsuario ? 'Associado' : 'Site público';
        var evTit = i.eventoTitulo || '';
        var evMeta = [i.eventoData || '', i.eventoHora || '', i.eventoLocal || ''].filter(Boolean).join(' · ');
        var evCell =
          '<strong>' +
          escHtml(evTit || i.eventoId || '—') +
          '</strong>' +
          (evMeta ? '<br><small>' + escHtml(evMeta) + '</small>' : '');
        return (
          '<tr><td>' +
          escHtml(i.dataInscricao || '—') +
          '</td><td>' +
          evCell +
          '</td><td>' +
          escHtml(origem) +
          '</td><td>' +
          nomeInscritoHtml(i) +
          '</td><td class="admin-celula-texto">' +
          contactoInscricaoHtml(i) +
          '</td><td class="admin-celula-texto">' + escHtml(i.observacoes || '-') +
          '</td><td class="acoes"><button type="button" class="btn btn-remove btn-remove-inscricao" data-idx="' +
          w.idx +
          '">Remover</button></td></tr>'
        );
      })
      .join('');

    tbody.querySelectorAll('.btn-remove-inscricao').forEach(function (b) {
      b.addEventListener('click', function () {
        var ix = parseInt(this.getAttribute('data-idx'), 10);
        if (isNaN(ix)) return;
        if (!confirm('Remover esta inscrição da lista?')) return;
        var full = D.getInscricoes() || [];
        if (ix < 0 || ix >= full.length) return;
        var next = full.slice(0, ix).concat(full.slice(ix + 1));
        D.setInscricoes(next)
          .then(function () {
            renderInscricoes();
            atualizarDashboard();
          })
          .catch(errSave);
      });
    });
  }

  var filtroInscEl = document.getElementById('filtro-inscricao-evento');
  if (filtroInscEl && !filtroInscEl.dataset.wiredInsc) {
    filtroInscEl.dataset.wiredInsc = '1';
    filtroInscEl.addEventListener('change', function () {
      renderInscricoes();
    });
  }
  var buscaInsc = document.getElementById('busca-inscricoes');
  if (buscaInsc && !buscaInsc.dataset.wired) {
    buscaInsc.dataset.wired = '1';
    buscaInsc.addEventListener('input', function () {
      renderInscricoes();
    });
  }

  // ---- NOTÍCIAS ----
  var formNoticiaCard = document.getElementById('form-noticia-card');
  var formNoticia = document.getElementById('form-noticia');
  var noticiaCapaAtual = '';
  var noticiaCapaRemovida = false;

  function atualizarPreviewCapaNoticia(url) {
    var box = document.getElementById('noticia-capa-preview');
    var btnRem = document.getElementById('noticia-capa-remover');
    if (!box) return;
    if (!url) {
      box.style.display = 'none';
      box.innerHTML = '';
      if (btnRem) btnRem.style.display = 'none';
      return;
    }
    box.style.display = 'block';
    box.innerHTML =
      '<img src="' + attrSafe(url) + '" alt="Pré-visualização" style="max-width:100%;max-height:180px;border-radius:12px;object-fit:cover;">';
    if (btnRem) btnRem.style.display = 'inline-block';
  }

  function renderNoticias() {
    var tbody = document.querySelector('#tabela-noticias tbody');
    if (!tbody) return;
    var list = D.getNews() || [];
    tbody.innerHTML = list.map(function (n) {
      var status = n.publicado ? '<span class="badge badge-ok">Publicado</span>' : '<span class="badge badge-rascunho">Rascunho</span>';
      var ver =
        '<a href="../noticia.html?id=' +
        encodeURIComponent(n.id || '') +
        '" class="btn btn-outline btn-sm" target="_blank" rel="noopener">Ver</a> ';
      return (
        '<tr><td>' +
        escHtml(n.titulo || '') +
        '</td><td>' +
        escHtml(n.categoria || '') +
        '</td><td>' +
        status +
        '</td><td class="acoes">' +
        ver +
        '<button type="button" class="btn btn-outline btn-edit-noticia" data-id="' +
        n.id +
        '">Editar</button> <button type="button" class="btn btn-outline" data-dup-noticia="' +
        n.id +
        '">Duplicar</button> <button type="button" class="btn btn-remove btn-remove-noticia" data-id="' +
        n.id +
        '">Excluir</button></td></tr>'
      );
    }).join('');
    tbody.querySelectorAll('.btn-edit-noticia').forEach(function (b) { b.addEventListener('click', function () { editarNoticia(this.getAttribute('data-id')); }); });
    tbody.querySelectorAll('.btn-remove-noticia').forEach(function (b) { b.addEventListener('click', function () { if (confirm('Excluir?')) removerNoticia(this.getAttribute('data-id')); }); });
  }
  function editarNoticia(id) {
    var list = D.getNews() || [];
    var n = list.find(function (x) { return x.id === id; });
    if (!n) return;
    document.getElementById('noticia-id').value = n.id;
    document.getElementById('noticia-titulo').value = n.titulo || '';
    document.getElementById('noticia-categoria').value = n.categoria || '';
    document.getElementById('noticia-resumo').value = n.resumo || '';
    if (window.AdminRichEditor) window.AdminRichEditor.setContent('noticia-conteudo', n.conteudo || '');
    else document.getElementById('noticia-conteudo').value = n.conteudo || '';
    document.getElementById('noticia-publicado').checked = n.publicado !== false;
    document.getElementById('noticia-destaque').checked = !!n.destaque;
    document.getElementById('noticia-exclusivo').checked = !!n.exclusivoMembros;
    var nd = document.getElementById('noticia-data');
    if (nd) nd.value = n.dataPublicacao || '';
    noticiaCapaRemovida = false;
    noticiaCapaAtual = n.imagemCapa || '';
    var ncu = document.getElementById('noticia-capa-url');
    if (ncu) ncu.value = noticiaCapaAtual;
    var ncf = document.getElementById('noticia-capa-file');
    if (ncf) ncf.value = '';
    atualizarPreviewCapaNoticia(noticiaCapaAtual);
    document.getElementById('form-noticia-titulo').textContent = 'Editar notícia';
    formNoticiaCard.style.display = 'block';
  }
  function removerNoticia(id) {
    var list = (D.getNews() || []).filter(function (x) { return x.id !== id; });
    D.setNews(list).then(function () {
      renderNoticias();
      formNoticiaCard.style.display = 'none';
    }).catch(errSave);
  }
  document.getElementById('btn-nova-noticia').addEventListener('click', function () {
    document.getElementById('noticia-id').value = '';
    document.getElementById('form-noticia').reset();
    document.getElementById('noticia-publicado').checked = true;
    document.getElementById('noticia-exclusivo').checked = false;
    noticiaCapaRemovida = false;
    noticiaCapaAtual = '';
    var ncu2 = document.getElementById('noticia-capa-url');
    if (ncu2) ncu2.value = '';
    var ncf2 = document.getElementById('noticia-capa-file');
    if (ncf2) ncf2.value = '';
    atualizarPreviewCapaNoticia('');
    var nd2 = document.getElementById('noticia-data');
    if (nd2) nd2.value = new Date().toISOString().slice(0, 10);
    document.getElementById('form-noticia-titulo').textContent = 'Nova notícia';
    formNoticiaCard.style.display = 'block';
  });
  var btnRemNotCapa = document.getElementById('noticia-capa-remover');
  if (btnRemNotCapa) {
    btnRemNotCapa.addEventListener('click', function () {
      noticiaCapaRemovida = true;
      noticiaCapaAtual = '';
      var ncu = document.getElementById('noticia-capa-url');
      if (ncu) ncu.value = '';
      var ncf = document.getElementById('noticia-capa-file');
      if (ncf) ncf.value = '';
      atualizarPreviewCapaNoticia('');
    });
  }
  document.getElementById('noticia-cancelar').addEventListener('click', function () { formNoticiaCard.style.display = 'none'; });
  if (formNoticia) {
    formNoticia.addEventListener('submit', function (e) {
      e.preventDefault();
      var list = D.getNews() || [];
      var recId = document.getElementById('noticia-id').value || id();
      var prevN = list.find(function (x) {
        return x.id === recId;
      });
      var rec = {
        id: recId,
        titulo: document.getElementById('noticia-titulo').value.trim(),
        categoria: document.getElementById('noticia-categoria').value.trim(),
        resumo: document.getElementById('noticia-resumo').value.trim(),
        conteudo: document.getElementById('noticia-conteudo').value.trim(),
        publicado: document.getElementById('noticia-publicado').checked,
        destaque: document.getElementById('noticia-destaque').checked,
        exclusivoMembros: document.getElementById('noticia-exclusivo') && document.getElementById('noticia-exclusivo').checked,
        dataPublicacao: (document.getElementById('noticia-data') && document.getElementById('noticia-data').value) || (prevN && prevN.dataPublicacao) || new Date().toISOString().slice(0, 10),
        imagemCapa: ''
      };
      var capaUrl = document.getElementById('noticia-capa-url') ? document.getElementById('noticia-capa-url').value.trim() : '';
      var fileN = document.getElementById('noticia-capa-file') && document.getElementById('noticia-capa-file').files[0];

      function gravarNoticia(capaFinal) {
        rec.imagemCapa = capaFinal || '';
        var idx = list.findIndex(function (x) {
          return x.id === rec.id;
        });
        if (idx >= 0) list[idx] = rec;
        else list.push(rec);
        D.setNews(list)
          .then(function () {
            renderNoticias();
            formNoticiaCard.style.display = 'none';
          })
          .catch(errSave);
      }
      if (fileN) {
        uploadImagemGaleria(fileN).then(gravarNoticia).catch(errSave);
        return;
      }
      var capaFinal = noticiaCapaRemovida && !capaUrl ? '' : capaUrl || noticiaCapaAtual || (prevN && prevN.imagemCapa) || '';
      gravarNoticia(capaFinal);
    });
  }
  function duplicarNoticia(nid) {
    var list = D.getNews() || [];
    var n = list.find(function (x) {
      return x.id === nid;
    });
    if (!n) return;
    list.push(
      Object.assign({}, n, {
        id: id(),
        titulo: (n.titulo || '') + ' (cópia)',
        publicado: false,
        destaque: false
      })
    );
    D.setNews(list)
      .then(function () {
        renderNoticias();
        toastOk('Notícia duplicada.');
      })
      .catch(errSave);
  }
  renderNoticias();

  // ---- BLOG ----
  var formBlogCard = document.getElementById('form-blog-card');
  var formBlog = document.getElementById('form-blog');
  function renderBlog() {
    var tbody = document.querySelector('#tabela-blog tbody');
    if (!tbody) return;
    var list = D.getBlog() || [];
    tbody.innerHTML = list.map(function (b) {
      var status = b.publicado ? '<span class="badge badge-ok">Publicado</span>' : '<span class="badge badge-rascunho">Rascunho</span>';
      var dataPub = b.dataPublicacao || '—';
      var ver =
        '<a href="../blog-post.html?id=' +
        encodeURIComponent(b.id || '') +
        '" class="btn btn-outline btn-sm" target="_blank" rel="noopener">Ver</a> ';
      return (
        '<tr><td>' +
        escHtml(b.titulo || '') +
        '</td><td>' +
        escHtml(b.categoria || '—') +
        '</td><td>' +
        escHtml(dataPub) +
        '</td><td>' +
        status +
        '</td><td class="acoes">' +
        ver +
        '<button type="button" class="btn btn-outline btn-edit-blog" data-id="' +
        escHtml(b.id) +
        '">Editar</button> <button type="button" class="btn btn-outline" data-dup-blog="' +
        escHtml(b.id) +
        '">Duplicar</button> <button type="button" class="btn btn-remove btn-remove-blog" data-id="' +
        escHtml(b.id) +
        '">Excluir</button></td></tr>'
      );
    }).join('');
    tbody.querySelectorAll('.btn-edit-blog').forEach(function (btn) { btn.addEventListener('click', function () { editarBlog(this.getAttribute('data-id')); }); });
    tbody.querySelectorAll('.btn-remove-blog').forEach(function (btn) { btn.addEventListener('click', function () { if (confirm('Excluir?')) removerBlog(this.getAttribute('data-id')); }); });
  }
  function editarBlog(id) {
    var list = D.getBlog() || [];
    var b = list.find(function (x) { return String(x.id) === String(id); });
    if (!b) return;
    document.getElementById('blog-id').value = b.id;
    document.getElementById('blog-titulo').value = b.titulo || '';
    document.getElementById('blog-categoria').value = b.categoria || '';
    document.getElementById('blog-resumo').value = b.resumo || '';
    if (window.AdminRichEditor) window.AdminRichEditor.setContent('blog-conteudo', b.conteudo || '');
    else document.getElementById('blog-conteudo').value = b.conteudo || '';
    document.getElementById('blog-publicado').checked = b.publicado !== false;
    document.getElementById('form-blog-titulo').textContent = 'Editar postagem';
    formBlogCard.style.display = 'block';
  }
  function removerBlog(id) {
    var list = (D.getBlog() || []).filter(function (x) { return String(x.id) !== String(id); });
    D.setBlog(list).then(function () {
      renderBlog();
      formBlogCard.style.display = 'none';
    }).catch(errSave);
  }
  document.getElementById('btn-nova-postagem').addEventListener('click', function () {
    document.getElementById('blog-id').value = '';
    document.getElementById('form-blog').reset();
    document.getElementById('blog-publicado').checked = true;
    document.getElementById('form-blog-titulo').textContent = 'Nova postagem';
    formBlogCard.style.display = 'block';
  });
  document.getElementById('blog-cancelar').addEventListener('click', function () { formBlogCard.style.display = 'none'; });
  if (formBlog) {
    formBlog.addEventListener('submit', function (e) {
      e.preventDefault();
      var list = D.getBlog() || [];
      var hidId = document.getElementById('blog-id').value;
      var prev = hidId ? list.find(function (x) { return String(x.id) === String(hidId); }) : null;
      var rec = {
        id: hidId || id(),
        titulo: document.getElementById('blog-titulo').value.trim(),
        categoria: document.getElementById('blog-categoria').value.trim(),
        resumo: document.getElementById('blog-resumo').value.trim(),
        conteudo: document.getElementById('blog-conteudo').value.trim(),
        publicado: document.getElementById('blog-publicado').checked,
        dataPublicacao: prev && prev.dataPublicacao ? prev.dataPublicacao : new Date().toISOString().slice(0, 10)
      };
      var idx = list.findIndex(function (x) { return x.id === rec.id; });
      if (idx >= 0) list[idx] = rec; else list.push(rec);
      D.setBlog(list).then(function () {
        renderBlog();
        formBlogCard.style.display = 'none';
      }).catch(errSave);
    });
  }
  function duplicarBlog(bid) {
    var list = D.getBlog() || [];
    var b = list.find(function (x) {
      return String(x.id) === String(bid);
    });
    if (!b) return;
    list.push(
      Object.assign({}, b, {
        id: id(),
        titulo: (b.titulo || '') + ' (cópia)',
        publicado: false
      })
    );
    D.setBlog(list)
      .then(function () {
        renderBlog();
        toastOk('Postagem duplicada.');
      })
      .catch(errSave);
  }
  renderBlog();

  // ---- GALERIA ----
  var formGaleriaCard = document.getElementById('form-galeria-card');
  var formGaleria = document.getElementById('form-galeria');
  function inferGaleriaTipoFromFileName(name) {
    var n = (name || '').toLowerCase();
    if (/\.(mp4|webm|ogv|mov|m4v)$/.test(n)) return 'video';
    return 'imagem';
  }
  function moverGaleria(id, dir) {
    var list = (D.getGallery() || []).slice();
    var i = list.findIndex(function (x) { return x.id === id; });
    if (i < 0) return;
    var j = i + dir;
    if (j < 0 || j >= list.length) return;
    var tmp = list[i];
    list[i] = list[j];
    list[j] = tmp;
    D.setGallery(list).then(renderGaleria).catch(errSave);
  }
  function renderGaleria() {
    var tbody = document.querySelector('#tabela-galeria tbody');
    if (!tbody) return;
    var list = D.getGallery() || [];
    tbody.innerHTML = list
      .map(function (g, idx) {
        var thumb = '';
        if (g.url && String(g.url).trim() && (g.tipo || 'imagem') === 'imagem') {
          thumb =
            '<img src="' +
            escHtml(g.url) +
            '" alt="' +
            escHtml(g.altText || g.titulo || '') +
            '" class="admin-patroc-thumb" loading="lazy">';
        }
        var ordem =
          '<button type="button" class="btn btn-outline btn-sm btn-galeria-up" data-id="' +
          escHtml(g.id) +
          '" title="Subir"' +
          (idx === 0 ? ' disabled' : '') +
          '>↑</button> ' +
          '<button type="button" class="btn btn-outline btn-sm btn-galeria-down" data-id="' +
          escHtml(g.id) +
          '" title="Descer"' +
          (idx === list.length - 1 ? ' disabled' : '') +
          '>↓</button>';
        return (
          '<tr><td class="acoes">' +
          ordem +
          '</td><td class="admin-patroc-cell">' +
          thumb +
          '<span>' +
          escHtml(g.titulo || '') +
          '</span></td><td>' +
          escHtml(g.tipo || 'imagem') +
          '</td><td>' +
          escHtml(g.categoria || '') +
          '</td><td>' + (g.publicado === false ? 'Rascunho' : 'Publicado') +
          '</td><td class="acoes"><button type="button" class="btn btn-outline btn-edit-galeria" data-id="' +
          escHtml(g.id) +
          '">Editar</button> <button type="button" class="btn btn-remove btn-remove-galeria" data-id="' +
          escHtml(g.id) +
          '">Excluir</button></td></tr>'
        );
      })
      .join('');
    tbody.querySelectorAll('.btn-edit-galeria').forEach(function (b) {
      b.addEventListener('click', function () {
        editarGaleria(this.getAttribute('data-id'));
      });
    });
    tbody.querySelectorAll('.btn-remove-galeria').forEach(function (b) {
      b.addEventListener('click', function () {
        if (confirm('Excluir?')) removerGaleria(this.getAttribute('data-id'));
      });
    });
    tbody.querySelectorAll('.btn-galeria-up').forEach(function (b) {
      b.addEventListener('click', function () {
        moverGaleria(this.getAttribute('data-id'), -1);
      });
    });
    tbody.querySelectorAll('.btn-galeria-down').forEach(function (b) {
      b.addEventListener('click', function () {
        moverGaleria(this.getAttribute('data-id'), 1);
      });
    });
  }
  function editarGaleria(id) {
    var list = D.getGallery() || [];
    var g = list.find(function (x) { return x.id === id; });
    if (!g) return;
    document.getElementById('galeria-id').value = g.id;
    document.getElementById('galeria-titulo').value = g.titulo || '';
    document.getElementById('galeria-tipo').value = g.tipo || 'imagem';
    document.getElementById('galeria-url').value = g.url || '';
    document.getElementById('galeria-categoria').value = g.categoria || '';
    document.getElementById('galeria-publicado').checked = g.publicado !== false;
    var altEl = document.getElementById('galeria-alt');
    if (altEl) altEl.value = g.altText || g.titulo || '';
    var fileInput = document.getElementById('galeria-file');
    if (fileInput) fileInput.value = '';
    var atual = document.getElementById('galeria-url-atual');
    if (atual) {
      if (g.url && String(g.url).trim()) {
        atual.style.display = 'block';
        atual.innerHTML = 'Mídia atual: <a href="' + escHtml(g.url) + '" target="_blank" rel="noopener">abrir / pré-visualizar</a>';
      } else {
        atual.style.display = 'none';
        atual.innerHTML = '';
      }
    }
    document.getElementById('form-galeria-titulo').textContent = 'Editar mídia';
    formGaleriaCard.style.display = 'block';
  }
  function removerGaleria(id) {
    var list = (D.getGallery() || []).filter(function (x) { return x.id !== id; });
    D.setGallery(list).then(function () {
      renderGaleria();
      formGaleriaCard.style.display = 'none';
    }).catch(errSave);
  }
  document.getElementById('btn-nova-midia').addEventListener('click', function () {
    document.getElementById('galeria-id').value = '';
    document.getElementById('form-galeria').reset();
    var atual = document.getElementById('galeria-url-atual');
    if (atual) { atual.style.display = 'none'; atual.innerHTML = ''; }
    document.getElementById('form-galeria-titulo').textContent = 'Nova mídia';
    formGaleriaCard.style.display = 'block';
  });
  document.getElementById('galeria-cancelar').addEventListener('click', function () { formGaleriaCard.style.display = 'none'; });
  var galeriaFileEl = document.getElementById('galeria-file');
  if (galeriaFileEl) {
    galeriaFileEl.addEventListener('change', function () {
      var f = this.files && this.files[0];
      if (!f) return;
      document.getElementById('galeria-tipo').value = inferGaleriaTipoFromFileName(f.name);
    });
  }
  if (formGaleria) {
    formGaleria.addEventListener('submit', function (e) {
      e.preventDefault();
      var fileInput = document.getElementById('galeria-file');
      var file = fileInput && fileInput.files && fileInput.files[0];
      var linkUrl = document.getElementById('galeria-url').value.trim();

      function salvarComUrl(mediaUrl, tipoForcado) {
        var list = D.getGallery() || [];
        var tipo = tipoForcado != null ? tipoForcado : (document.getElementById('galeria-tipo').value || 'imagem');
        var altText = document.getElementById('galeria-alt')
          ? document.getElementById('galeria-alt').value.trim()
          : '';
        var rec = {
          id: document.getElementById('galeria-id').value || id(),
          titulo: document.getElementById('galeria-titulo').value.trim(),
          tipo: tipo,
          url: mediaUrl,
          categoria: document.getElementById('galeria-categoria').value.trim(),
          altText: altText,
          publicado: document.getElementById('galeria-publicado').checked
        };
        if (!rec.titulo) {
          toastWarn('Informe o título.');
          return;
        }
        if (!rec.altText) {
          toastWarn('Informe o texto alternativo (acessibilidade).');
          return;
        }
        if (rec.publicado && !mediaUrl) {
          toastWarn('Envie um ficheiro ou informe uma URL.');
          return;
        }
        var idx = list.findIndex(function (x) { return x.id === rec.id; });
        if (idx >= 0) list[idx] = rec; else list.push(rec);
        D.setGallery(list).then(function () {
          renderGaleria();
          formGaleriaCard.style.display = 'none';
          if (fileInput) fileInput.value = '';
        }).catch(errSave);
      }

      if (file) {
        var fd = new FormData();
        fd.append('file', file);
        fetch('/api/upload/gallery', { method: 'POST', body: fd, credentials: 'include' })
          .then(function (res) {
            return res.json().then(function (j) {
              if (!res.ok) throw new Error(j.error || res.statusText);
              return j.url;
            });
          })
          .then(function (url) {
            salvarComUrl(url, inferGaleriaTipoFromFileName(file.name));
          })
          .catch(errSave);
        return;
      }
      salvarComUrl(linkUrl);
    });
  }
  renderGaleria();

  // ---- MEMBROS (só admin) ----
  if (isAdmin) {
    var formMembroCard = document.getElementById('form-membro-card');
    var formMembro = document.getElementById('form-membro');
    function renderMembros() {
      var tbody = document.querySelector('#tabela-membros tbody');
      if (!tbody) return;
      var list = D.getMembers() || [];
      tbody.innerHTML = list.map(function (m) {
        var status = m.ativo !== false ? '<span class="badge badge-ok">Ativo</span>' : '<span class="badge badge-rascunho">Inativo</span>';
        return '<tr><td>' + escHtml(m.usuario || '') + '</td><td>' + escHtml(m.nome || '') + '</td><td>' + status + '</td><td class="acoes"><button type="button" class="btn btn-outline btn-edit-membro" data-id="' + attrSafe(m.id) + '">Editar</button> <button type="button" class="btn btn-remove btn-remove-membro" data-id="' + attrSafe(m.id) + '">Excluir</button></td></tr>';
      }).join('');
      tbody.querySelectorAll('.btn-edit-membro').forEach(function (b) { b.addEventListener('click', function () { editarMembro(this.getAttribute('data-id')); }); });
      tbody.querySelectorAll('.btn-remove-membro').forEach(function (b) { b.addEventListener('click', function () { if (confirm('Excluir membro?')) removerMembro(this.getAttribute('data-id')); }); });
    }
    function editarMembro(id) {
      var list = D.getMembers() || [];
      var m = list.find(function (x) { return x.id === id; });
      if (!m) return;
      document.getElementById('membro-id').value = m.id;
      document.getElementById('membro-usuario').value = m.usuario || '';
      document.getElementById('membro-senha').value = '';
      document.getElementById('membro-nome').value = m.nome || '';
      document.getElementById('membro-email').value = m.email || '';
      document.getElementById('membro-telefone').value = m.telefone || '';
      document.getElementById('membro-tipo').value = m.tipoAssociado || 'Associado';
      document.getElementById('membro-ativo').checked = m.ativo !== false;
      document.getElementById('form-membro-titulo').textContent = 'Editar membro';
      formMembroCard.style.display = 'block';
    }
    function removerMembro(id) {
      var list = (D.getMembers() || []).filter(function (x) { return x.id !== id; });
      D.setMembers(list).then(function () {
        renderMembros();
        formMembroCard.style.display = 'none';
      }).catch(errSave);
    }
    document.getElementById('btn-novo-membro').addEventListener('click', function () {
      document.getElementById('membro-id').value = '';
      document.getElementById('form-membro').reset();
      document.getElementById('membro-ativo').checked = true;
      document.getElementById('form-membro-titulo').textContent = 'Novo membro';
      formMembroCard.style.display = 'block';
    });
    document.getElementById('membro-cancelar').addEventListener('click', function () { formMembroCard.style.display = 'none'; });
    if (formMembro) {
      formMembro.addEventListener('submit', function (e) {
        e.preventDefault();
        var list = D.getMembers() || [];
        var senha = document.getElementById('membro-senha').value;
        var existente = list.find(function (x) { return x.id === document.getElementById('membro-id').value; });
        var rec = {
          id: document.getElementById('membro-id').value || id(),
          usuario: document.getElementById('membro-usuario').value.trim(),
          senha: senha || (existente ? existente.senha : ''),
          nome: document.getElementById('membro-nome').value.trim(),
          email: (document.getElementById('membro-email') && document.getElementById('membro-email').value.trim()) || '',
          telefone: (document.getElementById('membro-telefone') && document.getElementById('membro-telefone').value.trim()) || '',
          tipoAssociado: (document.getElementById('membro-tipo') && document.getElementById('membro-tipo').value) || 'Associado',
          foto: (existente && existente.foto) || '',
          ativo: document.getElementById('membro-ativo').checked
        };
        if (!rec.senha && !existente) { toastWarn('Informe uma senha para novo membro.'); return; }
        var idx = list.findIndex(function (x) { return x.id === rec.id; });
        if (idx >= 0) list[idx] = rec; else list.push(rec);
        D.setMembers(list).then(function () {
          renderMembros();
          formMembroCard.style.display = 'none';
        }).catch(errSave);
      });
    }
    renderMembros();
  }

  // ---- DOCUMENTOS (só admin) ----
  if (isAdmin) {
    var formDocCard = document.getElementById('form-doc-card');
    var formDoc = document.getElementById('form-documento');
    function docThumbHtml(arquivo) {
      var u = (arquivo || '').trim();
      if (!u) return '';
      var lower = u.split('?')[0].toLowerCase();
      if (/\.pdf$/i.test(lower)) {
        return '<span class="admin-doc-pdf" title="Ficheiro PDF"><span class="admin-doc-pdf-inner">PDF</span></span>';
      }
      return '<span class="admin-doc-icon" title="Documento">📄</span>';
    }
    renderDocumentos = function () {
      var tbody = document.querySelector('#tabela-documentos tbody');
      if (!tbody) return;
      var list = D.getDocuments() || [];
      tbody.innerHTML = list.map(function (d) {
        var thumb = docThumbHtml(d.arquivo);
        var catLabel = escHtml(d.categoria || '—');
        var vis = d.visivel !== false ? 'Sim' : 'Não';
        return '<tr><td class="admin-patroc-cell">' + thumb + '<span>' + escHtml(d.titulo || '') + '</span></td><td>' + catLabel + '</td><td>' + vis + '</td><td class="acoes"><button type="button" class="btn btn-outline btn-edit-doc" data-id="' + escHtml(d.id) + '">Editar</button> <button type="button" class="btn btn-remove btn-remove-doc" data-id="' + escHtml(d.id) + '">Excluir</button></td></tr>';
      }).join('');
      tbody.querySelectorAll('.btn-edit-doc').forEach(function (b) { b.addEventListener('click', function () { editarDoc(this.getAttribute('data-id')); }); });
      tbody.querySelectorAll('.btn-remove-doc').forEach(function (b) { b.addEventListener('click', function () { if (confirm('Excluir?')) removerDoc(this.getAttribute('data-id')); }); });
    };
    function editarDoc(id) {
      var list = D.getDocuments() || [];
      var d = list.find(function (x) { return String(x.id) === String(id); });
      if (!d) return;
      document.getElementById('doc-id').value = d.id;
      document.getElementById('doc-titulo').value = d.titulo || '';
      document.getElementById('doc-categoria').value = d.categoria || 'ata';
      document.getElementById('doc-arquivo').value = d.arquivo || '';
      document.getElementById('doc-visivel').checked = d.visivel !== false;
      var fileInput = document.getElementById('doc-file');
      if (fileInput) fileInput.value = '';
      var atual = document.getElementById('doc-arquivo-atual');
      if (atual) {
        if (d.arquivo && String(d.arquivo).trim()) {
          atual.style.display = 'block';
          atual.innerHTML = 'Arquivo atual: <a href="' + escHtml(d.arquivo) + '" target="_blank" rel="noopener">abrir / descarregar</a>';
        } else {
          atual.style.display = 'none';
          atual.innerHTML = '';
        }
      }
      document.getElementById('form-doc-titulo').textContent = 'Editar documento';
      formDocCard.style.display = 'block';
    }
    function removerDoc(id) {
      var list = (D.getDocuments() || []).filter(function (x) { return String(x.id) !== String(id); });
      D.setDocuments(list).then(function () {
        renderDocumentos();
        formDocCard.style.display = 'none';
      }).catch(errSave);
    }
    document.getElementById('btn-novo-doc').addEventListener('click', function () {
      document.getElementById('doc-id').value = '';
      document.getElementById('form-documento').reset();
      document.getElementById('doc-visivel').checked = true;
      var atual = document.getElementById('doc-arquivo-atual');
      if (atual) { atual.style.display = 'none'; atual.innerHTML = ''; }
      document.getElementById('form-doc-titulo').textContent = 'Novo documento';
      formDocCard.style.display = 'block';
    });
    document.getElementById('doc-cancelar').addEventListener('click', function () { formDocCard.style.display = 'none'; });
    if (formDoc) {
      formDoc.addEventListener('submit', function (e) {
        e.preventDefault();
        var fileInput = document.getElementById('doc-file');
        var file = fileInput && fileInput.files && fileInput.files[0];
        var linkUrl = document.getElementById('doc-arquivo').value.trim();

        function salvarComArquivo(arquivoUrl) {
          var list = D.getDocuments() || [];
          var rec = {
            id: document.getElementById('doc-id').value || id(),
            titulo: document.getElementById('doc-titulo').value.trim(),
            categoria: (document.getElementById('doc-categoria') && document.getElementById('doc-categoria').value) || 'ata',
            arquivo: arquivoUrl,
            visivel: document.getElementById('doc-visivel').checked
          };
          if (!rec.titulo) {
            toastWarn('Informe o título.');
            return;
          }
          if (!arquivoUrl) {
            toastWarn('Envie um arquivo do computador ou informe um link externo.');
            return;
          }
          var idx = list.findIndex(function (x) { return x.id === rec.id; });
          if (idx >= 0) list[idx] = rec; else list.push(rec);
          D.setDocuments(list).then(function () {
            renderDocumentos();
            formDocCard.style.display = 'none';
            if (fileInput) fileInput.value = '';
          }).catch(errSave);
        }

        if (file) {
          var fd = new FormData();
          fd.append('file', file);
          fetch('/api/upload/document', { method: 'POST', body: fd, credentials: 'include' })
            .then(function (res) {
              return res.json().then(function (j) {
                if (!res.ok) throw new Error(j.error || res.statusText);
                return j.url;
              });
            })
            .then(function (url) { salvarComArquivo(url); })
            .catch(errSave);
          return;
        }
        salvarComArquivo(linkUrl);
      });
    }
    renderDocumentos();
  }

  // ---- PATROCINADORES ----
  var formPatrocCard = document.getElementById('form-patroc-card');
  var formPatroc = document.getElementById('form-patroc');
  function renderPatrocinadores() {
    var tbody = document.querySelector('#tabela-patrocinadores tbody');
    if (!tbody) return;
    var list = D.getSponsors() || [];
    tbody.innerHTML = list.map(function (p) {
      var thumb = '';
      if (p.logo && String(p.logo).trim()) {
        thumb = '<img src="' + escHtml(p.logo) + '" alt="" class="admin-patroc-thumb" loading="lazy">';
      }
      return '<tr><td class="admin-patroc-cell">' + thumb + '<span>' + escHtml(p.nome || '') + '</span></td><td>' + (p.publicado === false ? 'Rascunho' : 'Publicado') + '</td><td class="acoes"><button type="button" class="btn btn-outline btn-edit-patroc" data-id="' + escHtml(p.id) + '">Editar</button> <button type="button" class="btn btn-remove btn-remove-patroc" data-id="' + escHtml(p.id) + '">Excluir</button></td></tr>';
    }).join('');
    tbody.querySelectorAll('.btn-edit-patroc').forEach(function (b) { b.addEventListener('click', function () { editarPatroc(this.getAttribute('data-id')); }); });
    tbody.querySelectorAll('.btn-remove-patroc').forEach(function (b) { b.addEventListener('click', function () { if (confirm('Excluir?')) removerPatroc(this.getAttribute('data-id')); }); });
  }
  function editarPatroc(id) {
    var list = D.getSponsors() || [];
    var p = list.find(function (x) { return x.id === id; });
    if (!p) return;
    document.getElementById('patroc-id').value = p.id;
    document.getElementById('patroc-nome').value = p.nome || '';
    document.getElementById('patroc-descricao').value = p.descricao || '';
    document.getElementById('patroc-logo').value = p.logo || '';
    document.getElementById('patroc-url').value = p.url || '';
    document.getElementById('patroc-publicado').checked = p.publicado !== false;
    document.getElementById('form-patroc-titulo').textContent = 'Editar patrocinador';
    formPatrocCard.style.display = 'block';
  }
  function removerPatroc(id) {
    var list = (D.getSponsors() || []).filter(function (x) { return x.id !== id; });
    D.setSponsors(list).then(function () {
      renderPatrocinadores();
      atualizarDashboard();
      formPatrocCard.style.display = 'none';
    }).catch(errSave);
  }
  document.getElementById('btn-novo-patroc').addEventListener('click', function () {
    document.getElementById('patroc-id').value = '';
    document.getElementById('form-patroc').reset();
    document.getElementById('form-patroc-titulo').textContent = 'Novo patrocinador';
    formPatrocCard.style.display = 'block';
  });
  document.getElementById('patroc-cancelar').addEventListener('click', function () { formPatrocCard.style.display = 'none'; });
  if (formPatroc) {
    formPatroc.addEventListener('submit', function (e) {
      e.preventDefault();
      var list = D.getSponsors() || [];
      var rec = {
        id: document.getElementById('patroc-id').value || id(),
        nome: document.getElementById('patroc-nome').value.trim(),
        descricao: document.getElementById('patroc-descricao').value.trim(),
        logo: document.getElementById('patroc-logo').value.trim(),
        url: document.getElementById('patroc-url').value.trim(),
        publicado: document.getElementById('patroc-publicado').checked
      };
      var fileP = document.getElementById('patroc-logo-file') && document.getElementById('patroc-logo-file').files[0];
      function salvarPatroc(logoUrl) {
        if (logoUrl) rec.logo = logoUrl;
        var idx = list.findIndex(function (x) {
          return x.id === rec.id;
        });
        if (idx >= 0) list[idx] = rec;
        else list.push(rec);
        D.setSponsors(list)
          .then(function () {
            renderPatrocinadores();
            atualizarDashboard();
            formPatrocCard.style.display = 'none';
          })
          .catch(errSave);
      }
      if (fileP) {
        uploadImagemGaleria(fileP).then(salvarPatroc).catch(errSave);
        return;
      }
      salvarPatroc(rec.logo);
    });
  }
  renderPatrocinadores();

  // ---- CONTEÚDO INSTITUCIONAL (só admin) ----
  if (isAdmin) {
    carregarFormInstitucional();
    var formInst = document.getElementById('form-institucional');
    if (formInst) {
      formInst.addEventListener('submit', function (e) {
        e.preventDefault();
        D.setInstitutional(buildInstitutionalFromForm())
          .then(function () {
            toastOk('Conteúdo institucional salvo.');
            carregarFormInstitucional();
          })
          .catch(errSave);
      });
    }
  }

  window.AdminPainel = {
    D: D,
    isAdmin: isAdmin,
    sessao: sessao,
    escHtml: escHtml,
    attrSafe: attrSafe,
    errSave: errSave,
    toastOk: toastOk,
    toastWarn: toastWarn,
    id: id,
    uploadImagemGaleria: uploadImagemGaleria,
    formatarDataHoraIso: formatarDataHoraIso,
    atualizarDashboard: atualizarDashboard,
    renderFormularios: renderFormularios,
    duplicarEvento: duplicarEvento,
    duplicarNoticia: duplicarNoticia,
    duplicarBlog: duplicarBlog
  };

  }); // D.ready
})();
