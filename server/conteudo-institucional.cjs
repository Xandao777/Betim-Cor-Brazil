'use strict';

/** Conteúdo aprovado para revisão. Não executa gravações nem altera dados por conta própria. */
function prepararInstitucional(current) {
  const inst = current || {};
  return Object.assign({}, inst, {
    historia: 'A Associação Cultural Afro-Brasileira Betim Cor BraZil foi fundada em 10 de novembro de 1995, em Betim (MG), a partir do desejo de unir a comunidade em torno de causas comuns. Ao longo de sua trajetória, ampliou sua atuação, mantendo os valores de solidariedade e inclusão.',
    missao: 'Promover o desenvolvimento social e cultural da comunidade, por meio de projetos, eventos e ações que fortaleçam os laços entre as pessoas e incentivem a participação cidadã.',
    visao: 'Ser referência em ações comunitárias e culturais na região, reconhecida pela transparência, pelo impacto positivo e pela capacidade de mobilizar pessoas em prol do bem comum.',
    objetivos: [
      'Promover atividades de relevância pública e social e ações socioeducativas em favor da igualdade racial.',
      'Atuar com ênfase nas populações negra, indígena, cigana e LGBTQIA+, combatendo a discriminação racial.',
      'Contribuir para a redução das desigualdades sociais, econômicas, financeiras, políticas e culturais.',
      'Ampliar a participação social e fortalecer a autoestima e a valorização do indivíduo.',
      'Amparar as pessoas idosas, assegurando a participação na comunidade, a dignidade e o bem-estar.'
    ],
    email: 'flaviojanuariogeral@gmail.com',
    telefone: '(31) 99719-0021',
    instagram: 'https://www.instagram.com/betimcorbrazil/',
    facebook: 'https://www.facebook.com/share/1KnvqQCTai/',
    youtube: 'https://www.youtube.com/@betimcorbrazil',
    pixChave: '',
    pixTitular: '',
    pixQrUrl: '',
    homepage: Object.assign({
      btn1Texto: 'Conheça-nos',
      btn1Url: 'index.html#nos',
      btn2Texto: 'Fazer doação',
      btn2Url: 'doar.html',
      imagemFundo: ''
    }, inst.homepage || {}, {
      titulo: 'COR BRAZIL',
      subtitulo: 'BETIM COR BRAZIL'
    }),
    voluntariado: {
      intro: 'Pessoas com 18 anos ou mais e disposição para o trabalho voluntário podem colaborar, de acordo com seu tempo disponível.',
      cartoes: [
        { titulo: 'Manifeste seu interesse', texto: 'Conte à associação como gostaria de contribuir.', linkUrl: 'contato.html', linkLabel: 'Entre em contato' },
        { titulo: 'Disponibilidade', texto: 'Participe de acordo com o tempo que você tem disponível.', linkUrl: 'contato.html', linkLabel: 'Fale conosco' },
        { titulo: 'Acompanhe as atividades', texto: 'Conheça os eventos e iniciativas divulgados pela associação.', linkUrl: 'eventos.html', linkLabel: 'Ver eventos' }
      ],
      contribuir: ['Ter 18 anos ou mais.', 'Ter disposição para o trabalho voluntário.', 'Informar a disponibilidade e as formas de contribuição no contato com a associação.'],
      ctaTexto: 'Quero ser voluntário',
      ctaUrl: 'contato.html'
    },
    contato: Object.assign({
      assuntos: [
        { value: 'duvida', label: 'Dúvida' },
        { value: 'sugestao', label: 'Sugestão' },
        { value: 'solicitacao', label: 'Solicitação / Inscrição' },
        { value: 'outro', label: 'Outro' }
      ]
    }, inst.contato || {}, { intro: 'Envie dúvidas, sugestões ou solicitações à Betim Cor Brazil pelo formulário ou entre em contato pelos canais oficiais.' })
  });
}

/** Gera uma prévia reversível; somente exemplos identificados são marcados como não publicados. */
function prepararConteudo(state, options) {
  const base = state || {};
  const result = Object.assign({}, base, { institutional: prepararInstitucional(base.institutional) });
  if (!options || !options.ocultarExemplos) return result;
  const exemplos = {
    news: r => r.id === '1' && r.titulo === 'Novo projeto de inclusão digital' && !r.conteudo,
    blog: r => r.id === '1' && r.titulo === 'Como podemos ampliar o voluntariado?',
    gallery: r => ((r.id === '1' && r.titulo === 'Evento Cultural 2024') || (r.id === '2' && r.titulo === 'Workshop Voluntários')) && !r.url,
    sponsors: r => ((r.id === '1' && r.nome === 'Patrocinador 1') || (r.id === '2' && r.nome === 'Patrocinador 2')) && !r.logo && !r.url
  };
  for (const key of Object.keys(exemplos)) {
    if (Array.isArray(base[key])) {
      result[key] = base[key].map(r => exemplos[key](r) ? Object.assign({}, r, { publicado: false }) : r);
    }
  }
  return result;
}

module.exports = { prepararInstitucional, prepararConteudo };
