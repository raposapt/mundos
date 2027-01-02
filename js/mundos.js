/* mundos.js — o registo dos mundos: nome, cores e separadores. Para criar um mundo fixo, junta uma linha aqui e uma função em M.vistas. */
(() => {
const M = window.M;
/* c cor · t texto sobre a cor · p fundo de dia · n fundo de noite · a cor dos botões */
M.MUNDOS = [
  ['corpo', 'Corpo', 'Força, ioga, pilates', '#f0a92b', '#2a1800', '#fff6e3', '#211809', '#a8480f', [['seq', 'Sequências'], ['bib', 'Biblioteca'], ['reg', 'Registo']]],
  ['rosto', 'Rosto', 'Cara, couro cabeludo, higiene', '#8fd0c8', '#0b3735', '#ecf8f6', '#0e2322', '#0f6c70', [['manha', 'Manhã'], ['noite', 'Noite'], ['ex', 'Exercícios']]],
  ['investigacao', 'Investigação', 'Biomedicina e engenharia', '#3b2a7d', '#ffffff', '#f3f0fc', '#171130', '#4b36a0', [['mesa', 'Mesa'], ['projectos', 'Projectos'], ['artigos', 'Artigos'], ['areas', 'Áreas'], ['protocolos', 'Protocolos'], ['docs', 'Documentos']]],
  ['ensino', 'Ensino', 'Física e Química', '#465a66', '#ffffff', '#eef2f3', '#161d21', '#35505f', [['aulas', 'Turmas'], ['licao', 'Lição'], ['docs', 'Documentos']]],
  ['mente', 'Mente', 'Psicologia e neurociência', '#7a3b5e', '#ffffff', '#faf0f5', '#25121c', '#7a3b5e', [['estudo', 'Estudo'], ['fila', 'O que ler'], ['docs', 'Documentos']]],
  ['instrumentos', 'Instrumentos', 'Seis instrumentos: aulas, pautas e repertório', '#5a2c17', '#ffffff', '#faf3ec', '#22130b', '#7c3d1f', [['hoje', 'Hoje'], ['estante', 'Partituras'], ['espectaculos', 'Espectáculos'], ['sessao', 'Onde ficaste'], ['aulas', 'Aulas'], ['pauta', 'Pauta'], ['bib', 'Biblioteca'], ['cons', 'Conservatório'], ['comprar', 'Comprar'], ['metro', 'Metrónomo'], ['docs', 'Ligações']]],
  ['coro', 'Voz e coro', 'Ensaios, repertório, canto', '#8c1d2f', '#ffffff', '#fcf0f0', '#280c12', '#8c1d2f', [['ensaio', 'Ensaio'], ['estante', 'Partituras'], ['espectaculos', 'Espectáculos'], ['repertorio', 'Repertório'], ['vocalizos', 'Vocalizos']]],
  ['linguas', 'Línguas', 'Italiano e francês', '#1d4fa3', '#ffffff', '#edf3fc', '#0d1b36', '#1d4fa3', [['cartas', 'Cartas'], ['ouvir', 'Ouvir'], ['falar', 'Conversar']]],
  ['tenis', 'Ténis', 'Ténis, pingue-pongue, futebol', '#b4562b', '#ffffff', '#fcf2ec', '#2a150b', '#99431c', [['aula', 'Aula de hoje'], ['tecnica', 'Técnicas'], ['tactica', 'Posição'], ['pp', 'Pingue-pongue'], ['futebol', 'Futebol']]],
  ['jiujitsu', 'Jiu-jitsu', 'Técnicas da semana', '#6b6a2e', '#ffffff', '#f6f5e6', '#1d1d0d', '#5a5a20', [['semana', 'Esta semana'], ['tecnicas', 'Todas as técnicas'], ['treino', 'Registo']]],
  ['danca', 'Dança', 'Lindy hop, flamenco, salsa', '#c2255c', '#ffffff', '#fdeff4', '#2c0a17', '#b01e51', [['passos', 'Passos'], ['compas', 'Compás'], ['bailes', 'Bailes']]],
  ['casa', 'Casa', 'Tarefas, contas e arranjos', '#3f7a45', '#ffffff', '#eff6ef', '#0f1f12', '#2f6a38', [['hoje', 'Hoje'], ['tarefas', 'Tarefas'], ['contas', 'Contas'], ['arranjos', 'Arranjos'], ['garantias', 'Garantias']]],
  ['cozinha', 'Cozinha', 'Jantar e marmita', '#cf3b22', '#ffffff', '#fdf1ed', '#2b0e08', '#b83019', [['hoje', 'Hoje'], ['semana', 'Semana'], ['receitas', 'Receitas'], ['batidos', 'Batidos'], ['compras', 'Compras']]],
  ['roupa', 'Roupa', 'Vestir, comprar, vender', '#e79a84', '#3a140b', '#fdf2ee', '#26120d', '#9a4630', [['hoje', 'O que vestir'], ['armario', 'Guarda-roupa'], ['cuidar', 'Lavandaria'], ['malas', 'Malas'], ['inventario', 'Inventário'], ['comprar', 'Comprar'], ['vender', 'Vender']]],
  ['cinema', 'Cinema', 'O filme de hoje', '#1b1613', '#f7f1e1', '#f3efe8', '#12100e', '#5c1a1e', [['hoje', 'Hoje'], ['lista', 'A minha lista'], ['listas', 'Listas'], ['ideias', 'Sugestões']]],
  ['leitura', 'Leitura', 'Livros e audiolivros', '#1f5a4a', '#ffffff', '#eef6f2', '#0d211b', '#1f5a4a', [['agora', 'A ler'], ['fila', 'A seguir'], ['listas', 'Listas'], ['ideias', 'Sugestões'], ['ouvir', 'Audiolivro'], ['tabela', 'Biblioteca']]],
  ['viagem', 'Viagem', 'Aprender no caminho', '#34749b', '#ffffff', '#edf5f9', '#0d1f2a', '#2a6488', [['agora', 'Pôr a tocar'], ['listas', 'Listas de música'], ['licao', 'Mini-lição'], ['noticias', 'Resumo do mundo']]],
  ['conversa', 'Conversa', 'Pessoas, Claude, dot', '#e3cc9f', '#3a2208', '#fbf5e8', '#241b0e', '#8a4b24', [['pessoas', 'Pessoas'], ['temas', 'Temas'], ['claude', 'Falar aqui']]],
  ['noite', 'Noite', 'Preparar amanhã e dormir', '#10224a', '#ffffff', '#eef2fa', '#0a1430', '#1f4a86', [['amanha', 'Amanhã'], ['som', 'Sons'], ['respirar', 'Respirar']]]
].map(([id, nome, sub, c, t, p, n, a, seps]) => ({id, nome, sub, c, t, p, n, a, seps}));
/* mundos criados na página ficam nos dados, com tipo 'mundo' */
M.todos = () => [...M.MUNDOS, ...M.itens('mundo').map(m => ({id: 'x' + m.id.replace(/[^a-z0-9]/gi, ''), chave: m.id, nome: m.nome, sub: m.sub || 'Mundo teu', c: m.cor || '#2d5fa8', t: '#fff', p: '#f2f5fa', n: '#121a26', a: m.cor || '#2d5fa8', seps: (m.spec?.seps || []).map(s => [s.k, s.n]).slice(0, 4).concat(m.spec ? [] : [['notas', 'Notas'], ['ligacoes', 'Ligações']]), meu: true}))];
M.mundo = id => M.todos().find(m => m.id === id);
M.cores = m => `--c:${m.c};--t:${m.t};--p:${m.p};--n:${m.n};--a:${m.a}`;

/* ligações por mundo: as gerais estão aqui, as tuas ficam nos dados (estado/ligacoes) */
const L = {
  investigacao: [['Gmail', 'https://mail.google.com/'], ['Drive', 'https://drive.google.com/'], ['Slack', 'https://app.slack.com/client'], ['NotebookLM', 'https://notebooklm.google.com/'], ['Benchling', 'https://benchling.com/'], ['Zotero', 'https://www.zotero.org/mylibrary'], ['PubMed', 'https://pubmed.ncbi.nlm.nih.gov/'], ['Google Scholar', 'https://scholar.google.com/'], ['Elicit', 'https://elicit.com/'], ['Trello', 'https://trello.com/']],
  ensino: [['Google Classroom', 'https://classroom.google.com/'], ['Escola Virtual', 'https://www.escolavirtual.pt/'], ['Aula Digital', 'https://auladigital.leya.com/'], ['PhET', 'https://phet.colorado.edu/pt/']],
  instrumentos: [['IMSLP', 'https://imslp.org/'], ['Mutopia', 'https://www.mutopiaproject.org/'], ['This is Classical Guitar', 'https://www.thisisclassicalguitar.com/'], ['Flute Tunes', 'https://www.flutetunes.com/'], ['musictheory.net', 'https://www.musictheory.net/exercises']],
  coro: [['WhatsApp', 'https://web.whatsapp.com/'], ['CPDL (partituras corais)', 'https://www.cpdl.org/'], ['Requiem no IMSLP', 'https://imslp.org/wiki/Requiem_in_D_minor%2C_K.626_(Mozart%2C_Wolfgang_Amadeus)']],
  leitura: [['Audible', 'https://www.audible.com/'], ['LibriVox (domínio público)', 'https://librivox.org/'], ['Kindle', 'https://read.amazon.com/'], ['Projecto Gutenberg', 'https://www.gutenberg.org/']],
  conversa: [['Claude', 'https://claude.ai/new'], ['ChatGPT', 'https://chatgpt.com/']]
};
M.ligacoes = m => [...(M.le('estado/ligacoes', {})[m] || []), ...(L[m] || []).map(([n, u]) => ({n, u, geral: true}))].filter(l => !(M.le('estado/ligacoes', {})['-' + m] || []).includes(l.u));
/* o que se pode guardar como ligação: páginas, notas do Obsidian e artigos do Zotero. As duas últimas abrem o programa no computador. */
M.ligBoa = u => /^(https?:\/\/|obsidian:\/\/open\b|zotero:\/\/(select|open-pdf)\b)/i.test(u || '');
M.ligAlvo = u => /^https?:/i.test(u) ? 'target="_blank" rel="noopener"' : '';
/* dentro da app do Claude, um endereço que não é da Web pode não abrir: fica sempre à mão copiá-lo */
M.ligCopia = u => /^https?:/i.test(u) ? '' : `<button class="ic" data-cl="${M.esc(u)}" title="Copiar o endereço" aria-label="Copiar o endereço">${M.ic('copia')}</button>`;
document.addEventListener('click', e => { const b = e.target.closest?.('[data-cl]'); if (b) M.copia(b.dataset.cl); });
/* desenha as ligações de um mundo, com botão para juntar e tirar */
M.barraLigacoes = (m, f = () => true) => `<div class="atalhos" data-atalhos="${m}">${M.ligacoes(m).filter(f).map((l, i) => `<span class="atalho"><a href="${M.esc(l.u)}" ${M.ligAlvo(l.u)}>${M.esc(l.n)}</a>${/claude\.ai\/(code\/)?artifact\//.test(l.u) ? `<button data-dentro="${M.esc(l.u)}" data-n="${M.esc(l.n)}" title="Abrir dentro do painel" aria-label="Abrir ${M.esc(l.n)} dentro do painel">${M.ic('grelha')}</button>` : ''}${M.ligCopia(l.u)}<button data-tira="${M.esc(l.u)}" aria-label="Tirar ${M.esc(l.n)}">${M.ic('x')}</button></span>`).join('')}<button class="lig" data-junta>${M.ic('mais')} Ligação</button></div>`;
document.addEventListener('click', e => {
  const cx = e.target.closest?.('[data-atalhos]'); if (!cx) return; const m = cx.dataset.atalhos, b = e.target.closest('button'); if (!b) return;
  const todas = M.le('estado/ligacoes', {});
  if (b.dataset.dentro) { M.folha(b.dataset.n, '<div class="embute"></div>', x => { x.parentElement.classList.add('larga'); M.embute(x.firstChild, b.dataset.dentro, b.dataset.n, '76vh'); }); }
  else if (b.dataset.tira) { const u = b.dataset.tira, meu = (todas[m] || []).some(l => l.u === u), antes = JSON.stringify(todas); M.poe('estado/ligacoes', meu ? {...todas, [m]: todas[m].filter(l => l.u !== u)} : {...todas, ['-' + m]: [...(todas['-' + m] || []), u]}); cx.outerHTML = M.barraLigacoes(m); M.avisa('Ligação tirada.', 'Desfazer', () => { M.poe('estado/ligacoes', JSON.parse(antes)); M.rota(); }); }
  else if ('junta' in b.dataset) M.folha('Nova ligação', `<form class="form"><label>Nome<input name="n" required maxlength="60" autofocus></label><label>Endereço<input name="u" type="url" required placeholder="https://…"></label><p class="nota">Também serve uma nota do Obsidian («Copiar URL do Obsidian», no menu da nota) ou uma ligação do Zotero. Essas abrem no computador onde tens o programa.</p><button class="bt cheio">Guardar</button></form>`, (x, fecha) => { x.querySelector('form').onsubmit = ev => { ev.preventDefault(); const f = M.campos(ev.target); if (!M.ligBoa(f.u.trim())) return M.avisa('O endereço tem de começar por https://, obsidian://open ou zotero://select.'); M.poe('estado/ligacoes', {...todas, [m]: [...(todas[m] || []), {n: f.n.trim(), u: f.u.trim()}]}); fecha(); cx.outerHTML = M.barraLigacoes(m); }; });
});
})();
