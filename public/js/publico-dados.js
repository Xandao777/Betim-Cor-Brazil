/**
 * Área pública: preenche eventos, notícias, blog, galeria e patrocinadores
 * a partir da API (/api/public), alimentada pelo painel admin.
 * Incluir após dados-site.js nas páginas que precisam exibir esse conteúdo.
 */
(function () {
  'use strict';
  var D = window.DadosSite;
  if (!D) return;

  D.ready.then(function () {

  function formatarData(str) {
    if (!str) return { dia: '-', mes: '-', ano: '' };
    var d = new Date(str + 'T12:00:00');
    var mes = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'][d.getMonth()];
    return { dia: d.getDate(), mes: mes, ano: d.getFullYear() };
  }

  function escapeHtml(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  /** HTML já sanitizado no servidor; texto antigo continua como parágrafos escapados. */
  function renderConteudo(raw, resumo) {
    raw = (raw || '').trim();
    if (!raw) return '<p class="intro">' + escapeHtml(resumo || '') + '</p>';
    if (/<[a-z][\s\S]*>/i.test(raw)) {
      return '<div class="rich-content">' + raw + '</div>';
    }
    return escapeHtml(raw)
      .replace(/\r\n/g, '\n')
      .split(/\n\n+/)
      .map(function (block) {
        return '<p>' + block.replace(/\n/g, '<br>') + '</p>';
      })
      .join('');
  }

  function escapeAttr(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
  }

  function capaEventoHtml(url, titulo, className) {
    var u = (url || '').trim();
    if (!u) return '';
    return (
      '<img class="' +
      (className || 'evento-capa-thumb') +
      '" src="' +
      escapeAttr(u) +
      '" alt="' +
      escapeAttr(titulo || '') +
      '" loading="lazy">'
    );
  }

  // ---- Página de eventos: listar eventos publicados (com filtro de mês) ----
  (function () {
    var container = document.querySelector('.lista-eventos');
    if (!container) return;
    var titulo = container.querySelector('h2');
    var todosEventos = (D.getEvents() || []).filter(function (e) { return e.publicado !== false; }).sort(function (a, b) { return (a.data || '').localeCompare(b.data || ''); });

    function renderEventosPorMes(indiceMes, ano) {
      var artigosEavisos = container.querySelectorAll('article.item-evento, p.evento-mes-vazio');
      artigosEavisos.forEach(function (el) { el.remove(); });

      var lista = todosEventos;
      if (typeof indiceMes === 'number' && !isNaN(indiceMes) && typeof ano === 'number') {
        lista = todosEventos.filter(function (e) {
          if (!e.data) return false;
          var d = new Date(e.data + 'T12:00:00');
          return d.getMonth() === indiceMes && d.getFullYear() === ano;
        });
      }

      if (lista.length === 0) {
        var aviso = document.createElement('p');
        aviso.className = 'admin-aviso evento-mes-vazio';
        aviso.textContent = 'Nenhum evento encontrado para este mês.';
        container.appendChild(aviso);
        return;
      }

      lista.forEach(function (e) {
        var fd = formatarData(e.data);
        var meta = [];
        if (e.data) meta.push(fd.dia + ' ' + fd.mes + ' ' + fd.ano);
        if (e.hora) meta.push(e.hora);
        if (e.local) meta.push(e.local);
        var art = document.createElement('article');
        art.className = 'item-evento';
        var href = 'evento.html?id=' + encodeURIComponent(e.id || '');
        var metaHtml = meta.length ? '<p class=\"item-evento-meta\">' + meta.map(function (m) { return '<span>' + escapeHtml(m) + '</span>'; }).join('') + '</p>' : '';
        var capa = capaEventoHtml(e.imagemCapa, e.titulo, 'item-evento-capa');
        art.innerHTML =
          '<a href=\"' + href + '\" class=\"item-evento-link-externo\" aria-label=\"Ver página do evento ' + escapeAttr(e.titulo || '') + '\">' +
            (capa ? '<div class=\"item-evento-capa-wrap\">' + capa + '</div>' : '') +
            '<div class=\"item-evento-data\"><span class=\"dia\">' + fd.dia + '</span><span class=\"mes\">' + fd.mes + '</span></div>' +
            '<div>' +
              '<h3>' + escapeHtml(e.titulo || '') + '</h3>' +
              metaHtml +
              '<p class="admin-aviso">' + (e.realizado ? 'Evento passado' : (e.inscricoesAtivas === false ? 'Inscrições encerradas' : 'Inscrições abertas')) + '</p>' +
              '<p>' + escapeHtml(e.descricao || '') + '</p>' +
              '<span class=\"link-cta\">Ver detalhes do evento</span>' +
            '</div>' +
          '</a>';
        if (titulo && titulo.nextSibling) container.insertBefore(art, titulo.nextSibling);
        else container.appendChild(art);
      });
    }

    // expõe função para o controle dos botões de mês em main.js
    window.renderEventosPorMes = renderEventosPorMes;
    // render inicial: todos os eventos
    renderEventosPorMes();
  })();

  // ---- Home: eventos em destaque (até 3) ----
  (function () {
    var container = document.querySelector('.eventos-cards');
    if (!container) return;
    var publicados = (D.getEvents() || [])
      .filter(function (e) {
        return e.publicado !== false;
      })
      .sort(function (a, b) {
        return (a.data || '').localeCompare(b.data || '');
      });
    var futuros = publicados.filter(function(e) { return !e.realizado; });
    var realizados = publicados.filter(function(e) { return e.realizado; }).reverse();
    var list = futuros.filter(function (e) { return e.destaque; }).slice(0, 3);
    if (list.length === 0) list = futuros.slice(0, 3);
    if (list.length === 0) list = realizados.slice(0, 3);
    var heading = document.getElementById('titulo-eventos');
    if (heading && list.length && list.every(function(e) { return e.realizado; })) heading.textContent = 'Memória de eventos e atividades';
    if (list.length === 0) {
      container.innerHTML = '<p class="admin-aviso">Nenhum evento publicado no momento.</p>';
      return;
    }
    container.innerHTML = list
      .map(function (e) {
        var fd = formatarData(e.data);
        var href = 'evento.html?id=' + encodeURIComponent(e.id || '');
        var capaCard = capaEventoHtml(e.imagemCapa, e.titulo, 'card-evento-capa');
        return (
          '<article class="card card-evento">' +
          (capaCard ? '<div class="card-evento-capa-wrap">' + capaCard + '</div>' : '') +
          '<div class="card-evento-data"><span class="dia">' +
          fd.dia +
          '</span><span class="mes">' +
          fd.mes +
          '</span></div><h3>' +
          escapeHtml(e.titulo || '') +
          '</h3><p class="admin-aviso">' + (e.realizado ? 'Evento passado' : (e.inscricoesAtivas === false ? 'Inscrições encerradas' : 'Inscrições abertas')) + '</p><p>' +
          escapeHtml(e.descricao || '') +
          '</p><a href="' +
          href +
          '" class="link-cta">Ver página do evento</a></article>'
        );
      })
      .join('');
  })();

  // ---- Home: notícias em destaque (até 3) ----
  (function () {
    var container = document.querySelector('.noticias-grid');
    if (!container) return;
    var publicadas = (D.getNews() || [])
      .filter(function (n) {
        return n.publicado !== false && !n.exclusivoMembros;
      })
      .sort(function (a, b) {
        return (b.dataPublicacao || '').localeCompare(a.dataPublicacao || '');
      });
    var list = publicadas
      .filter(function (n) {
        return n.destaque;
      })
      .slice(0, 3);
    if (list.length === 0) list = publicadas.slice(0, 3);
    if (list.length === 0) {
      container.closest('section').hidden = true;
      return;
    }
    container.innerHTML = list
      .map(function (n) {
        var hrefN = 'noticia.html?id=' + encodeURIComponent(String(n.id));
        var capaN = capaEventoHtml(n.imagemCapa, n.titulo, 'card-noticia-capa');
        var imgBlock = capaN
          ? '<div class="card-noticia-img card-noticia-img--foto">' + capaN + '</div>'
          : '<div class="card-noticia-img" style="background: linear-gradient(135deg, var(--vermelho), var(--verde));"></div>';
        return (
          '<article class="card card-noticia">' + imgBlock + '<div class="card-noticia-body"><span class="tag">' +
          escapeHtml(n.categoria || '') +
          '</span><h3>' +
          escapeHtml(n.titulo || '') +
          '</h3><p>' +
          escapeHtml(n.resumo || '') +
          '</p><a href="' +
          hrefN +
          '" class="link-cta">Ler mais</a></div></article>'
        );
      })
      .join('');
  })();

  // ---- Home: mini galeria (até 4 itens com URL) ----
  (function () {
    var container = document.querySelector('.galeria-mini');
    if (!container) return;
    var list = (D.getGallery() || [])
      .filter(function (g) {
        return g.publicado !== false && g.url;
      })
      .slice(0, 4);
    if (list.length === 0) {
      container.closest('section').hidden = true;
      return;
    }
    container.innerHTML = list
      .map(function (g) {
        var u = g.url;
        var isVid = g.tipo === 'video' || /\.(mp4|webm|ogv|mov|m4v)(\?|$)/i.test(u);
        var thumb = isVid
          ? '<div class="galeria-thumb galeria-thumb-video" aria-hidden="true">▶</div>'
          : '<img class="galeria-thumb" src="' + escapeAttr(u) + '" alt="' + escapeAttr(g.altText || g.titulo || '') + '" loading="lazy">';
        return '<a href="galeria.html" class="galeria-mini-item">' + thumb + '</a>';
      })
      .join('');
  })();

  // ---- Página notícias: lista de notícias ----
  (function () {
    var path = (window.location.pathname || '').replace(/\\/g, '/');
    if (!/noticias\.html$/i.test(path)) return;
    var container = document.querySelector('.pagina-interna .lista-posts');
    if (!container) return;
    var list = (D.getNews() || [])
      .filter(function (n) {
        return n.publicado !== false && !n.exclusivoMembros;
      })
      .sort(function (a, b) {
        return (b.dataPublicacao || '').localeCompare(a.dataPublicacao || '');
      });
    if (list.length === 0) {
      container.innerHTML = '<p class="admin-aviso">Nenhuma notícia publicada no momento.</p>';
      return;
    }
    container.innerHTML = list.map(function (n) {
      var hrefN = 'noticia.html?id=' + encodeURIComponent(String(n.id));
      var capaL = capaEventoHtml(n.imagemCapa, n.titulo, 'post-card-capa');
      var imgL = capaL ? '<div class="post-card-img post-card-img--foto">' + capaL + '</div>' : '<div class="post-card-img" aria-hidden="true"></div>';
      return '<article class="post-card">' + imgL + '<div><span class="tag">' + escapeHtml(n.categoria || '') + '</span><h3>' + escapeHtml(n.titulo || '') + '</h3><p class="meta">' + escapeHtml(n.dataPublicacao || '') + '</p><p>' + escapeHtml(n.resumo || '') + '</p><a href="' + hrefN + '" class="link-cta">Ler mais</a></div></article>';
    }).join('');
  })();

  // ---- Página blog: lista de postagens ----
  (function () {
    var path = (window.location.pathname || '').replace(/\\/g, '/');
    if (!/blog\.html$/i.test(path)) return;
    var container = document.querySelector('.pagina-interna .lista-posts');
    if (!container) return;
    var list = (D.getBlog() || []).filter(function (b) { return b.publicado !== false; }).sort(function (a, b) {
      return (b.dataPublicacao || '').localeCompare(a.dataPublicacao || '');
    });
    if (list.length === 0) {
      container.innerHTML = '<p class="galeria-vazio">Nenhuma postagem publicada no momento.</p>';
      return;
    }
    container.innerHTML = list.map(function (b) {
      var fd = formatarData(b.dataPublicacao);
      var meta = fd.dia + ' ' + fd.mes + ' ' + fd.ano;
      var href = 'blog-post.html?id=' + encodeURIComponent(String(b.id));
      return '<article class="post-card"><div class="post-card-img" aria-hidden="true"></div><div><span class="tag">' + escapeHtml(b.categoria || '') + '</span><h3>' + escapeHtml(b.titulo || '') + '</h3><p class="meta">' + escapeHtml(meta) + '</p><p>' + escapeHtml(b.resumo || '') + '</p><a href="' + href + '" class="link-cta">Ler postagem</a></div></article>';
    }).join('');
  })();

  // ---- Página artigo do blog (blog-post.html?id=) ----
  (function () {
    var path = (window.location.pathname || '').replace(/\\/g, '/');
    if (!/blog-post\.html$/i.test(path)) return;
    var root = document.getElementById('blog-post-artigo');
    if (!root) return;
    var params = new URLSearchParams(window.location.search);
    var pid = params.get('id');
    if (!pid) {
      root.innerHTML = '<p class="galeria-vazio">Nenhum post indicado.</p>';
      return;
    }
    var list = D.getBlog() || [];
    var b = list.find(function (x) { return String(x.id) === String(pid); });
    if (!b || b.publicado === false) {
      root.innerHTML = '<p class="galeria-vazio">Post não encontrado ou não publicado.</p>';
      return;
    }
    var fd = formatarData(b.dataPublicacao);
    var meta = (b.categoria ? escapeHtml(b.categoria) + ' · ' : '') + escapeHtml(String(fd.dia) + ' ' + fd.mes + ' ' + fd.ano);
    var conteudo = renderConteudo(b.conteudo, b.resumo);
    root.innerHTML =
      '<header class="blog-post-cabecalho"><p class="tag">' + escapeHtml(b.categoria || '') + '</p><h1>' + escapeHtml(b.titulo || '') + '</h1><p class="meta blog-post-meta">' + meta + '</p></header>' +
      '<div class="blog-post-texto">' + conteudo + '</div>' +
      '<p class="section-cta"><a href="blog.html" class="btn btn-outline">← Voltar ao blog</a></p>';
    if (window.SiteSeo) {
      window.SiteSeo.apply({
        title: (b.titulo || 'Post') + ' | Blog | Associação',
        description: (b.resumo || b.conteudo || '').slice(0, 200),
        ogTitle: b.titulo || 'Post',
        url: 'blog-post.html?id=' + encodeURIComponent(String(b.id)),
        ogType: 'article'
      });
    } else {
      try {
        document.title = (b.titulo || 'Post') + ' | Blog | Associação';
      } catch (e) {}
    }
  })();

  // ---- Página notícia individual (noticia.html?id=) ----
  (function () {
    var path = (window.location.pathname || '').replace(/\\/g, '/');
    if (!/noticia\.html$/i.test(path)) return;
    var root = document.getElementById('noticia-artigo');
    if (!root) return;
    var params = new URLSearchParams(window.location.search);
    var pid = params.get('id');
    if (!pid) {
      root.innerHTML = '<p class="galeria-vazio">Nenhuma notícia indicada.</p>';
      return;
    }
    var list = D.getNews() || [];
    var n = list.find(function (x) { return String(x.id) === String(pid); });
    if (!n || n.publicado === false) {
      root.innerHTML = '<p class="galeria-vazio">Notícia não encontrada ou não publicada.</p>';
      return;
    }
    if (n.exclusivoMembros) {
      root.innerHTML =
        '<p class="admin-aviso">Esta comunicação é exclusiva para associados.</p>' +
        '<p class="section-cta"><a href="area-membros.html" class="btn btn-outline">Entrar na área de membros</a> <a href="noticias.html" class="btn btn-outline">Voltar às notícias</a></p>';
      return;
    }
    var fd = formatarData(n.dataPublicacao);
    var meta = (n.categoria ? escapeHtml(n.categoria) + ' · ' : '') + escapeHtml(String(fd.dia) + ' ' + fd.mes + ' ' + fd.ano);
    var conteudo = renderConteudo(n.conteudo, n.resumo);
    var capaArt = (n.imagemCapa || '').trim();
    var capaHtml = capaArt
      ? '<figure class="noticia-capa-hero"><img src="' + escapeAttr(capaArt) + '" alt="' + escapeAttr(n.titulo || '') + '" loading="eager"></figure>'
      : '';
    root.innerHTML =
      capaHtml +
      '<header class="blog-post-cabecalho"><p class="tag">' + escapeHtml(n.categoria || '') + '</p><h1>' + escapeHtml(n.titulo || '') + '</h1><p class="meta blog-post-meta">' + meta + '</p></header>' +
      '<div class="blog-post-texto">' + conteudo + '</div>' +
      '<p class="section-cta"><a href="noticias.html" class="btn btn-outline">← Voltar às notícias</a></p>';
    if (window.SiteSeo) {
      window.SiteSeo.apply({
        title: (n.titulo || 'Notícia') + ' | Notícias | Associação',
        description: (n.resumo || n.conteudo || '').slice(0, 200),
        ogTitle: n.titulo || 'Notícia',
        image: (n.imagemCapa || '').trim(),
        url: 'noticia.html?id=' + encodeURIComponent(String(n.id)),
        ogType: 'article'
      });
    } else {
      try {
        document.title = (n.titulo || 'Notícia') + ' | Notícias | Associação';
      } catch (e) {}
    }
  })();

  // ---- Galeria ----
  (function () {
    var container = document.querySelector('.galeria-full');
    if (!container) return;
    function escapeAttr(s) {
      return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
    }
    function escapeHtml(s) {
      return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    }
    var list = (D.getGallery() || []).filter(function (g) { return g.publicado !== false; });
    if (list.length === 0) {
      container.innerHTML = '<p class="galeria-vazio">Nenhuma mídia na galeria no momento.</p>';
      return;
    }
    container.innerHTML = list.map(function (g) {
      var u = g.url || '';
      var inner;
      if (g.tipo === 'video' && u) {
        inner = '<video src="' + escapeAttr(u) + '" controls playsinline preload="metadata" title="' + escapeAttr(g.titulo || '') + '"></video>';
      } else if (u) {
        inner = '<img src="' + escapeAttr(u) + '" alt="' + escapeAttr(g.altText || g.titulo || '') + '" loading="lazy">';
      } else {
        inner = '<div class="galeria-placeholder">' + escapeHtml(g.titulo || '') + '</div>';
      }
      var wrap = g.tipo === 'video' && u
        ? '<div class="galeria-item galeria-item-video">' + inner + '</div>'
        : '<a href="' + escapeAttr(u || '#') + '" class="galeria-item">' + inner + '</a>';
      var legParts = [g.categoria, g.titulo].filter(Boolean);
      var leg = legParts.length ? '<figcaption>' + legParts.map(function (x) { return escapeHtml(x); }).join(' · ') + '</figcaption>' : '';
      return '<figure class="galeria-figure">' + wrap + leg + '</figure>';
    }).join('');
  })();

  // ---- Patrocinadores (home) ----
  (function () {
    var container = document.querySelector('.patrocinadores-grid');
    if (!container) return;
    function escapeAttr(s) {
      return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
    }
    function escapeHtml(s) {
      return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    }
    function normalizePatrocUrl(s) {
      s = (s || '').trim();
      if (!s) return '';
      if (/^https?:\/\//i.test(s)) return s;
      return 'https://' + s;
    }
    var list = (D.getSponsors() || []).filter(function (p) { return p.publicado !== false; });
    if (list.length === 0) {
      container.closest('section').hidden = true;
      return;
    }
    container.innerHTML = list.map(function (p) {
      var url = normalizePatrocUrl(p.url);
      var desc = (p.descricao || '').trim();
      var titleAttr = desc ? ' title="' + escapeAttr(desc) + '"' : '';
      var inner;
      if (p.logo && String(p.logo).trim()) {
        inner = '<img src="' + escapeAttr(p.logo) + '" alt="' + escapeAttr(p.nome || '') + '" loading="lazy" style="max-height:60px;max-width:120px;">';
      } else {
        inner = escapeHtml(p.nome || '');
      }
      if (url) {
        return '<a class="patrocinador-item patrocinador-item--link"' + titleAttr + ' href="' + escapeAttr(url) + '" target="_blank" rel="noopener noreferrer">' + inner + '</a>';
      }
      return '<div class="patrocinador-item"' + titleAttr + '>' + inner + '</div>';
    }).join('');
  })();

  // ---- Conteúdo institucional: textos (data-institucional) + redes (data-inst-href) ----
  (function () {
    var inst = D.getInstitutional() || {};

    var DEFAULT_HOMEPAGE = {
      titulo: 'COR BRAZIL',
      subtitulo: 'BETIM COR BRAZIL',
      btn1Texto: 'Conheça-nos',
      btn1Url: 'index.html#nos',
      btn2Texto: 'Fazer doação',
      btn2Url: 'doar.html',
      imagemFundo: ''
    };
    var DEFAULT_VOLUNTARIADO = {
  "intro": "Pessoas com 18 anos ou mais e disposição para o trabalho voluntário podem colaborar, de acordo com seu tempo disponível.",
  "cartoes": [
    {
      "titulo": "Manifeste seu interesse",
      "texto": "Conte à associação como gostaria de contribuir.",
      "linkUrl": "contato.html",
      "linkLabel": "Entre em contato"
    },
    {
      "titulo": "Disponibilidade",
      "texto": "Participe de acordo com o tempo que você tem disponível.",
      "linkUrl": "contato.html",
      "linkLabel": "Fale conosco"
    },
    {
      "titulo": "Acompanhe as atividades",
      "texto": "Conheça os eventos e iniciativas divulgados pela associação.",
      "linkUrl": "eventos.html",
      "linkLabel": "Ver eventos"
    }
  ],
  "contribuir": [
    "Ter 18 anos ou mais.",
    "Ter disposição para o trabalho voluntário.",
    "Informar a disponibilidade e as formas de contribuição no contato com a associação."
  ],
  "ctaTexto": "Quero ser voluntário",
  "ctaUrl": "contato.html"
};
    var DEFAULT_CONTATO = {
      intro: 'Envie dúvidas, sugestões ou solicitações pelo formulário abaixo.',
      assuntos: [
        { value: 'duvida', label: 'Dúvida' },
        { value: 'sugestao', label: 'Sugestão' },
        { value: 'solicitacao', label: 'Solicitação / Inscrição' },
        { value: 'outro', label: 'Outro' }
      ]
    };
    var VOL_ICON_CLASSES = ['card-icon-green', 'card-icon-yellow', 'card-icon-red'];
    var VOL_ICON_EMOJI = ['📋', '✉️', '🤝'];

    function mergeSection(defaults, fromInst) {
      var base = Object.assign({}, defaults, fromInst || {});
      if (defaults.cartoes && fromInst && fromInst.cartoes) base.cartoes = fromInst.cartoes;
      if (defaults.contribuir && fromInst && fromInst.contribuir) base.contribuir = fromInst.contribuir;
      if (defaults.assuntos && fromInst && fromInst.assuntos) base.assuntos = fromInst.assuntos;
      return base;
    }

    function renderHero(homepage) {
      var hero = document.getElementById('site-hero');
      if (!hero) return;
      var h1 = document.getElementById('hero-titulo');
      var sub = document.getElementById('hero-subtitulo');
      var btn1 = document.getElementById('hero-btn1');
      var btn2 = document.getElementById('hero-btn2');
      if (h1 && homepage.titulo) h1.textContent = homepage.titulo;
      if (sub && homepage.subtitulo) sub.textContent = homepage.subtitulo;
      if (btn1) {
        if (homepage.btn1Texto) btn1.textContent = homepage.btn1Texto;
        if (homepage.btn1Url) btn1.href = homepage.btn1Url;
      }
      if (btn2) {
        if (homepage.btn2Texto) btn2.textContent = homepage.btn2Texto;
        if (homepage.btn2Url) btn2.href = homepage.btn2Url;
      }
      var img = (homepage.imagemFundo || '').trim();
      if (img) {
        hero.classList.add('hero--custom-bg');
        hero.style.backgroundImage =
          'linear-gradient(135deg, rgba(11, 63, 49, 0.82) 0%, rgba(23, 100, 71, 0.78) 45%, rgba(208, 85, 63, 0.75) 100%), url("' +
          escapeAttr(img) +
          '")';
      } else {
        hero.classList.remove('hero--custom-bg');
        hero.style.backgroundImage = '';
      }
    }

    function renderVoluntariadoPage(vol) {
      var path = (window.location.pathname || '').replace(/\\/g, '/');
      if (!/voluntariado\.html$/i.test(path)) return;
      var introEl = document.getElementById('voluntariado-intro');
      if (introEl && vol.intro) introEl.textContent = vol.intro;
      var grid = document.getElementById('voluntariado-cartoes');
      if (grid) {
        var titulo = grid.querySelector('h2');
        var cartoes = (vol.cartoes || []).slice(0, 3);
        grid.querySelectorAll('article.card-sobre').forEach(function (el) { el.remove(); });
        cartoes.forEach(function (c, idx) {
          var art = document.createElement('article');
          art.className = 'card card-sobre';
          var iconClass = VOL_ICON_CLASSES[idx] || 'card-icon-green';
          var emoji = VOL_ICON_EMOJI[idx] || '✓';
          var linkHtml = '';
          if ((c.linkUrl || '').trim()) {
            linkHtml =
              ' <a href="' +
              escapeAttr(c.linkUrl.trim()) +
              '">' +
              escapeHtml((c.linkLabel || 'Saiba mais').trim()) +
              '</a>';
          }
          art.innerHTML =
            '<div class="card-icon ' +
            iconClass +
            '"><span aria-hidden="true">' +
            emoji +
            '</span></div><h3>' +
            escapeHtml(c.titulo || '') +
            '</h3><p>' +
            escapeHtml(c.texto || '') +
            linkHtml +
            '</p>';
          grid.appendChild(art);
        });
        if (titulo && !grid.contains(titulo)) grid.insertBefore(titulo, grid.firstChild);
      }
      var ul = document.getElementById('voluntariado-contribuir');
      if (ul && Array.isArray(vol.contribuir) && vol.contribuir.length) {
        ul.innerHTML = vol.contribuir
          .map(function (item) {
            return '<li style="margin: 0.5rem 0;">' + escapeHtml(item) + '</li>';
          })
          .join('');
      }
      var cta = document.getElementById('voluntariado-cta');
      if (cta) {
        if (vol.ctaTexto) cta.textContent = vol.ctaTexto;
        if (vol.ctaUrl) cta.href = vol.ctaUrl;
      }
    }

    function renderContatoPage(contato) {
      var path = (window.location.pathname || '').replace(/\\/g, '/');
      if (!/contato\.html$/i.test(path)) return;
      var introEl = document.getElementById('contato-intro');
      if (introEl && contato.intro) introEl.textContent = contato.intro;
      var sel = document.getElementById('assunto');
      if (!sel) return;
      var assuntos = (contato.assuntos || []).filter(function (a) {
        return a && String(a.value || '').trim();
      });
      if (!assuntos.length) return;
      var current = sel.value;
      sel.innerHTML =
        '<option value="">Selecione</option>' +
        assuntos
          .map(function (a) {
            return (
              '<option value="' +
              escapeAttr(String(a.value).trim()) +
              '">' +
              escapeHtml(String(a.label || a.value).trim()) +
              '</option>'
            );
          })
          .join('');
      if (current) sel.value = current;
    }

    var homepage = mergeSection(DEFAULT_HOMEPAGE, inst.homepage);
    var voluntariado = mergeSection(DEFAULT_VOLUNTARIADO, inst.voluntariado);
    var contato = mergeSection(DEFAULT_CONTATO, inst.contato);
    renderHero(homepage);
    renderVoluntariadoPage(voluntariado);
    renderContatoPage(contato);

    function normalizeSocialUrl(s) {
      s = (s || '').trim();
      if (!s) return '';
      if (/^https?:\/\//i.test(s)) return s;
      return 'https://' + s;
    }

    document.querySelectorAll('[data-institucional]').forEach(function (el) {
      var key = el.getAttribute('data-institucional');
      var val = inst[key];
      if (val === undefined || val === null) return;
      if (key === 'objetivos' && Array.isArray(val)) {
        el.innerHTML = '<ul><li>' + val.map(function (x) { return String(x).replace(/</g, '&lt;'); }).join('</li><li>') + '</li></ul>';
      } else if (typeof val === 'string') {
        el.textContent = val;
      }
    });

    document.querySelectorAll('a[data-inst-href]').forEach(function (a) {
      var key = a.getAttribute('data-inst-href');
      if (!key || ['facebook', 'instagram', 'youtube'].indexOf(key) === -1) return;
      var url = normalizeSocialUrl(inst[key]);
      if (url) {
        a.href = url;
        a.setAttribute('target', '_blank');
        a.setAttribute('rel', 'noopener noreferrer');
        a.classList.remove('social-link-desativado');
        a.removeAttribute('aria-disabled');
      } else {
        a.href = '#';
        a.removeAttribute('target');
        a.setAttribute('rel', 'nofollow');
        a.classList.add('social-link-desativado');
        a.setAttribute('aria-disabled', 'true');
      }
    });

    document.querySelectorAll('.footer-bottom p').forEach(function (p) {
      if (p.querySelector('a[href*="privacidade"]')) return;
      var link = document.createElement('a');
      link.href = 'privacidade.html';
      link.textContent = 'Privacidade';
      link.style.marginRight = '0.75rem';
      p.insertBefore(document.createTextNode(' '), p.firstChild);
      p.insertBefore(link, p.firstChild);
    });

    document.querySelectorAll('a[data-inst-mailto]').forEach(function (a) {
      var em = (inst.email || '').trim();
      if (em) {
        a.href = 'mailto:' + em;
        if (!a.textContent.replace(/\s/g, '')) a.textContent = em;
      }
    });
  })();

  // ---- PIX na página Doar ----
  (function () {
    var box = document.getElementById('secao-pix');
    if (!box) return;
    var inst = D.getInstitutional() || {};
    var chave = (inst.pixChave || '').trim();
    if (!chave) {
      box.hidden = true;
      return;
    }
    box.hidden = false;
    var titularEl = document.getElementById('pix-titular');
    var chaveEl = document.getElementById('pix-chave-text');
    var qrImg = document.getElementById('pix-qr-img');
    var titular = (inst.pixTitular || '').trim();
    if (titularEl) {
      titularEl.textContent = titular ? 'Titular: ' + titular : '';
      titularEl.style.display = titular ? '' : 'none';
    }
    if (chaveEl) chaveEl.textContent = chave;
    var qrUrl = (inst.pixQrUrl || '').trim();
    if (qrImg && qrUrl) {
      qrImg.src = qrUrl;
      qrImg.alt = 'QR Code PIX';
      qrImg.hidden = false;
    } else if (qrImg) {
      qrImg.hidden = true;
    }
    var btnCopiar = document.getElementById('btn-copiar-pix');
    if (btnCopiar) {
      btnCopiar.addEventListener('click', function () {
        var done = function () {
          if (window.SiteToast) SiteToast.success('Chave PIX copiada.');
          else alert('Chave PIX copiada.');
        };
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(chave).then(done).catch(function () {
            alert('Copie manualmente: ' + chave);
          });
        } else {
          alert('Copie manualmente: ' + chave);
        }
      });
    }
  })();

  }); // D.ready
})();
