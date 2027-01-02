/* m-estante.js — o separador Partituras: os teus materiais por instrumento, a procura, e as páginas que abrem cá dentro.
   Rotas: #instrumentos-estante, …-de~piano, …-q~palavras, …-<ficheiro>, …-mu~<caminho>, …-imslp~palavras, …-io~<obra do IMSLP>, …-web~<endereço>. */
(() => {
const M = window.M, {$, $$, esc, ic} = M, E = M.estante, I = M.imslp, CLAUDE = !!window.claude?.use;
const SITIO = 'https://raposapt.github.io/mundos/';      /* o Mundos no browser, onde outros sites podem abrir cá dentro */
const NI = {piano: 'Piano', violino: 'Violino', violoncelo: 'Violoncelo', flauta: 'Flauta', guitarra: 'Guitarra', acordeao: 'Acordeão', voz: 'Voz e coro', teoria: 'Teoria', geral: 'Outras'};
const LETRA = {p: 'piano', v: 'violino', c: 'violoncelo', f: 'flauta', g: 'guitarra', a: 'acordeao', z: 'voz'};
/* o que fica escolhido enquanto a página está aberta, para voltares de uma partitura ao mesmo sítio */
const est = {
  /* nos Instrumentos a escolha é a da barra de cima («ins»), ou «Todos» (vazio), ou voz, teoria e outras. Fica guardada para a próxima vez. */
  instrumentos: {q: '', ab: new Set(), y: 0, get i() { const c = M.cfg('partituras', ''); return c === 'ins' ? M.ins.actual() : c; },
    set i(k) { const s = M.ins.ordem.includes(k), c = s ? 'ins' : k; if (s) M.ins.escolhe(k); if (M.cfg('partituras', '') !== c) M.poeCfg('partituras', c); this.y = 0; M.ins.pinta(); }},
  coro: {q: '', i: 'voz', ab: new Set(), y: 0}
};
M.estanteIns = () => est.instrumentos.i;
/* a barra mudou de instrumento: a lista refaz-se no sítio, com o que estiver escrito na procura */
M.estanteMuda = () => { const s = est.instrumentos; s.y = 0; if (s.pinta) { s.pinta(); scrollTo(0, 0); } else M.ir(vai('instrumentos')); };
const vai = (m, id) => `#${m}-estante${id ? '-' + id : ''}`, cod = s => encodeURIComponent(s).replace(/[-!'()*~]/g, c => '%' + c.charCodeAt(0).toString(16).toUpperCase());
const visiveis = m => E.lista().filter(x => !E.meu(x.id).x && (m !== 'coro' || x.i === 'voz'));

/* ---------- a Mutopia: índice cá dentro, carregado só quando se procura ---------- */
let muP = null;
const mutopia = () => M.mutopia ? Promise.resolve(M.mutopia) : (muP = muP || M.corre('js/dados-mutopia.js', 'bloco-mutopia').then(() => M.mutopia, () => { muP = null; return null; }));
const MUT = 'https://mutopiaproject.github.io/MutopiaProject/ftp/', LIC = ['domínio público', 'CC BY', 'CC BY-SA'];
const muUrl = p => `${MUT}${p[0]}/${p[0].split('/').pop()}${p[6] ? '-a4-pdfs.zip' : '-a4.pdf'}`, NOMES_MU = {TarregaF: 'F. Tárrega', BeethovenLv: 'L. van Beethoven', GranadosE: 'E. Granados', Traditional: 'Tradicional', Anonymous: 'Anónimo'}, nomeMu = k => NOMES_MU[k] || (M.mutopia.comp[k] || k).replace(/\s*\([\d-]+\)$/, ''), muAutor = p => nomeMu(p[0].split('/')[0]);
const procuraMu = (q, i) => { const w = E.sem(q).split(/\s+/).filter(Boolean), L = Object.keys(LETRA).find(k => LETRA[k] === i); if (!w.length) return [];
  return M.mutopia.pecas.filter(p => { const s = p.s = p.s || E.sem(`${p[1]} ${muAutor(p)} ${p[2]} ${p[0]}`); return w.every(k => s.includes(k)); }).sort((a, b) => (L ? b[3].includes(L) - a[3].includes(L) : 0) || a[1].localeCompare(b[1], 'pt', {numeric: true})); };

/* ---------- a lista ---------- */
/* a mesma peça em várias versões (parte solta, com piano, outra edição) ocupa uma linha só */
const nat = (a, b) => a.localeCompare(b, 'pt', {numeric: true}), pesoV = x => !x.v ? 0 : /^(com )?piano/i.test(x.v) ? (/outra/.test(x.v) ? 3 : 2) : 1;   /* a parte de quem toca vem primeiro */
const sonsDe = p => p.map(E.sonsDe).find(l => l.length) || [];
const junta = l => { const m = new Map(); for (const x of l) { const k = [x.i, x.g, x.a, x.t].join('|'); m.has(k) ? m.get(k).push(x) : m.set(k, [x]); } return [...m.values()].map(p => p.length > 1 ? p.sort((a, b) => pesoV(a) - pesoV(b) || nat(a.v || '', b.v || '')) : p); };
const ONDE = {pasta: ['pc', 'Está na pasta deste computador'], aparelho: ['certo', 'Guardada neste aparelho, abre sem rede'], nuvem: ['nuvem', 'Abre em qualquer aparelho teu'], longe: ['pasta', 'Só na pasta do computador']};
const linha = (m, p, dizIns) => {
  const x = p[0], s = sonsDe(p), mu = E.meu(x.id), o = ONDE[E.onde(x.id)], sub = [dizIns ? NI[x.i] : '', x.a, x.n && x.n !== x.g && !x.t.includes(x.n.replace(/\D/g, '')) ? x.n : '', mu.p > 1 ? `ficaste na p. ${mu.p} de ${mu.n}` : ''].filter(Boolean).join(' · ');
  const vs = p.length > 1 || s.length && x.k === 'pdf' ? `<span class="e-v">${p.map((y, i) => `<a href="${vai(m, y.id)}">${esc(y.v || (p.length > 1 ? `Edição ${i + 1}` : 'Partitura'))}</a>`).join('')}${s.length ? `<a href="${vai(m, s[0].id)}">${ic('som')} ${s.length}</a>` : ''}</span>` : '';
  return `<li><a class="e-t" href="${vai(m, x.id)}"><b>${esc(x.t)}</b>${sub ? `<small>${esc(sub)}</small>` : ''}</a>${vs}<span class="e-o" title="${o[1]}" role="img" aria-label="${o[1]}">${ic(o[0])}</span><button class="ic e-e" data-est="${x.id}" aria-pressed="${!!mu.e}" aria-label="Favorita: ${esc(x.t)}">${ic('estrela')}</button></li>`;
};
const soltos = (m, l) => l.map(v => `<li><a class="e-t" href="${vai(m, v[0].id)}"><b>${esc(v.length > 1 ? v[0].g === 'Outros' ? v[0].t : v[0].g : v[0].t)}</b><small>${v.length > 1 ? v.length + ' gravações' : 'gravação'}</small></a><span class="e-o">${ic('som')}</span></li>`).join('');
const ordena = l => l.sort((a, b) => a[0].no - b[0].no || nat(a[0].a, b[0].a) || nat(a[0].t, b[0].t));
/* grupos de um instrumento: primeiro os graus, depois os outros por nome */
function grupos(l) {
  const g = new Map(); for (const x of l) { const k = x.g || 'Outras'; g.has(k) ? g.get(k).push(x) : g.set(k, [x]); }
  const peso = k => { const n = k.match(/^(\d+)\.º (ano|grau)$/); return n ? +n[1] + (n[2] === 'grau' ? .5 : 0) - (k === '0.º grau' ? 1 : 0) : 99; };
  return [...g].sort((a, b) => peso(a[0]) - peso(b[0]) || nat(a[0], b[0]));
}

/* ---------- o ecrã ---------- */
let temNuvem = false; const FOLHA = ['pdf', 'imagem', 'notas'];
const resumo = m => { const l = visiveis(m), o = {pasta: 0, aparelho: 0, nuvem: 0, longe: 0}; l.forEach(x => o[E.onde(x.id)]++); return {l, o, longe: o.longe, porLevar: temNuvem ? l.filter(x => !E.naNuvem(x.id) && E.onde(x.id) !== 'longe') : []}; };
function estante(fora, m) {
  fora.innerHTML = '<div class="pilha"></div>'; const el = fora.firstChild;
  const s = est[m], seis = m === 'coro' ? [] : M.ins.ordem;
  M.marca(m, 'Partituras', vai(m));
  el.innerHTML = `<div class="e-topo"><label class="e-q">${ic('lupa')}<input type="search" data-q placeholder="Peça ou compositor" value="${esc(s.q)}" aria-label="Procurar partituras" autocomplete="off" enterkeyhint="search"></label><button class="bt" data-junta aria-label="Juntar ficheiros">${ic('mais')}<span>Juntar ficheiros</span></button></div><p class="nota" data-dica style="margin:-6px 0 0">Procura nas tuas, no IMSLP, na Mutopia e noutros sites. Depois escolhes onde abrir.</p>
  ${m !== 'coro' ? '<div class="chips" data-ins></div>' : ''}
  <div class="pilha" data-l></div><div data-of></div><input type="file" multiple hidden data-f accept=".pdf,.zip,.mp3,.m4a,.aac,.ogg,.wav,.flac,.mp4,.webm,.jpg,.jpeg,.png,.webp,.musicxml,.mxl,.gp,.gp3,.gp4,.gp5,.gpx">`;
  const L = $('[data-l]', el), q = $('[data-q]', el), dica = $('[data-dica]', el);
  const pinta = () => {
    /* as contagens fazem-se de cada vez: num aparelho novo, a lista chega depois de a página abrir */
    const todas = visiveis(m), cont = {}; for (const [x] of junta(todas.filter(x => FOLHA.includes(x.k)))) cont[x.i] = (cont[x.i] || 0) + 1;
    const resto = Object.keys(NI).filter(i => cont[i] && !seis.includes(i)), ins = [...seis, ...resto]; if (m !== 'coro' && todas.length && s.i && !ins.includes(s.i)) s.i = '';
    const w = s.q.trim(); dica.hidden = !!w; const cx = $('[data-ins]', el); if (cx) { const h = ['', ...resto].map(i => `<button data-i="${i}">${i ? `${NI[i]} <small>${cont[i]}</small>` : 'Tudo'}</button>`).join(''); if (cx.h !== h) cx.innerHTML = cx.h = h; cx.hidden = !!w || !resto.length && !s.i; $$('button', cx).forEach(b => b.setAttribute('aria-pressed', b.dataset.i === s.i)); }
    if (w) return resultados(L, m, w); s.f = ''; delete L.dataset.q; L.onclick = null;
    const si = s.i, l = visiveis(m).filter(x => !si || x.i === si), pdf = l.filter(x => FOLHA.includes(x.k)), rec = l.filter(x => E.meu(x.id).q).sort((a, b) => E.meu(b.id).q - E.meu(a.id).q).slice(0, 6), fav = junta(pdf).filter(p => p.some(x => E.meu(x.id).e)), sol = E.sonsSoltos().filter(v => l.includes(v[0]));
    const out = l.filter(x => x.k === 'outro' || x.k === 'video');
    const semMu = !M.mutopia && m !== 'coro'; if (semMu) mutopia().then(x => x && el.isConnected && !s.q.trim() && pinta());
    if (!todas.length && m === 'coro') { L.innerHTML = vazio(m); return; }
    const grelha = [], sem = [], fecha = () => { if (sem.length) grelha.push(semNada(sem.splice(0))); };
    for (const [i, y] of si || m === 'coro' ? [[si, pdf]] : ins.map(i => [i, pdf.filter(x => x.i === i)])) {
      if (!y.length && seis.includes(i)) { if (si) grelha.push(semTuas(i)); else sem.push(i); continue; }
      const g = grupos(y); fecha(); if (!g.length) continue;
      grelha.push(`<section class="cartao e-g"><h2 class="e-in">${m === 'coro' ? 'Coro' : `${seis.includes(i) ? M.ins.fig(i) : ''}${NI[i] || 'Partituras'}`} <small>${junta(y).length}</small></h2>${g.map(([k, z]) => { const j = ordena(junta(z)), id = i + '|' + k; return `<details data-g="${esc(id)}" ${s.ab.has(id) || g.length === 1 ? 'open' : ''}><summary>${esc(k)} <small>${j.length}</small></summary><ul class="e-ls">${j.map(p => linha(m, p)).join('')}</ul></details>`; }).join('')}</section>`);
    }
    fecha();
    L.innerHTML = `${rec.length ? `<section><h2 class="e-h">A continuar</h2><div class="e-rec">${rec.map(x => { const u = E.meu(x.id); return `<a href="${vai(m, x.id)}"><b>${esc(x.t)}</b><small>${esc([x.a, x.v].filter(Boolean).join(' · ') || NI[x.i])}</small><i><u style="width:${u.n > 1 ? Math.max(4, u.p / u.n * 100) : 100}%"></u></i><small>${x.k === 'som' ? 'gravação' : u.n > 1 ? `p. ${u.p} de ${u.n}` : 'uma página'}</small></a>`; }).join('')}</div></section>` : ''}
    ${fav.length ? `<section class="cartao"><h2>Favoritas</h2><ul class="e-ls">${ordena(fav).map(p => linha(m, p)).join('')}</ul></section>` : ''}
    ${grelha.join('')}
    ${seis.includes(si) ? livresDe(m, si) : ''}
    ${sol.length ? `<section class="cartao e-g"><details data-g="sons" ${s.ab.has('sons') ? 'open' : ''}><summary>Gravações sem partitura <small>${sol.length}</small></summary><ul class="e-ls">${soltos(m, sol)}</ul></details></section>` : ''}
    ${out.length ? `<section class="cartao e-g"><details data-g="outros" ${s.ab.has('outros') ? 'open' : ''}><summary>Outros ficheiros <small>${out.length}</small></summary><ul class="e-ls">${out.map(x => linha(m, [x])).join('')}</ul></details></section>` : ''}${todas.length ? '' : vazio(m)}`;
  };
  const oficina = () => { const o = $('[data-of]', el); if (o) o.innerHTML = ondeEstao(m); };
  s.pinta = pinta; pinta(); oficina(); scrollTo(0, s.y); E.nuvem().then(n => { const t = !!n?.sobe; if (t !== temNuvem) { temNuvem = t; oficina(); } }); M.aoSair(() => { s.y = scrollY; s.pinta = null; });
  let t; q.oninput = () => { s.q = q.value; clearTimeout(t); t = setTimeout(pinta, 140); };
  q.onkeydown = e => { if (e.key === 'Escape' && q.value) { e.stopPropagation(); q.value = s.q = ''; pinta(); } };
  let tr; const refaz = () => { clearTimeout(tr); tr = setTimeout(() => { if (!el.isConnected) return; pinta(); oficina(); }, 200); }; M.quando('estado/estante-l', refaz); M.quando('estado/estante-nuvem', refaz);
  el.addEventListener('toggle', e => { const g = e.target.dataset?.g; if (!g) return; e.target.open ? s.ab.add(g) : s.ab.delete(g); enche(m, e.target); }, true);
  const fi = $('[data-f]', el); fi.onchange = () => { recebe([...fi.files], m, s.i); fi.value = ''; };
  el.onclick = e => { const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if (d.i != null) { s.i = d.i; pinta(); if (b.closest('[data-l]')) scrollTo(0, 0); }
    else if (d.pq) { q.value = s.q = d.pq; s.f = 'imslp'; pinta(); scrollTo(0, 0); }
    else if (d.est) { const on = b.getAttribute('aria-pressed') !== 'true'; E.poeMeu(d.est, {e: on ? 1 : undefined}); b.setAttribute('aria-pressed', on); }
    else if ('junta' in d) fi.click(); else accao(d, m, refaz); };
  ouveLargar(m, () => s.i);
  /* a pasta que ligaste da última vez volta sozinha, se o browser deixar */
  if (!E.pasta() && E.podePasta()) E.retoma(false).then(r => { if (r?.total) { refaz(); if (r.novos.length) M.avisa(`${r.novos.length} ${r.novos.length === 1 ? 'ficheiro novo' : 'ficheiros novos'} na pasta.`); } else if (r === 'pede') oficina(); });
}
/* ---------- partituras livres de cada instrumento: a Mutopia por conjuntos e por compositor, e o IMSLP por compositor ---------- */
const letra = i => Object.keys(LETRA).find(k => LETRA[k] === i), livres = i => M.mutopia ? M.mutopia.pecas.filter(p => p[3].includes(letra(i))) : [];
const opusDe = p => /^\d{4}-\d{4}$/.test(p[2]) ? '' : p[2].replace(/^(Opus|Op\.?|O)\s*(?=\d)/, 'Op. ');
const opus = p => { const o = opusDe(p), n = t => E.sem(t).replace(/opus|op\.?/g, 'op').replace(/[\s,]+/g, ''); return n(p[1]).includes(n(o)) ? '' : o; };
const tipoMu = p => /-tab$/.test(p[0]) ? 'com tablatura' : /[-_/]duo/.test(p[0]) && !/duet|duo/i.test(p[1]) ? 'dueto' : '';
const liMu = (m, p) => (CLAUDE ? SITIO : '') + vai(m, 'mu~' + cod(p[0]));
/* «i» é o instrumento da lista em que a peça aparece: aí não se repete, nem o compositor, que é o título do grupo */
const itemMu = (m, p, i) => item(liMu(m, p), p[1], [i ? '' : muAutor(p), opus(p), tipoMu(p), [...p[3]].filter(k => LETRA[k] !== i).map(k => (i ? 'também ' : '') + (i ? NI[LETRA[k]].toLowerCase() : NI[LETRA[k]])).join(', '), LIC[p[5]]].filter(Boolean).join(' · '), CLAUDE ? 'fora' : 'folha', CLAUDE);
/* por onde começar, do mais fácil para o mais difícil: [pasta na Mutopia, nome, para quê] */
const PARTIDA = {guitarra: [['SorF/O60/', 'Sor, Op. 60', 'lições progressivas, desde o princípio'], ['GiulianiM/O50/', 'Giuliani, Op. 50', 'peças curtas e fáceis'], ['SorF/O35/', 'Sor, Op. 35', 'a seguir: exercícios curtos'], ['CarcassiM/O60/', 'Carcassi, Op. 60', 'intermédio: uma dificuldade por estudo']]};
const IMS = {guitarra: ['Sor', 'Giuliani', 'Carcassi', 'Carulli', 'Aguado', 'Tárrega', 'Coste', 'Mertz', 'Sanz'], piano: ['Bach', 'Mozart', 'Beethoven', 'Schubert', 'Chopin', 'Schumann', 'Burgmüller', 'Satie'], violino: ['Bach', 'Vivaldi', 'Corelli', 'Mozart', 'Kreutzer', 'Wohlfahrt', 'Seitz', 'Rieding'], violoncelo: ['Bach', 'Vivaldi', 'Popper', 'Dotzauer', 'Romberg', 'Saint-Saëns'], flauta: ['Bach', 'Telemann', 'Quantz', 'Mozart', 'Köhler', 'Andersen', 'Fauré'], acordeao: ['Accordion', 'Bayan', 'Concertina']};
/* a lista completa de cada instrumento no IMSLP: na guitarra e no piano as obras a solo, nos outros tudo onde entram */
const LISTA = {guitarra: 'For_guitar', piano: 'For_piano', violino: 'Scores_featuring_the_violin', violoncelo: 'Scores_featuring_the_cello', flauta: 'Scores_featuring_the_flute', acordeao: 'Scores_featuring_the_accordion'};
const nome = i => NI[i].toLowerCase();
const semNada = l => `<section class="cartao e-vz"><ul>${l.map(i => { const n = livres(i).length; return `<li><button data-i="${i}">${M.ins.fig(i)}<span><b>${NI[i]}</b><small>${n > 1 ? `${n} livres na Mutopia, e mais no IMSLP` : M.mutopia ? 'Livres no IMSLP' : 'Livres na Mutopia e no IMSLP'}</small></span>${ic('seta')}</button></li>`; }).join('')}</ul></section>`;
const semTuas = i => `<section class="cartao e-st">${M.ins.fig(i)}<p>Ainda não tens partituras tuas de ${nome(i)}.</p><button class="bt" data-junta>${ic('mais')} Juntar</button></section>`;
const numMu = p => +(p[0].match(/(\d+)(?=\D*$)/) || [])[1] || 0;
/* o que cada grupo mostra quando se abre: «c» é um conjunto de estudos, por números; «a» é um compositor, por título */
const deGrupo = (m, g) => { const [, i, t, k] = g.split('|'), l = livres(i).filter(p => t === 'c' ? p[0].startsWith(k) : p[0].split('/')[0] === k);
  if (t === 'c') { const n = PARTIDA[i].find(x => x[0] === k)[1]; return `<div class="e-ns">${l.sort((a, b) => numMu(a) - numMu(b)).map(p => `<a ${lig(liMu(m, p), CLAUDE)} aria-label="${esc(n)}, n.º ${numMu(p)}">${numMu(p)}</a>`).join('')}</div>`; }
  return `<ul class="e-ls">${l.sort((a, b) => nat(a[1], b[1])).map(p => itemMu(m, p, i)).join('')}</ul>`; };
const enche = (m, d) => { const g = d.dataset.g; if (g?.startsWith('mu|') && d.open && d.children.length < 2) d.insertAdjacentHTML('beforeend', deGrupo(m, g)); };
function livresDe(m, i) {
  const s = est[m], l = livres(i), c = new Map(); for (const p of l) { const k = p[0].split('/')[0]; c.set(k, (c.get(k) || 0) + 1); }
  const det = (id, t, sub, n) => { const g = `mu|${i}|${id}`, ab = s.ab.has(g); return `<details data-g="${esc(g)}" ${ab ? 'open' : ''}><summary><span>${esc(t)} <small>${n}</small>${sub ? `<small class="e-sb">${esc(sub)}</small>` : ''}</span></summary>${ab ? deGrupo(m, g) : ''}</details>`; };
  const conj = (PARTIDA[i] || []).map(([k, t, sub]) => [k, t, sub, l.filter(p => p[0].startsWith(k)).length]).filter(x => x[3]);
  return `<section class="cartao e-g" data-livres><h2 class="e-in">Mutopia <small>${M.mutopia ? `${l.length} ${l.length === 1 ? 'partitura livre' : 'partituras livres'} para ${nome(i)}. ${CLAUDE ? 'Abrem' : 'Abrem aqui'}${CLAUDE ? ' no Mundos do browser' : ''}.` : 'a carregar…'}</small></h2>
    ${conj.length ? `<h3>Por onde começar</h3>${conj.map(([k, t, sub, n]) => det('c|' + k, t, sub, n)).join('')}<h3>Por compositor</h3>` : ''}${[...c].map(([k, n]) => [k, n, nomeMu(k)]).sort((a, b) => b[1] - a[1] || nat(a[2], b[2])).map(([k, n, t]) => det('a|' + k, t, '', n)).join('')}</section>
  <section class="cartao" data-ims><h2 class="e-in">IMSLP <small>${CLAUDE ? 'Abre no Mundos do browser.' : 'Escolhes a obra e a edição aqui.'}</small></h2><p>Escreve uma peça lá em cima, ou começa por ${i === 'acordeao' ? 'aqui' : 'um compositor'}:</p><div class="chips"><a ${lig((CLAUDE ? SITIO : '') + vai(m, 'web~' + cod('https://imslp.org/wiki/Category:' + LISTA[i])), CLAUDE)}><b>Tudo para ${nome(i)}</b></a>${IMS[i].map(n => CLAUDE ? `<a href="${SITIO}${vai(m, `imslp~${cod(n)}~${i}`)}" target="_blank" rel="noopener">${esc(n)}</a>` : `<button data-pq="${esc(n)}">${esc(n)}</button>`).join('')}</div></section>`;
}
const vazio = m => `<section class="cartao cor"><h2>Junta as tuas partituras</h2><p>Aparecem arrumadas por instrumento e abrem dentro do Mundos, com metrónomo e com as gravações que estiverem na mesma pasta.</p><div class="acoes">${E.podePasta() ? '<button class="bt cheio" data-liga>Ligar uma pasta do computador</button>' : ''}<button class="bt" data-junta>Escolher ficheiros</button></div><p style="margin:12px 0 0">Já as tens noutro Mundos? Guarda lá uma cópia, em Definições, e <button class="lig" data-repoe style="color:inherit;min-height:0;padding:4px 0">abre-a aqui</button>. Traz os títulos, os índices e a página onde ficaste.</p></section>
  ${m === 'coro' ? '<section class="cartao"><h2>Ou começa por uma partitura livre</h2><p>Escreve o nome de uma peça lá em cima. A procura vê também a Mutopia, com mais de duas mil partituras que abrem logo, e o IMSLP.</p></section>' : ''}`;

/* onde estão os ficheiros, e o que fazer para os ter noutro aparelho */
function ondeEstao(m) {
  const {l, o, longe, porLevar} = resumo(m); if (!l.length) return ''; const n = l.length, fora = l.filter(x => E.naNuvem(x.id)).length, abertos = n - longe, p = E.pasta();
  const f = [o.pasta && `${o.pasta} na pasta «${p}» deste computador`, fora && `${fora} ${CLAUDE ? 'no teu Mundos do Claude, em qualquer aparelho' : 'nas tuas drives, em qualquer aparelho'}`, o.aparelho && `${o.aparelho} ${o.aparelho === 1 ? 'guardado' : 'guardados'} neste aparelho`].filter(Boolean);
  return `<section class="cartao"><h2>Onde estão os ficheiros</h2><p>${f.length ? f.join('. ') + '.' : 'Nenhum está neste aparelho.'}${longe ? ` ${longe} ${longe === 1 ? 'está' : 'estão'} só na pasta do computador.` : ''}</p>
  <div class="acoes">${E.podePasta() ? `<button class="bt${abertos ? '' : ' cheio'}" data-liga>${ic('pasta')} ${p ? 'Ler a pasta outra vez' : 'Ligar a pasta do computador'}</button>` : longe && !matchMedia('(pointer:coarse)').matches && !p ? `<button class="bt" data-amao>${ic('pasta')} Escolher a pasta</button>` : ''}${porLevar.length ? `<button class="bt" data-leva>${ic('nuvem')} Levar ${porLevar.length === 1 ? 'o que falta' : `os ${porLevar.length} que faltam`} para os outros aparelhos</button>` : ''}${!CLAUDE && !temNuvem && abertos ? `<a class="bt" href="#definicoes-ligacoes">${ic('nuvem')} Escolher onde os guardar para os outros aparelhos</a>` : ''}${abertos ? `<button class="bt" data-aqui>${ic('baixar')} Guardar favoritas para tocar sem rede</button>` : ''}</div>
  <p class="nota" data-pr>${CLAUDE ? 'Ficam guardadas no teu artefacto, que só tu abres. Se um dia o partilhares, as partituras vão com ele.' : 'As partituras são tuas: ficam na pasta, neste aparelho ou na drive que escolheres. Este site não recebe nenhuma.'}</p></section>`;
}
async function accao(d, m, refaz) {
  if ('liga' in d) { try { const r = E.pasta() ? await E.retoma(true) : (await E.pastaGuardada()) ? await E.retoma(true) : await E.ligaPasta(); const z = r?.total != null ? r : await E.ligaPasta(); M.avisa(z.novos.length ? `Pasta lida: ${z.total} ficheiros, ${z.novos.length} novos.` : `Pasta lida: ${z.total} ficheiros.`); refaz(); } catch (e) { if (e?.name !== 'AbortError') M.avisa('Não consegui ler essa pasta.'); } }
  else if ('repoe' in d) M.repoeCopia();
  else if ('amao' in d) escolhePasta().then(r => { if (r) { M.avisa(`Pasta lida: ${r.total} ficheiros.`); refaz(); } });
  else if ('leva' in d) leva(resumo(m).porLevar.map(x => x.id), refaz);
  else if ('aqui' in d) { const f = visiveis(m).filter(x => E.meu(x.id).e); if (!f.length) return M.avisa('Marca primeiro com a estrela as que queres levar.'); let n = 0; for (const x of f) try { await E.guardaAqui(x.id); n++; } catch {} M.avisa(`${n} de ${f.length} ${f.length === 1 ? 'favorita guardada' : 'favoritas guardadas'} neste aparelho.`); refaz(); }
}
/* nos browsers sem ligação a pastas, escolhe-se a pasta à mão */
const escolhePasta = () => new Promise(ok => { const i = document.createElement('input'); i.type = 'file'; i.webkitdirectory = true; i.multiple = true; i.onchange = () => ok(i.files.length ? E.pastaAMao(i.files) : null); i.oncancel = () => ok(null); i.click(); });
async function leva(ids, refaz) {
  let para = false;
  M.folha('Levar para os outros aparelhos', `<p data-t>A começar…</p><div class="barra" style="background:var(--line)"><i style="width:0;background:#1d4fa3"></i></div><p class="nota">Deixa esta janela aberta até acabar.</p><div class="acoes"><button class="bt" data-p>Parar</button></div>`, async (x, fecha) => {
    $('[data-p]', x).onclick = () => { para = true; fecha(); };
    try { const r = await E.leva(ids, (a, n, it) => { if (para) return false; $('[data-t]', x).textContent = it ? `${a + 1} de ${n}: ${it.t}` : 'Feito.'; $('.barra i', x).style.width = a / n * 100 + '%'; }); if (!para) fecha(); M.avisa(r.falhas.length ? `${r.feitos} levados, ${r.falhas.length} ficaram: ${r.falhas[0][1]}.` : `${r.feitos} ${r.feitos === 1 ? 'ficheiro levado' : 'ficheiros levados'}.`); }
    catch (e) { fecha(); M.avisa(e?.pt || 'Não consegui guardar para os outros aparelhos.'); } refaz?.(); });
}

/* largar ficheiros em qualquer ponto da página */
const ouveLargar = (m, i, sugere = () => ({})) => {
  const larga = e => { if (![...(e.dataTransfer?.types || [])].includes('Files')) return; e.preventDefault(); document.body.classList.toggle('larga-aqui', e.type === 'dragover'); if (e.type === 'drop') recebe([...e.dataTransfer.files], m, i(), sugere()); };
  for (const n of ['dragover', 'dragleave', 'drop']) addEventListener(n, larga); M.aoSair(() => { for (const n of ['dragover', 'dragleave', 'drop']) removeEventListener(n, larga); document.body.classList.remove('larga-aqui'); });
};
/* ---------- receber ficheiros: um pede nome, muitos entram todos de uma vez ---------- */
const opcoesI = i => Object.entries(NI).map(([k, n]) => `<option value="${k}" ${k === i ? 'selected' : ''}>${n}</option>`).join('');
async function recebe(ficheiros, m, i, sugere = {}) {
  ficheiros = ficheiros.filter(f => E.tipo(f.name) || /\.zip$/i.test(f.name)); if (!ficheiros.length) return M.avisa('Esses ficheiros não abrem aqui. Aceito PDF, MusicXML, Guitar Pro, imagens, gravações e .zip com partituras.');
  const um = ficheiros.length === 1 && !/\.zip$/i.test(ficheiros[0].name), g = um ? E.limpa(ficheiros[0].name, E.tipo(ficheiros[0].name)) : null, i0 = i || (m === 'coro' ? 'voz' : sugere.i || (g && g.i !== 'geral' ? g.i : M.le('estado/estudio', {})['musica-estudio-v1']?.course) || 'geral');
  M.folha(um ? 'Juntar à estante' : `Juntar ${ficheiros.length} ficheiros`, `<form class="form">${um ? `<label>Título<input name="t" required value="${esc(sugere.t || g.t)}" autofocus></label><label>Autor<input name="a" value="${esc(sugere.a || g.a)}"></label>` : ''}<div class="par"><label>Instrumento<select name="i">${opcoesI(i0)}</select></label><label>Grupo ou grau<input name="g" placeholder="3.º grau" value="${esc(sugere.g || '')}"></label></div><button class="bt cheio">Guardar</button></form>`, (x, fecha) => {
    $('form', x).onsubmit = async ev => { ev.preventDefault(); const f = M.campos(ev.target), bt = $('button', x); bt.disabled = true; bt.textContent = 'A guardar…';
      try { const gr = f.g.trim() || 'Juntas por mim', r = await E.junta(ficheiros); if (!r.novos.length) throw {pt: 'Não encontrei partituras aí dentro.'};
        for (const id of r.novos) { const n = E.item(id); E.renomeia(id, um ? [f.t.trim(), f.a.trim(), f.i, null, gr, sugere.v || null, sugere.cred || null] : [n?.t || null, sugere.a || null, f.i, null, gr]); }
        fecha(); est[m].ab.add(f.i + '|' + gr); M.avisa(um ? 'Está na estante.' : `${r.novos.length} ficheiros na estante.`);
        E.nuvem().then(n => n?.sobe && E.leva(r.novos)).catch(() => {});      /* se houver nuvem, segue já para os outros aparelhos */
        if (um) M.ir(vai(m, r.novos[0])); else M.rota(); }
      catch (e) { bt.disabled = false; bt.textContent = 'Guardar'; M.avisa(e?.pt || 'Não consegui guardar. O aparelho pode estar sem espaço.'); } }; });
}

/* ---------- procurar: escreve-se uma vez, vê-se o que há em cada sítio e escolhe-se onde abrir ---------- */
const FONTE = {tuas: ['Nas tuas', 'abre aqui'], livros: ['Nos teus livros', 'abre aqui, na página da peça'], imslp: ['IMSLP', CLAUDE ? 'abre no Mundos do browser' : 'escolhes a edição aqui, o PDF vem da página deles'], mutopia: ['Mutopia', CLAUDE ? 'abre no Mundos do browser' : 'abre aqui'], fora: ['Outros sites', 'abrem à parte']};
const lig = (h, fora) => fora ? `href="${esc(h)}" target="_blank" rel="noopener"` : `href="${esc(h)}"`;
const item = (h, t, sub, icone, fora) => `<li><a class="e-t" ${lig(h, fora)}><b>${esc(t)}</b>${sub ? `<small>${esc(sub)}</small>` : ''}</a><span class="e-o">${ic(icone)}</span></li>`;
/* o IMSLP pergunta-se à parte, e só quando paras de escrever */
const im = {q: ''};
const noImslp = (q, i, feito) => {
  const ch = q + '|' + i; im.feito = feito; if (im.q === ch && !im.e) return; clearTimeout(im.t); Object.assign(im, {q: ch, r: null, e: null});
  const pede = async () => { let r = null, e = null; try { r = await I.procura(q, i); } catch (x) { console.warn('imslp', x); e = x || {}; } if (im.q === ch) { im.r = r; im.e = e; im.feito(); } };
  if (I.tem(q, i)) pede(); else im.t = setTimeout(pede, 750);
};
function resultados(L, m, q) {
  const s = est[m], CABE = innerWidth < 700 ? 4 : 6, coro = m === 'coro', enc = encodeURIComponent, l = E.procura(q, visiveis(m)), curto = q.replace(/\s/g, '').length < 3, i = coro ? '' : s.i, prim = (l, f) => i ? [...l.filter(x => f(x) === i), ...l.filter(x => f(x) !== i)] : l, chIm = q + '|' + i;
  const li = {
    tuas: [...prim(ordena(junta(l.filter(x => x.k !== 'som'))), p => p[0].i).map(p => linha(m, p, i && p[0].i !== i)), ...prim(l.filter(x => x.k === 'som'), x => x.i).map(x => item(vai(m, x.id), x.t, [x.a, x.n].filter(Boolean).join(' · '), 'som'))],
    livros: prim(E.dentro(q).filter(x => !E.meu(x.it.id).x && (!coro || x.it.i === 'voz')), x => x.it.i).map(x => item(vai(m, x.it.id + '~p' + x.p), x.t, `${x.it.t}${x.it.v ? ', ' + x.it.v.toLowerCase() : ''} · ${NI[x.it.i]} · p. ${x.p}`, 'indice')),
    mutopia: M.mutopia ? procuraMu(q, i || (coro ? 'voz' : '')).map(p => itemMu(m, p)) : null
  };
  const fora = [!coro && ['FluteTunes', 'https://www.google.com/search?q=' + enc('site:flutetunes.com ' + q)], coro && ['CPDL, música coral', 'https://www.cpdl.org/wiki/index.php?search=' + enc(q)], ['MuseScore', 'https://musescore.com/sheetmusic?text=' + enc(q)], ['Google, partituras em PDF', 'https://www.google.com/search?q=' + enc(`${q} partitura pdf grátis`)]].filter(Boolean);
  const imslp = () => {
    if (CLAUDE) return [`<p>As obras e as edições do IMSLP vêem-se no Mundos do browser, com este mesmo cabeçalho. O Claude não deixa mostrar outros sites aqui.</p><div class="acoes"><a class="bt cheio" ${lig(SITIO + vai(m, 'imslp~' + cod(q) + (i ? '~' + i : '')), 1)}>Procurar «${esc(q)}» no IMSLP ${ic('fora')}</a></div>`, ic('fora')];
    const aparte = `<a class="bt" ${lig(I.fora(q), 1)}>Abrir o IMSLP à parte ${ic('fora')}</a>`;
    if (curto) return ['<p>Escreve pelo menos três letras.</p>', ''];
    if (im.q !== chIm || !im.r && !im.e) return ['<p class="pensa">A procurar…</p>', '…'];
    if (im.e) return [`<p>${esc(im.e.pt || 'O IMSLP não respondeu.')}</p><div class="acoes"><button class="bt" data-outra>Tentar outra vez</button>${aparte}</div>`, ''];
    const t = [...im.r.autores.map(a => item(vai(m, 'web~' + cod(I.pagina(a.nome))), a.t, 'todas as obras, na página do IMSLP', 'seta')), ...im.r.obras.map(o => item(vai(m, 'io~' + cod(o.nome)), o.t, o.a, 'folha'))];
    return [t.length ? lista('imslp', t) : `<p>Nada com essas palavras. O catálogo do IMSLP está em inglês ou na língua original.</p><div class="acoes">${aparte}</div>`, t.length];
  };
  const lista = (k, t) => { const v = t.slice(0, s.f === k ? 300 : CABE); return `<ul class="e-ls">${v.join('')}</ul>${t.length > v.length ? `<div class="acoes"><button class="bt" data-fo="${k}">Ver ${t.length > 300 && s.f === k ? 'só as primeiras' : 'todas, são ' + t.length}</button></div>` : ''}`; };
  const partes = () => ({
    tuas: [li.tuas.length ? lista('tuas', li.tuas) : '<p>Não tens nenhuma com essas palavras.</p>', li.tuas.length],
    livros: li.livros.length ? [lista('livros', li.livros), li.livros.length] : null,
    imslp: imslp(),
    mutopia: li.mutopia ? [li.mutopia.length ? lista('mutopia', li.mutopia) : '<p>Nada na Mutopia com essas palavras.</p>', li.mutopia.length] : [L.dataset.falta ? '<p>Não consegui carregar o índice.</p>' : '<p class="pensa">A procurar…</p>', L.dataset.falta ? '' : '…'],
    fora: [`<div class="acoes">${fora.map(([n, h]) => `<a class="bt" ${lig(h, 1)}>${n} ${ic('fora')}</a>`).join('')}</div><p class="nota">${coro ? '' : 'A FluteTunes não deixa mostrar as páginas dela dentro de outra: o botão mostra no Google só o que ela tem. '}Depois de descarregares o PDF, traz-o com «Juntar ficheiros» e passa a abrir aqui.</p>`, ic('fora')]});
  const pinta = () => {
    if (!L.isConnected || L.dataset.q !== q) return; const p = partes(), ks = Object.keys(FONTE).filter(k => p[k]); if (!ks.includes(s.f)) s.f = '';
    L.innerHTML = `<div class="chips e-fo" role="group" aria-label="Onde procurar"><button data-fo="" aria-pressed="${!s.f}">Tudo</button>${ks.map(k => `<button data-fo="${k}" aria-pressed="${s.f === k}">${FONTE[k][0]} ${p[k][1] === '' ? '' : `<small>${p[k][1]}</small>`}</button>`).join('')}</div>
      ${M.ins.ordem.includes(i) ? `<p class="nota e-pr">Primeiro o que há para ${nome(i)}, depois o resto.</p>` : ''}${ks.filter(k => !s.f || s.f === k).map(k => `<section class="cartao" data-s="${k}"><h2>${FONTE[k][0]} <small>${FONTE[k][1]}</small></h2>${p[k][0]}</section>`).join('')}`;
    const o = $('[data-outra]', L); if (o) o.onclick = () => { im.q = ''; noImslp(q, i, pinta); pinta(); };
  };
  L.dataset.q = q; delete L.dataset.falta; pinta(); L.onclick = e => { const b = e.target.closest('[data-fo]'); if (!b) return; e.stopPropagation(); s.f = b.dataset.fo; pinta(); const t = L.getBoundingClientRect().top; if (t < 0) scrollBy(0, t - 130); };
  if (!CLAUDE && !curto) noImslp(q, i, pinta);
  if (!M.mutopia) mutopia().then(x => { if (L.dataset.q !== q) return; if (x) resultados(L, m, q); else { L.dataset.falta = 1; pinta(); } });
}
/* de qualquer ponto do Mundos se chega aqui com as palavras já escritas */
M.procuraPartituras = (q, i = '', m = 'instrumentos') => M.ir(vai(m, 'q~' + cod(q) + (i ? '~' + i : '')));
M.procuras.push(q => ({t: `Procurar «${q}» nas partituras`, s: 'As tuas, IMSLP, Mutopia e outros sites', h: vai('instrumentos', 'q~' + cod(q)), m: 'instrumentos'}));

/* ---------- abrir uma partitura da estante ---------- */
function ler(el, m, it, pag) {
  const meu = E.meu(it.id), fam = it.k === 'som' ? [] : (junta(E.lista().filter(x => x.i === it.i && x.g === it.g && x.a === it.a && x.t === it.t && x.k === it.k && (x.id === it.id || !E.meu(x.id).x)))[0] || []), sons = it.k === 'som' ? E.irmaosSom(it) : sonsDe([it, ...fam]), h = vai(m, it.id);
  const ix = E.indice(it.id), varios = new Set(sons.map(x => x.a)).size > 1, chave = t => E.sem(t).replace(/^\d+\.\s*/, '').replace(/, so orquestra/, ''), pagDe = x => { const c = [chave(x.t), chave(`${x.t} · ${x.a}`)]; return ix.find(y => c.includes(chave(y[0])))?.[1]; };   /* a página de cada gravação */
  const nome = it.k === 'som' ? it.n ? `${it.a || it.g}, ${it.n.toLowerCase()}` : it.t : it.t;
  M.marca(m, it.t, h);
  if (it.k === 'outro') return outro(el, m, it);
  const L = M.leitor(el, {id: it.id, riscos: it.id, tipo: it.k, titulo: nome, sub: [it.a, it.v, it.n].filter(Boolean).join(' · ') || NI[it.i], volta: vai(m), pagina: pag || meu.p, bpm: meu.b, cred: it.cred,
    sons: sons.map(x => ({id: x.id, t: varios && x.a ? `${x.t} · ${x.a}` : x.t, p: pagDe(x), abre: () => E.abre(x.id)})), indice: ix, outras: fam.length > 1 ? fam.map((x, i) => ({t: x.v || `Edição ${i + 1}`, h: vai(m, x.id), a: x.id === it.id})) : null,
    abre: f => E.abre(it.id, f), aoMudar: (p, n) => { E.poeMeu(it.id, {p, n, q: Date.now()}); M.marca(m, n > 1 && p > 1 ? `${it.t}, p. ${p}` : it.t, h); }, aoBpm: b => E.poeMeu(it.id, {b}),
    longe: `«${it.t}» está na pasta do teu computador e ainda não foi levada para os outros aparelhos.`,
    aoFalhar: (x, e) => { const toque = matchMedia('(pointer:coarse)').matches; x.innerHTML = e?.code === 'longe' ? (toque ? `<button class="bt cheio" data-pede>Pedir ao computador</button>` : `<button class="bt cheio" data-pasta>${ic('pasta')} Escolher a pasta</button>`) + `<a class="bt" href="${vai(m)}">Voltar às partituras</a>` : `<button class="bt" data-de>Tentar outra vez</button>`;
      x.onclick = async ev => { const d = ev.target.closest('button')?.dataset; if (!d) return; if ('pede' in d) { E.pede(it.id); M.avisa('Pedida. Segue para aqui quando abrires as Partituras no computador.'); } else if ('de' in d) M.rota(); else { try { const r = E.podePasta() ? await E.retoma(true) : null; if (!r?.total) await (E.podePasta() ? E.ligaPasta() : escolhePasta()); } catch {} M.rota(); } }; },
    menu: () => menuDe(m, it, L)});
}
/* quem tem um livro sem índice faz o seu, página a página */
const juntaIndice = (it, L) => { const p = L.pagina(); M.folha('Juntar ao índice', `<form class="form"><label>O que começa na página ${p}<input name="t" required maxlength="120" autofocus></label><button class="bt cheio">Guardar</button></form><p class="nota">Aparece no botão Índice, e a pesquisa também o encontra.</p>`, (x, fecha) => { $('form', x).onsubmit = async e => { e.preventDefault(); const t = M.campos(e.target).t.trim(), l = [...(await L.indice()).filter(y => !(y[1] === p && y[0] === t)), [t, p]].sort((a, b) => a[1] - b[1]); E.poeIndice(it.id, l); L.poeIndice(l); fecha(); M.avisa('Está no índice.'); }; }); };
const menuDe = (m, it, L) => { const fav = E.meu(it.id).e, onde = E.onde(it.id), nv = E.naNuvem(it.id); return [
  [fav ? 'Tirar das favoritas' : 'Marcar como favorita', () => { E.poeMeu(it.id, {e: fav ? undefined : 1}); M.avisa(fav ? 'Tirada das favoritas.' : 'Nas favoritas.'); }],
  onde === 'aparelho' ? ['Tirar a cópia deste aparelho', () => E.largaAqui(it.id).then(() => M.avisa('Cópia tirada deste aparelho.'))] : ['Guardar neste aparelho, para tocar sem rede', () => E.guardaAqui(it.id).then(() => M.avisa('Guardada neste aparelho.'), () => M.avisa('Não consegui guardar aqui.'))],
  ...(['pdf', 'imagem', 'som', 'notas'].includes(it.k) ? [['Juntar a um espectáculo', () => M.dossiers.juntaDe(m, it, L)]] : []),
  ...(nv || !temNuvem ? [] : [['Levar para os outros aparelhos', () => leva([it.id])]]),
  ...(it.k === 'pdf' && L ? [['Juntar esta página ao índice', () => juntaIndice(it, L)]] : []),
  ['Mudar título, autor ou instrumento', () => muda(m, it)],
  ['Descarregar ou abrir noutra aplicação', () => tiraCa(it)],
  it.o === 'j' ? ['Apagar da estante', () => M.avisa(`Apagar «${it.t}»?`, 'Apagar', () => E.tira(it.id).then(() => M.ir(vai(m))))] : ['Esconder da lista', () => { E.poeMeu(it.id, {x: 1}); M.ir(vai(m)); M.avisa('Escondida.', 'Desfazer', () => { E.poeMeu(it.id, {x: undefined}); M.rota(); }); }]
]; };
function muda(m, it) {
  M.folha('Mudar esta partitura', `<form class="form"><label>Título<input name="t" required value="${esc(it.t)}" autofocus></label><label>Autor<input name="a" value="${esc(it.a)}"></label><div class="par"><label>Instrumento<select name="i">${opcoesI(it.i)}</select></label><label>Grupo ou grau<input name="g" value="${esc(it.g)}"></label></div><button class="bt cheio">Guardar</button></form>`, (x, fecha) => { $('form', x).onsubmit = e => { e.preventDefault(); const f = M.campos(e.target), a = (M.le('estado/estante-nomes', {})[it.id] || []).slice(); while (a.length < 5) a.push(null); a[0] = f.t.trim(); a[1] = f.a.trim(); a[2] = f.i; a[4] = f.g.trim() || 'Outras'; E.renomeia(it.id, a); fecha(); M.rota(); }; });
}
async function tiraCa(it) {
  try { const b = await E.abre(it.id), d = await M.usa('downloads'); if (d?.save) { await d.save({filename: it.nome, data: b}); return; }
    const f = new File([b], it.nome, {type: b.type}); if (matchMedia('(pointer:coarse)').matches && navigator.canShare?.({files: [f]})) return void await navigator.share({files: [f], title: it.t});
    const u = URL.createObjectURL(b), a = document.createElement('a'); a.href = u; a.download = it.nome; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 6e4); }
  catch (e) { if (e?.name !== 'AbortError' && e?.code !== 'declined') M.avisa(e?.pt || 'Não consegui tirar o ficheiro daqui.'); }
}
function outro(el, m, it) {
  const r = M.ecraCheio(el, barra(m, it.t, it.a || NI[it.i], '') + `<div class="l-c"><div class="l-n"><h2>${esc(it.t)}</h2><p>Este ficheiro (${esc(it.nome.split('.').pop().toUpperCase())}) abre noutra aplicação.${/\.mscz$/i.test(it.nome) ? ' É do MuseScore: exporta-o de lá em MusicXML e já abre aqui, com som.' : ''}</p><div class="acoes"><button class="bt cheio" data-d>Descarregar</button></div></div></div></section>`); $('[data-d]', r).onclick = () => tiraCa(it);
}

/* ---------- partituras da Mutopia, dentro do leitor ---------- */
async function mutopiaPeca(el, m, cam) {
  el.innerHTML = '<p class="nota">A abrir…</p>'; const x = await mutopia(); if (!el.isConnected) return; const p = x?.pecas.find(k => k[0] === cam);
  if (!p) { el.innerHTML = `<div class="cartao"><h2>Não encontrei essa partitura</h2><a class="lig" href="${vai(m)}">Voltar às partituras ${ic('seta')}</a></div>`; return; }
  const u = muUrl(p), h = vai(m, 'mu~' + cod(cam)), a = muAutor(p), i = LETRA[p[3][0]] || 'geral', cred = `Mutopia Project · edição de ${p[7] || 'voluntários'} · ${LIC[p[5]]}`; let partes = null; const n = est.parte?.c === cam ? est.parte.n : 0;
  const traz = async () => { const r = await fetch(u); if (!r.ok) throw {code: 'http', http: r.status, pt: r.status === 404 ? 'A Mutopia já não tem este ficheiro.' : 'A Mutopia não respondeu.'}; return r.blob(); };
  if (p[6]) { try { partes = (await E.abreZip(await traz())).filter(z => /\.pdf$/i.test(z.nome)); } catch (e) { partes = null; console.warn('mutopia', e); } if (!el.isConnected) return; }
  const so = z => z.nome.split('/').pop().replace(/-?a4\.pdf$/i, '').replace(/[-_]+/g, ' ').trim() || 'Partitura', actual = partes?.[Math.min(n, partes.length - 1)];
  M.marca(m, p[1], h);
  M.leitor(el, {id: 'mu', riscos: 'mu-' + cam.replace(/\W+/g, '_') + (n ? '-' + n : ''), tipo: 'pdf', titulo: p[1], sub: [a, opusDe(p), tipoMu(p)].filter(Boolean).join(' · '), volta: vai(m), cred, sons: [], abre: () => actual ? actual.abre() : traz(),
    outras: partes?.length > 1 ? partes.map((z, k) => ({t: so(z), h: '#', a: z === actual, n: k})) : null,
    aoFalhar: x => { x.innerHTML = `<a class="bt cheio" href="${esc(u)}" target="_blank" rel="noopener">Abrir na Mutopia ${ic('fora')}</a><a class="bt" href="${vai(m)}">Voltar</a>`; },
    menu: () => [['Guardar na minha estante', async () => { try { const b = actual ? await actual.abre() : await traz(), nome = (actual ? actual.nome : u).split('/').pop(), r = await E.junta([new File([b], nome, {type: 'application/pdf'})], {pasta: 'Mutopia'}); E.renomeia(r.novos[0], [p[1], a, i, null, 'Mutopia', actual && partes.length > 1 ? so(actual) : null, cred]); M.avisa('Está na estante.'); E.nuvem().then(k => k?.sobe && E.leva(r.novos)).catch(() => {}); M.ir(vai(m, r.novos[0])); } catch (e) { M.avisa(e?.pt || 'Não consegui guardar.'); } }],
      ['Abrir na Mutopia', () => open(u, '_blank', 'noopener')]]});
  const o = $('.l-o', el); if (o) o.onclick = e => { const b = e.target.closest('a'); if (!b) return; e.preventDefault(); est.parte = {c: cam, n: $$('a', o).indexOf(b)}; M.rota(); };
}

/* ---------- outros sites, dentro de uma moldura com o cabeçalho do Mundos ---------- */
/* só estes endereços: a página nunca mostra dentro dela um sítio qualquer */
const TRAZ = matchMedia('(pointer:coarse)').matches ? 'Descarrega o PDF e traz-o para a estante no botão «PDF».' : 'Descarrega o PDF e larga-o em cima do cabeçalho, ou usa «Juntar o PDF».';
const DEIXA = ['imslp.org', 'www.cpdl.org', 'conservatorio-viseu.org', 'www.emcn.edu.pt', 'conservatoriodebraga.pt', 'www.conservatorioescoladasartes.com'];
const deixa = u => { try { const x = new URL(u); return x.protocol === 'https:' && DEIXA.includes(x.hostname) ? x.href : ''; } catch { return ''; } };
const barra = (m, t, s, fim) => `<section class="quadro" aria-label="${esc(t)}"><header class="l-b"><a class="ic" data-volta href="${vai(m)}" aria-label="Voltar" title="Voltar">${ic('esq')}</a><div class="l-t"><b>${esc(t)}</b><small>${esc(s)}</small></div><div class="l-f">${fim}</div></header>`;
function quadro(el, m, u, t, nota) {
  const ok = deixa(u); if (!ok) { el.innerHTML = `<div class="cartao"><h2>Esse endereço não abre aqui dentro</h2><a class="lig" href="${vai(m)}">Voltar às partituras ${ic('seta')}</a></div>`; return; }
  const r = M.ecraCheio(el, barra(m, t, new URL(ok).hostname, `<button class="bt" data-j aria-label="Juntar o PDF">${ic('mais')} <span>Juntar o</span> PDF</button><a class="bt" href="${esc(ok)}" target="_blank" rel="noopener" aria-label="Abrir à parte"><span>Abrir à parte</span> ${ic('fora')}</a>`) + `${nota ? `<p class="q-n"><span>${nota}</span><button data-x aria-label="Fechar aviso">${ic('x')}</button></p>` : ''}<iframe src="${esc(ok)}" title="${esc(t)}" referrerpolicy="no-referrer-when-downgrade" allow="fullscreen"></iframe><input type="file" hidden multiple accept=".pdf,.zip"></section>`);
  ouveLargar(m, () => est[m].i);
  const f = $('input', r); $('[data-j]', r).onclick = () => f.click(); f.onchange = () => { recebe([...f.files], m, est[m].i); f.value = ''; }; const x = $('[data-x]', r); if (x) x.onclick = () => x.parentElement.remove();
  /* há páginas que, dentro de outra, se recarregam sem parar: mais vale dizê-lo do que deixar a olhar para um ecrã branco */
  let n = 0, t0 = 0; const fr = $('iframe', r); fr.addEventListener('load', () => { const t = performance.now(); n = t - t0 < 5000 ? n + 1 : 0; t0 = t; if (n < 4) return; fr.outerHTML = `<div class="l-c"><div class="l-n"><h2>Esta página não se deixa mostrar aqui dentro</h2><p>Fica a recarregar sem parar. Abre-a à parte e traz depois o PDF para aqui.</p><div class="acoes"><a class="bt cheio" href="${esc(ok)}" target="_blank" rel="noopener">Abrir à parte ${ic('fora')}</a><a class="bt" href="${vai(m)}">Voltar</a></div></div></div>`; });
}

/* ---------- uma obra do IMSLP: escolhe-se a edição aqui, a folha abre lá, e o PDF volta para a estante ---------- */
async function obraImslp(el, m, nome) {
  const p = I.parte(nome) || {t: nome, a: ''}, s = est[m]; let abri = null;
  M.marca(m, p.t, vai(m, 'io~' + cod(nome)));
  el.innerHTML = `<div class="pilha"><section class="cartao cor"><a class="lig im-v" href="${vai(m)}">${ic('esq')} Partituras</a><h2>${esc(p.t)}</h2><p>${esc([p.a, 'IMSLP'].filter(Boolean).join(' · '))}</p><div class="acoes"><button class="bt cheio" data-j>${ic('mais')} Juntar o PDF</button><a class="bt" href="${vai(m, 'web~' + cod(I.pagina(nome)))}">Ver a página do IMSLP</a></div></section>
  <p class="nota">Escolhe a edição. O IMSLP só entrega a folha na página dele, por isso ela abre noutro separador: descarrega o PDF e larga-o aqui, ou carrega em «Juntar o PDF». Fica na estante já com este nome.</p>
  <div class="pilha" data-l><section class="cartao"><p class="pensa">A ver que edições há…</p></section></div><input type="file" hidden multiple accept=".pdf,.zip"></div>`;
  const L = $('[data-l]', el), f = $('input[type=file]', el), sugere = () => ({t: p.t, a: p.a, g: 'IMSLP', ...(abri || {})}), guarda = l => l.length && recebe(l, m, sugere().i || s.i, sugere());
  f.onchange = () => { guarda([...f.files]); f.value = ''; };
  const escolhe = async () => { if (!window.showOpenFilePicker) return f.click(); try { guarda(await Promise.all((await window.showOpenFilePicker({startIn: 'downloads', multiple: true, types: [{description: 'Partituras', accept: {'application/pdf': ['.pdf'], 'application/zip': ['.zip']}}]})).map(h => h.getFile()))); } catch (e) { if (e?.name !== 'AbortError') f.click(); } };
  $('[data-j]', el).onclick = escolhe; ouveLargar(m, () => sugere().i || s.i, sugere);
  /* quando voltas do separador do IMSLP, a página pergunta pelo PDF */
  let q0 = 0; const volta = () => { if (document.hidden || !abri || Date.now() - q0 < 4000) return; q0 = Infinity; M.avisa('Já descarregaste a folha? Larga-a aqui ou escolhe-a.', 'Escolher', escolhe); };
  document.addEventListener('visibilitychange', volta); M.aoSair(() => document.removeEventListener('visibilitychange', volta));
  let o; const carrega = async () => {
    try { o = await I.obra(nome); } catch (e) { if (!el.isConnected) return; console.warn('imslp', e); L.innerHTML = `<section class="cartao"><p>${esc(e?.pt || 'O IMSLP não respondeu.')}</p><div class="acoes"><button class="bt" data-outra>Tentar outra vez</button><a class="bt" href="${esc(I.pagina(nome))}" target="_blank" rel="noopener">Abrir à parte ${ic('fora')}</a></div></section>`; $('[data-outra]', L).onclick = () => { L.innerHTML = '<section class="cartao"><p class="pensa">A ver que edições há…</p></section>'; carrega(); }; return; }
    if (!el.isConnected) return; const tot = o.g.reduce((n, g) => n + g.fs.length, 0), secs = [...new Set(o.g.map(g => g.sec))];
    if (!tot) { L.innerHTML = `<section class="cartao"><p>Esta página do IMSLP não tem partituras para descarregar.</p><div class="acoes"><a class="bt" href="${vai(m, 'web~' + cod(I.pagina(nome)))}">Ver a página do IMSLP</a></div></section>`; return; }
    const pal = x => E.sem(x), folha = (g, x) => `<li data-p="${esc(pal([g.sec, ...g.sub, x.t, I.pt(g.sec), ...g.sub.map(I.pt), I.pt(x.t), I.edicao(g)].join(' ')))}"><a class="e-t" href="${I.folha(x.n)}" target="_blank" rel="noopener" data-n="${x.n}"><b>${esc(I.pt(x.t))}</b><small>${esc([x.tipo === 'PDF' ? '' : x.tipo, x.pp ? x.pp + (x.pp === 1 ? ' página' : ' páginas') : '', x.mb ? (x.mb < .1 ? 'menos de 0,1' : x.mb.toFixed(1).replace('.', ',')) + ' MB' : '', x.ue ? '' : 'ainda protegida na União Europeia'].filter(Boolean).join(' · '))}</small></a><span class="e-o">${ic('fora')}</span></li>`;
    L.innerHTML = `${tot > 10 ? `<label class="e-q">${ic('lupa')}<input type="search" data-fl placeholder="Filtrar: flauta, piano, parte…" aria-label="Filtrar as edições" autocomplete="off"></label>` : ''}${secs.map((c, i) => { const gs = o.g.filter(g => g.sec === c); return `<section class="cartao e-g im-s"><details ${i === 0 || tot <= 14 ? 'open' : ''}><summary>${esc(I.pt(c))} <small>${gs.reduce((n, g) => n + g.fs.length, 0)}</small></summary>${gs.map((g, j) => { const t = g.sub.map(I.pt).join(' · '), ant = j ? gs[j - 1].sub.map(I.pt).join(' · ') : ''; return `<div class="im-g">${t && t !== ant ? `<h3>${esc(t)}</h3>` : ''}<p>${esc(I.edicao(g))}</p><ul class="e-ls">${g.fs.map(x => folha(g, x)).join('')}</ul></div>`; }).join('')}</details></section>`; }).join('')}<p class="nota" data-nada hidden>Nenhuma edição com essas palavras.</p><p class="nota">Lista do IMSLP, Petrucci Music Library, CC BY-SA 4.0.</p>`;
    const abertos = $$('details', L).map(d => d.open), fl = $('[data-fl]', L); if (fl) fl.oninput = () => { const w = pal(fl.value).split(/\s+/).filter(Boolean); let n = 0;
      $$('li[data-p]', L).forEach(x => { x.hidden = !w.every(y => x.dataset.p.includes(y)); n += !x.hidden; }); $$('.im-g', L).forEach(x => { x.hidden = !$('li:not([hidden])', x); }); $$('.im-s', L).forEach((x, i) => { const v = $$('li:not([hidden])', x).length; x.hidden = !v; $('summary small', x).textContent = v; $('details', x).open = w.length ? true : abertos[i]; }); $('[data-nada]', L).hidden = !!n; };
    L.onclick = e => { const a = e.target.closest('a[data-n]'); if (!a) return; const g = o.g.find(x => x.fs.some(y => y.n === a.dataset.n)), x = g.fs.find(y => y.n === a.dataset.n), so = secs.length < 2 && o.g.length < 2 && g.fs.length < 2; q0 = Date.now();
      abri = {t: p.t, a: p.a, i: I.instrumento(x.t, ...g.sub.slice().reverse(), nome) || s.i, v: so ? null : [I.pt(x.t), ...g.sub.map(I.pt)].filter(y => !/^(Completas|Excertos)$/.test(y)).slice(0, 2).join(', ') || null, cred: `IMSLP n.º ${x.n}${I.edicao(g) ? ' · ' + I.edicao(g) : ''}`}; };
  };
  carrega();
}
/* ligações do estúdio e dos outros separadores que podem ficar cá dentro; devolve a rota, ou '' */
M.porDentro = (u, m = 'instrumentos') => {
  if (CLAUDE || M.podeQuadro === false) return ''; let x; try { x = new URL(u); } catch { return ''; }
  if (x.hostname === 'www.mutopiaproject.org') { const p = x.pathname.match(/^\/ftp\/(.+)\/[^/]+-a4\.pdf$/), q = x.searchParams.get('searchingfor'); return p ? vai(m, 'mu~' + cod(decodeURIComponent(p[1]))) : q ? vai(m, 'q~' + cod(q)) : ''; }
  if (/(^|\.)imslp\.org$/.test(x.hostname)) { const q = x.searchParams.get('search') || x.searchParams.get('q'); if (q) return vai(m, 'imslp~' + cod(q)); let n = ''; try { n = decodeURIComponent(x.pathname.replace(/^\/wiki\//, '')).replace(/_/g, ' '); } catch { /* endereço estranho: segue para a moldura */ } if (x.pathname.startsWith('/wiki/') && I.parte(n) && !/^[A-Z]\w+:/.test(n)) return vai(m, 'io~' + cod(n)); if (/^Special:/.test(n)) return ''; }
  if (!deixa(u)) return ''; if (/\.pdf($|[?#])/i.test(u) && navigator.pdfViewerEnabled === false) return ''; return vai(m, 'web~' + cod(u));
};

/* ---------- a porta de entrada ---------- */
M.vistaEstante = (el, m, id) => {
  const [k, ...r] = (id || '').split('~'), dec = t => { try { return decodeURIComponent(t || ''); } catch { return ''; } }, arg = dec(r.join('~'));
  if (k === 'chegou') { const estante = () => { el.innerHTML = '<p class="nota">A guardar…</p>'; E.chegados().then(n => { if (n.length) M.avisa(n.length === 1 ? 'Está na estante.' : `${n.length} ficheiros na estante.`); M.ir(vai(m, n.length === 1 ? n[0] : '')); if (n.length) E.nuvem().then(x => x?.sobe && E.leva(n)).catch(() => {}); }); }; M.fotosRoupa ? M.fotosRoupa.chegou(el, E, estante).then(t => t || estante()) : estante(); return; }
  if (k === 'de') { if (m !== 'coro') est[m].i = NI[arg] ? arg : ''; est[m].q = ''; est[m].y = 0; history.replaceState(null, '', vai(m)); return estante(el, m); }
  if (k === 'q' || k === 'imslp' && arg && !CLAUDE) { if (m !== 'coro' && NI[r[1]]) est[m].i = r[1]; est[m].q = dec(r[0]); est[m].y = 0; est[m].f = k === 'q' ? '' : k; history.replaceState(null, '', vai(m)); return estante(el, m); }
  if (k === 'io' && !CLAUDE) return obraImslp(el, m, arg);
  if (k === 'mu') return mutopiaPeca(el, m, arg);
  if (k === 'imslp') return quadro(el, m, I.pagina('Main Page'), 'IMSLP', '');
  if (k === 'web') return quadro(el, m, arg, /imslp/.test(arg) ? 'IMSLP' : /\.pdf/i.test(arg) ? 'Documento' : 'Página', /imslp/.test(arg) ? (/Category:/.test(arg) ? 'Escolhe aqui a obra. ' : 'Aqui vês a página da obra. ') + 'As folhas só abrem no IMSLP à parte. ' + TRAZ : '');
  if (!id) return estante(el, m);
  const it = E.item(k), pag = +(arg.match(/^p(\d+)$/) || [])[1] || 0; if (it) { if (pag) history.replaceState(null, '', vai(m, k)); return ler(el, m, it, pag); }
  /* a lista ainda pode estar a chegar */
  el.innerHTML = '<p class="nota">A procurar essa partitura…</p>'; let feito = false; const tenta = fim => { if (feito || !el.isConnected) return; if (E.item(k)) { feito = true; M.rota(); } else if (fim) { feito = true; el.innerHTML = `<div class="cartao"><h2>Essa partitura não está na estante</h2><p>Pode ter sido apagada, ou ainda não chegou a este aparelho.</p><a class="lig" href="${vai(m)}">Ver todas ${ic('seta')}</a></div>`; } };
  M.quando('estado/estante', () => tenta(false)); M.quando('~sinc', () => tenta(M.sinc === 'sim')); if (M.sinc === 'sim' || M.sinc === 'local') tenta(true); else setTimeout(() => tenta(true), 9000);
};
/* as tuas, para mostrar noutros separadores: por instrumento e, se quiseres, por grau */
M.estanteDe = (m, i, n, max = 8) => { const l = junta(visiveis(m).filter(x => x.k === 'pdf' && x.i === i && (!n || x.n === n))); return {total: l.length, html: ordena(l).slice(0, max).map(p => linha(m, p)).join('')}; };
M.ultimasDe = (m, i, max = 3) => visiveis(m).filter(x => x.i === i && E.meu(x.id).q && x.k === 'pdf').sort((a, b) => E.meu(b.id).q - E.meu(a.id).q).slice(0, max).map(x => ({t: x.t, a: x.a, p: E.meu(x.id).p, n: E.meu(x.id).n, h: vai(m, x.id)}));
M.indice.push({t: 'Partituras', s: 'Os teus materiais, Mutopia, IMSLP', h: '#instrumentos-estante', m: 'instrumentos'});
})();
