// Todo o texto do site fica aqui, para editar sem mexer nos componentes.

const img = (path: string) => `${import.meta.env.BASE_URL}images/${path}`

export const profile = {
  name: 'Taynan Pereira',
  role: 'Engenharia de software full stack',
  tagline: 'Construo plataformas web, APIs e integrações com IA que levam dados reais até as pessoas.',
  email: 'taynan28112003@gmail.com',
  linkedin: 'https://www.linkedin.com/in/taynan-pereira/',
  github: 'https://github.com/yRizer',
  location: 'Espírito Santo do Pinhal, SP',
  availability: 'aberto a vagas presenciais, híbridas e remotas',
}

export const stack = [
  { group: 'Web', items: ['React', 'TypeScript', 'Vite', 'PHP', 'Vue 3'] },
  { group: 'Back-end e dados', items: ['Node.js', 'Fastify', 'MySQL', 'PostgreSQL', 'Docker'] },
  { group: 'IA', items: ['Python', 'RAG', 'LangChain', 'LlamaIndex', 'TrOCR', 'YOLO'] },
]

export const ahp = {
  url: 'https://arquivohistoricopinhalense.com.br',
  host: 'arquivohistoricopinhalense.com.br',
  /** Telas reais do site, na ordem em que um pesquisador navega: do início até a leitura de um documento. */
  screens: [
    { tab: 'Início', path: '', src: img('ahp/inicio.webp'),
      caption: 'Página inicial com o acervo organizado por categorias.',
      alt: 'Página inicial do Arquivo Histórico Pinhalense, com logo, menu e texto de apresentação sobre fundo de documentos antigos' },
    { tab: 'Jornais', path: '/consulta.php', src: img('ahp/jornais.webp'),
      caption: 'Consulta de jornais com filtro por palavra-chave, editora e período: 3.071 edições.',
      alt: 'Tela de consulta de jornais com campos de palavra-chave, editora, ano inicial e final, e cartões de edições da Gazeta do Pinhal de 1907' },
    { tab: 'Livros da Câmara', path: '/consulta.php', src: img('ahp/livros-camara.webp'),
      caption: 'Livros de atas da Câmara Municipal desde 1879, com 1.035 registros.',
      alt: 'Tela de consulta dos Livros da Câmara com filtros e capas dos livros de atas de 1879 a 1895' },
    { tab: 'Páginas', path: '/files.php', src: img('ahp/paginas.webp'),
      caption: 'Cada documento abre página por página, com escolha de visualizador e download.',
      alt: 'Página do Livro de Atas nº 1, com seletor de visualizador, botão de download e miniaturas das páginas manuscritas' },
    { tab: 'Leitor', path: '/pdf/web/viewerAHP.php', src: img('ahp/manuscrito.webp'),
      caption: 'Visualizador próprio para ler manuscritos com zoom, rotação e tela cheia.',
      alt: 'Visualizador de documentos mostrando o termo de abertura manuscrito do Livro de Atas de 1879' },
    { tab: 'Busca no texto', path: '/pdf/web/viewerAHP.php', src: img('ahp/busca-ocr.webp'),
      caption: 'Busca dentro do jornal pelo texto extraído com OCR, com as ocorrências destacadas na página.',
      alt: 'Visualizador com a Gazeta do Pinhal de 1907 e a palavra Pinhal destacada em 11 ocorrências pela busca no texto' },
  ],
  figures: [
    { value: '5 mil+', label: 'documentos abertos ao público' },
    { value: 'Diário', label: 'acesso de alunos e pesquisadores' },
    { value: 'TCCs', label: 'e pesquisas do curso de História feitos com o acervo' },
  ],
  specs: [
    { k: 'papel', v: 'Engenheiro full stack e gestor da plataforma' },
    { k: 'stack', v: 'PHP, MySQL, HTML, CSS e JavaScript' },
    { k: 'recursos', v: 'Acervo por categorias, visualizador de documentos, galeria de fotos com carrossel' },
    { k: 'uso', v: 'Fonte de pesquisa dos alunos e base de TCCs e trabalhos acadêmicos de História' },
    { k: 'extensões', v: 'Três projetos de IA para ler e pesquisar o acervo' },
  ],
}

export const detector = {
  document: img('detector/documento.webp'),
  detection: img('detector/deteccao.webp'),
  line: img('detector/linha.webp'),
}

// Transcrição assistida: linhas reais do acervo, com o rascunho do modelo e a revisão humana salva na plataforma.
// Cada linha é uma lista de trechos: texto igual nos dois, ou { ia, fix } onde a pessoa corrigiu.
export type ReviewPart = string | { ia: string; fix: string }

export const htrScreens = [
  { src: img('htr/tela-revisao.webp'), w: 852, h: 948, url: 'HTR Transcriber · revisão',
    caption: 'Tela de revisão: o documento com as linhas detectadas, a linha em foco e o raio-X de confiança de cada trecho lido pelo modelo.',
    alt: 'Tela de revisão do HTR Transcriber com o documento original marcado em linhas, a linha recortada em foco, o raio-X de confiança colorido por trecho e o campo de transcrição definitiva' },
  { src: img('htr/tela-documentos.webp'), w: 813, h: 720, url: 'HTR Transcriber · documentos',
    caption: 'Seletor de documentos: 227 documentos, cada página com o progresso de linhas revisadas.',
    alt: 'Seletor de documentos do HTR Transcriber aberto, com pastas de atas e inquéritos e barras de progresso das linhas revisadas por página' },
]

