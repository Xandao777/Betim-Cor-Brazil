'use strict';
const { prepararInstitucional, prepararConteudo } = require('../server/conteudo-institucional.cjs');
const { filterPublic } = require('../server/public-filter.cjs');
const { normalizeInstitutional } = require('../server/institutional-validate.cjs');

test('atualiza informações confirmadas e preserva imagem e botões existentes', function () {
  const current = { homepage: { imagemFundo: '/uploads/gallery/banner.jpg', btn1Texto: 'Conheça-nos', btn2Texto: 'Doar agora' }, contato: { assuntos: [{ value: 'outro', label: 'Outro' }] }, extra: 'preservar' };
  const result = normalizeInstitutional(prepararInstitucional(current));
  expect(result.historia).toContain('10 de novembro de 1995');
  expect(result.objetivos.join(' ')).toContain('igualdade racial');
  expect(result.email).toBe('flaviojanuariogeral@gmail.com');
  expect(result.homepage).toMatchObject({ titulo: 'COR BRAZIL', subtitulo: 'BETIM COR BRAZIL', imagemFundo: '/uploads/gallery/banner.jpg', btn2Texto: 'Doar agora' });
  expect(result.voluntariado.intro).toContain('18 anos');
  expect(result.pixChave).toBe('');
  expect(result.pixTitular).toBe('');
  expect(result.extra).toBe('preservar');
  expect(current.homepage.titulo).toBeUndefined();
});

test('marca exemplos conhecidos como rascunhos sem remover eventos nem registros', function () {
  const current = {
    events: [{ id: 'real', titulo: 'Festival Kizomba' }],
    news: [{ id: '1', titulo: 'Novo projeto de inclusão digital', publicado: true }, { id: 'real', titulo: 'Notícia real', publicado: true }],
    blog: [{ id: '1', titulo: 'Como podemos ampliar o voluntariado?', publicado: true }],
    gallery: [{ id: '1', titulo: 'Evento Cultural 2024', url: '' }, { id: 'real', titulo: 'Foto real', url: '/uploads/gallery/foto.jpg' }],
    sponsors: [{ id: '1', nome: 'Patrocinador 1', logo: '', url: '' }],
    documents: [{ id: 'real' }]
  };
  const patch = prepararConteudo(current, { ocultarExemplos: true });
  expect(patch.events).toEqual(current.events);
  expect(patch.documents).toEqual(current.documents);
  expect(patch.news).toHaveLength(2);
  expect(patch.news[0].publicado).toBe(false);
  expect(patch.news[1].publicado).toBe(true);
  expect(patch.gallery[0].publicado).toBe(false);
  expect(current.news[0].publicado).toBe(true);
  const publicData = filterPublic(patch);
  expect(publicData.gallery.map(g => g.id)).toEqual(['real']);
  expect(publicData.sponsors).toEqual([]);
  expect(publicData.blog).toEqual([]);
});

test('não altera exemplos por padrão', function () {
  const current = { news: [{ id: '1', titulo: 'Novo projeto de inclusão digital', publicado: true }] };
  expect(prepararConteudo(current).news).toEqual(current.news);
});


test('instalação nova de produção não recebe exemplos fictícios', function () {
  const { getSeedDefaults } = require('../server/seed.cjs');
  const original = process.env.ALLOW_DEMO_SEED;
  try {
    process.env.ALLOW_DEMO_SEED = '0';
    const seed = getSeedDefaults(require('../server/site-defaults.cjs'));
    for (const key of ['events','news','blog','gallery','sponsors','documents','members','admin_users']) {
      expect(seed[key]).toEqual([]);
    }
    expect(seed.institutional.email).toBe('flaviojanuariogeral@gmail.com');
  } finally {
    if (original === undefined) delete process.env.ALLOW_DEMO_SEED;
    else process.env.ALLOW_DEMO_SEED = original;
  }
});