export const htr = {
  repos: {
    pipeline: 'https://github.com/yRizer/Plataforma-HTR',
    site: 'https://github.com/yRizer/Site-Transcricao-HTR',
  },
  figures: [
    { value: '1.061', label: 'linhas revisadas por pessoas na plataforma' },
    { value: '7,2%', label: 'de erro por caractere no modelo atual (CER)' },
    { value: '32', label: 'páginas de atas e inquéritos já revisadas' },
  ],
  cycle: [
    { step: 'Detecta', tool: 'YOLO', text: 'encontra e recorta cada linha da página' },
    { step: 'Lê', tool: 'TrOCR', text: 'escreve um rascunho e dá a confiança de cada trecho' },
    { step: 'Revisa', tool: 'React + Express', text: 'uma pessoa confere, começando pelas linhas de menor confiança' },
    { step: 'Re-treina', tool: 'Extrair DB', text: 'as correções viram dataset e o modelo é treinado de novo' },
  ],
  specs: [
    { k: 'front-end', v: 'React 19, Vite, React Router' },
    { k: 'back-end', v: 'Node.js, Express 5, Multer; integra com o pipeline via Docker' },
    { k: 'pipeline', v: 'Python, YOLO, TrOCR (Hugging Face), OpenCV, PyMuPDF' },
    { k: 'escala', v: 'modo sequencial ou workers em paralelo com Redis Streams' },
    { k: 'busca', v: 'RAG com pgvector e Ollama sobre o texto revisado' },
  ],
  lines: [
    { src: img('htr/linha-pinhal.webp'), w: 899, h: 99, doc: 'Inquérito, 1884',
      parts: ['Como requer. ', { ia: 'Pinhos', fix: 'Pinhal' }, ' 8 de 9br.o de 1884'] as ReviewPart[] },
    { src: img('htr/linha-peixe.webp'), w: 865, h: 80, doc: 'Inquérito, 1884',
      parts: ['do Rio do ', { ia: 'Pixe', fix: 'Peixe' }, ', ', { ia: 'seru', fix: 'em' }, ' meu carto'] as ReviewPart[] },
    { src: img('htr/linha-inventario.webp'), w: 900, h: 70, doc: 'Inquérito, 1884',
      parts: ['deu a ', { ia: 'discrever', fix: 'descrever' }, ' no Inventario dos bens'] as ReviewPart[] },
    { src: img('htr/linha-houvesse.webp'), w: 883, h: 68, doc: 'Inquérito, 1884',
      parts: ['finado ', { ia: 'houresse', fix: 'houvesse' }, ' collocado em seu'] as ReviewPart[] },
  ],
}

export type Project = {
  kicker: string
  metric?: string
  title: string
  text: string
  tech: string
  links?: { label: string; href: string }[]
  half?: boolean
}

export const projects: Project[] = [
  {
    kicker: 'Web + IA · 2026',
    metric: '~92% de acerto',
    title: 'Plataforma de Transcrição Assistida',
    text: 'Modelo HTR baseado em TrOCR lê cada linha do manuscrito. Uma aplicação web mostra o documento com as linhas destacadas e o rascunho da IA, para a equipe só revisar. As correções voltam para o re-treino.',
    tech: 'React · Express · Python · TrOCR · Docker',
    links: [
      { label: 'Ver o case', href: '#transcricao' },
      { label: 'Código da plataforma', href: htr.repos.site },
      { label: 'Código do modelo', href: `${htr.repos.pipeline}/tree/main/services/transcription` },
    ],
  },
  {
    kicker: 'IA · 2026',
    metric: 'RAG',
    title: 'Busca Semântica em Acervos Históricos',
    text: 'Pesquisadores fazem perguntas em linguagem natural e recebem respostas embasadas nas atas e inquéritos transcritos, recuperados de um banco vetorial.',
    tech: 'Python · LangChain · LlamaIndex · banco vetorial · Docker',
    links: [{ label: 'Código', href: `${htr.repos.pipeline}/tree/main/services/rag` }],
  },
  {
    kicker: 'Visão computacional · 2026',
    metric: '95–97% de acerto',
    title: 'Detector de Linhas Manuscritas',
    text: 'Modelo YOLO treinado com mais de 150 mil linhas de manuscritos de 1600 a 1950 e ajustado com páginas do acervo. Recorta as linhas que a transcrição vai ler.',
    tech: 'Python · YOLO · Docker',
    links: [{ label: 'Código', href: `${htr.repos.pipeline}/tree/main/services/line_detection` }],
  },
  {
    kicker: 'API · TCC',
    title: 'API da Vinícola',
    text: 'Back-end do TCC: itens com QR code e imagens, cadastro, login e reservas de visitas, com banco MySQL e Docker. O app que usa a API roda no celular mais abaixo.',
    tech: 'Node.js · Fastify · MySQL',
    links: [{ label: 'Código', href: 'https://github.com/yRizer/TestesTccVinicola' }],
    half: true,
  },
  {
    kicker: 'Full stack · 2025',
    title: 'Cadastro e Login de Usuários',
    text: 'Teste técnico para vaga de back-end: autenticação, edição de perfil e upload de foto com limpeza dos arquivos antigos. Responsivo do desktop ao celular.',
    tech: 'PHP · MySQL · JavaScript',
    links: [{ label: 'Código', href: 'https://github.com/yRizer/Sistema-Basico-de-Usuarios' }],
    half: true,
  },
]

/** Apps que rodam de verdade dentro do celular do portfólio (versões web geradas por npm run build:app). */
export type MobileApp = {
  id: string
  name: string
  kicker: string
  desc: string
  tech: string
  links: { label: string; href: string }[]
  /** versão web do app, servida junto com o site */
  app: string
  /** página que mostra o app sozinho: dentro do celular no computador, em tela cheia no celular */
  page: string
  /** pasta do app vista de dentro de app/ (lá o BASE_URL relativo não serve) */
  pageSrc: string
  screens: { src: string; caption: string }[]
  /** dica mostrada embaixo do celular quando o app está rodando */
  hint?: string
}

export const pinhalTour: MobileApp = {
  id: 'pinhaltour',
  name: 'PinhalTour',
  kicker: 'Também no celular · 2025',
  desc: 'Plataforma de turismo inteligente de Espírito Santo do Pinhal, feita em trio. O app traça rotas como a do Café e do Vinho com Mapbox, mostra eventos e pontos turísticos e lê QR codes dos totens.',
  tech: 'React Native · Expo · Mapbox · TypeScript',
  links: [{ label: 'Código', href: 'https://github.com/yRizer/PinhalTour' }],
  app: `${import.meta.env.BASE_URL}pinhaltour/`,
  page: `${import.meta.env.BASE_URL}app/`,
  pageSrc: '../pinhaltour/',
  screens: [
    { src: img('pinhaltour/inicio.webp'), caption: 'Tela inicial com rotas, categorias e eventos' },
    { src: img('pinhaltour/eventos.webp'), caption: 'Calendário de eventos da cidade' },
    { src: img('pinhaltour/igreja.webp'), caption: 'Página de um ponto turístico' },
    { src: img('pinhaltour/mapa.webp'), caption: 'Mapa com os pontos por categoria' },
    { src: img('pinhaltour/rota.webp'), caption: 'Rota traçada até o local' },
  ],
}

export const vinicola: MobileApp = {
  id: 'vinicola',
  name: 'Vinícola',
  kicker: 'Também no celular · TCC',
  desc: 'App do TCC, feito em equipe, para visitas a uma vinícola: o visitante lê o QR code de garrafas e pontos da vinícola para conhecer a história de cada um, vê o catálogo e agenda a visita. Fiz a API em Fastify e MySQL que ele usa. Aqui ela roda simulada no seu navegador, com os mesmos dados e regras.',
  tech: 'React Native · Expo · Fastify · MySQL',
  links: [
    { label: 'Código do app', href: 'https://github.com/GaBr1elZ/TccVinicola' },
    { label: 'API', href: 'https://github.com/yRizer/TestesTccVinicola' },
  ],
  app: `${import.meta.env.BASE_URL}vinicola/`,
  page: `${import.meta.env.BASE_URL}app/?app=vinicola`,
  pageSrc: '../vinicola/',
  screens: [
    { src: img('vinicola/inicio.webp'), caption: 'Boas-vindas com login, QR code e acesso sem conta' },
    { src: img('vinicola/scanner.webp'), caption: 'Leitor de QR code das garrafas e pontos da vinícola' },
    { src: img('vinicola/item.webp'), caption: 'História do item lido, vinda da API' },
    { src: img('vinicola/reservas.webp'), caption: 'Agendamento de visitas com tipo de tour' },
  ],
  hint: 'Para entrar, use a conta de demonstração: na tela de login, é só tocar no aviso.',
}

export const mobileApps = [pinhalTour, vinicola]

export const timeline = [
  {
    when: 'abr 2022 — hoje',
    title: 'Engenheiro de Software Full Stack e Gestor de Plataforma Digital',
    org: 'Arquivo Histórico Pinhalense',
    bullets: [
      'Desenvolvimento e manutenção da plataforma pública do acervo em PHP e MySQL.',
      'Detector de linhas manuscritas com YOLO, de 95% a 97% de acerto.',
      'Plataforma web de transcrição assistida em React e Node.js com modelo HTR de cerca de 92% de acerto.',
      'Busca semântica com RAG sobre as transcrições, em Python e Docker.',
    ],
  },
  {
    when: '2022 — 2025',
    title: 'Graduação em Engenharia de Computação',
    org: 'Unipinhal',
    bullets: ['TCC: sistema com QR code para vinícola, com API em Fastify e MySQL.'],
  },
]
