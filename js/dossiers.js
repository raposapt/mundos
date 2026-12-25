/* dossiers.js — um só mecanismo para todos os mundos: cada coisa existe uma vez na biblioteca, e um dossier é uma
   lista ordenada que aponta para coisas. Na música chama-se «espectáculo»; nos livros, filmes e música para ouvir, «lista».
   Guarda-se em itens/dossier-…: {tipo, m: mundo, nome, data, local, nota, arq, l: [entradas]}.
   Uma entrada: {k: chave só dela, de: tipo de coisa, id, n: nome à data, t: título só aqui, f: partitura ligada, p: [de, até], tom, nota}.
   Uma entrada solta (so: 1) vive na própria lista, sem precisar da biblioteca: traz n: nome, s: autor ou nota, u, capa, serie, ok. São assim
   as das listas livres («coisa») e as das listas com ficheiro próprio (partilha.js), para quem as recebe não ficar com a biblioteca dos outros. */
(() => {
const M = window.M, {$, $$, esc, ic} = M, E = M.estante, A = M.agenda, CLAUDE = !!window.claude?.use;
const D = M.dossiers = {};
/* para outro mundo ter dossiers basta uma linha aqui, um separador em mundos.js e, se a coisa for nova, uma linha em COISA */
const palco = {sep: 'espectaculos', um: 'espectáculo', novo: 'Novo espectáculo', deste: 'deste espectáculo', no: 'no espectáculo', palco: 1};
const lista = (tipo, ex) => ({sep: 'listas', um: 'lista', novo: 'Nova lista', deste: 'desta lista', no: 'na lista', tipo, ex});
const MUNDO = D.mundos = {instrumentos: palco, coro: palco, cinema: lista('filme', 'Filmes para o Inverno'), leitura: lista('livro', 'Para as férias'), viagem: lista('musica', 'Para o caminho'), listas: {...lista('coisa', 'Presentes de Natal'), sep: 'geral'}};
D.vai = (...x) => vai(...x);
const item = (tipo, f) => id => { const x = M.le('itens/' + id); return x && x.tipo === tipo ? f(x) : null; };
const COISA = {
  partitura: id => { const x = E.item(id); return x && {t: x.t, s: [x.a, x.v].filter(Boolean).join(' · '), k: x.k}; },
  andamento: id => { const x = M.requiem.find(y => y.id === id); return x && {t: x.nome, s: 'Mozart, Requiem', tom: (x.and.match(/(dó|ré|mi|fá|sol|lá|si)( bemol| sustenido)? (maior|menor)/) || [''])[0], r: x}; },
  peca: item('peca', x => ({t: x.nome, s: x.autor})), livro: item('livro', x => ({t: x.nome, s: [x.autor, x.fim ? 'lido' : x.lendo ? 'a ler' : ''].filter(Boolean).join(' · '), ok: !!x.fim})),
  filme: item('filme', x => ({t: x.nome, s: [x.nota, x.visto ? 'visto' : ''].filter(Boolean).join(' · '), ok: !!x.visto})), musica: item('musica', x => ({t: x.nome, s: x.autor, u: x.u})),
  artigo: item('artigo', x => ({t: x.titulo, s: x.autores, u: x.u}))
};
const chave = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 5), curto = id => id.replace(/^dossier-/, '');
const vai = (m, id, k) => `#${m}-${MUNDO[m].sep}${id ? '-' + curto(id) : ''}${k ? '~' + k : ''}`;

/* ---------- os dados ---------- */
D.le = id => { const d = id && M.le('itens/' + id); return d?.tipo === 'dossier' && MUNDO[d.m] ? {...d, id, l: d.l || []} : null; };
D.todos = m => { const h = M.iso(); return M.itens('dossier').filter(d => MUNDO[d.m] && (!m || d.m === m)).map(d => ({...d, l: d.l || []})).sort((a, b) => (a.data ? a.data >= h ? 0 : 2 : 1) - (b.data ? b.data >= h ? 0 : 2 : 1) || (a.data && b.data ? (a.data >= h ? 1 : -1) * a.data.localeCompare(b.data) : a.nome.localeCompare(b.nome, 'pt'))); };
D.proximo = m => D.todos(m).find(d => !d.arq && d.data >= M.iso());
D.rota = (id, k) => { const d = D.le(id); return d ? vai(d.m, id, k) : ''; };
/* a ficha da biblioteca a que uma entrada solta corresponde: a que lhe deu origem ou, à falta dela, a que tem o mesmo nome */
let nomes = {}; const porNome = de => nomes[de] = nomes[de] || (queueMicrotask(() => { nomes = {}; }), new Map(M.itens(de).map(y => [E.sem(y.nome || ''), y.id])));
D.ficha0 = x => !COISA[x.de] ? '' : COISA[x.de](x.id) ? x.id : x.so ? porNome(x.de).get(E.sem(x.n || '')) || '' : '';
/* a mesma, criada agora se ainda não existir: só quando a pessoa diz que viu, que quer ver hoje ou que vai ler */
D.naBib = x => { const id = D.ficha0(x); if (id || !x.so || !COISA[x.de]) return id; nomes = {}; return M.poeItem({tipo: x.de, nome: x.n, [x.de === 'filme' ? 'nota' : 'autor']: x.s || '', ordem: M.itens(x.de).length, ...(x.u ? {u: x.u} : {}), ...(x.capa ? {capa: x.capa} : {}), ...(x.serie ? {serie: 1} : {})}); };
/* tira de uma ficha o que uma entrada solta leva consigo */
D.solta = x => { const y = M.le('itens/' + x.id) || {}, {t, ...r} = x; return x.so ? x : {...r, so: 1, n: t || y.nome || x.n || '', s: (x.de === 'filme' ? y.nota : y.autor) || '', ...(y.u ? {u: y.u} : {}), ...(y.capa ? {capa: y.capa} : {}), ...(y.serie ? {serie: 1} : {})}; };
D.coisa = x => {
  if (x.so) { const id = D.ficha0(x), y = id ? M.le('itens/' + id) : {}, ok = x.de === 'coisa' ? !!x.ok : !!(y.visto || y.fim); return {t: x.t || x.n || 'Sem nome', s: [x.s, x.serie && !/^série/i.test(x.s || '') ? 'série' : '', y.visto ? 'visto' : y.fim ? 'lido' : y.lendo ? 'a ler' : ''].filter(Boolean).join(' · '), u: x.u, capa: x.capa || y.capa, ok}; }
  const c = COISA[x.de]?.(x.id); return {...(c || {}), t: x.t || c?.t || x.n || 'Sem nome', s: c?.s || '', capa: M.le('itens/' + x.id)?.capa, falta: !c}; };
/* a partitura de uma entrada: ela própria, ou a que lhe ligaste */
D.folha = x => x.de === 'partitura' ? x.id : x.f || '';
D.tom = x => x.tom || COISA[x.de]?.(x.id)?.tom || '';
const muda = (id, f) => { const d = JSON.parse(JSON.stringify(D.le(id))); f(d); D.poe(d); };
/* uma lista com ficheiro próprio leva a hora em que mudou cada entrada, para se juntar às mudanças dos outros */
D.poe = d => M.poeItem(d.fich && M.partilhas ? M.partilhas.carimba(D.le(d.id), d) : d);
const mudaE = (id, k, o) => muda(id, d => { const x = d.l.find(y => y.k === k); for (const c in o) if (o[c] == null || o[c] === '') delete x[c]; else x[c] = o[c]; });
D.junta = (id, l) => muda(id, d => { d.l.push(...l.map(x => { const y = {k: chave(), ...x, n: x.n || COISA[x.de]?.(x.id)?.t || ''}; return d.fich ? D.solta(y) : y; })); });
D.eSolta = d => !!d.fich || MUNDO[d.m].tipo === 'coisa';
D.cria = (m, o, l = []) => M.poeItem({tipo: 'dossier', m, ...o, l: l.map(x => ({k: chave(), ...x}))});
/* um ficheiro mudou de nome dentro da pasta: as entradas seguem-no */
D.troca = (de, para) => { for (const d of D.todos()) if (d.l.some(x => x.id === de || x.f === de)) M.poeItem({id: d.id, tipo: 'dossier', l: d.l.map(x => ({...x, ...(x.id === de ? {id: para} : {}), ...(x.f === de ? {f: para} : {})}))}); };
const REQ = () => M.requiem.map(r => ({de: 'andamento', id: r.id, n: r.nome}));
/* o concerto único e o Requiem fixo passam a espectáculo, uma vez só. As marcas ficam onde estavam (itens/peca-req…) e nada se apaga. */
D.migra = () => {
  if (!['sim', 'local'].includes(M.sinc) || M.casa?.pronta('musica') === false || !M.le('estado/geral') || M.cfg('dossiersV')) return;
  const c = M.cfg('concerto'), marcas = M.requiem.some(r => M.le('itens/peca-' + r.id));
  if ((c || marcas) && !M.le('itens/dossier-requiem')) M.poeItem({id: 'dossier-requiem', tipo: 'dossier', m: 'coro', nome: c?.n || 'Requiem de Mozart', data: c?.d || '', l: REQ().map(x => ({k: x.id, ...x}))});
  M.poeCfg('dossiersV', 1);
};
/* espera que cheguem os dados todos: num aparelho novo vêm aos bocados */
D.arranca = () => { let n = 0, bom = 0; const s = setInterval(() => { if (M.sinc === 'sim' || M.sinc === 'local') bom++; if (bom >= (M.sinc === 'local' ? 1 : 5)) { clearInterval(s); D.migra(); } else if (++n > 600) clearInterval(s); }, 1000); D.migra(); };

/* ---------- o tom: lê «ré menor», «Si♭», «Bb» ou «F#m» e dá a nota ---------- */
const PC = {do: 0, re: 2, mi: 4, fa: 5, sol: 7, la: 9, si: 11, c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11};
D.nota = t => { const m = E.sem(t || '').match(/^\s*(do|re|mi|fa|sol|la|si|[a-g](?=b?m?(?:$|[^a-z])))\s*(♯|#|sustenido|♭|bemol|b(?=m?(?:$|[^a-z])))?/); return m ? 60 + (PC[m[1]] + (!m[2] ? 0 : /[♯#s]/.test(m[2]) ? 1 : -1) + 12) % 12 : null; };
const da = async (m, tom) => { const n = D.nota(tom); if (n == null) return; const pag = m === 'coro' ? 'coro' : M.ins.actual(), s = M.sons.de(pag); await M.sons.prepara(s, [n]); M.sons.toca(s, n, {dur: 2.4, v: .9}); };

/* ---------- textos ---------- */
const dias = d => Math.round((M.deIso(d) - M.deIso(M.iso())) / 864e5), falta = d => { const n = dias(d); return n > 1 ? `faltam ${n} dias` : n === 1 ? 'é amanhã' : n === 0 ? 'é hoje' : ''; };
const quando = d => d.data ? M.porExtenso(M.deIso(d.data)) + (d.data.slice(0, 4) !== M.iso().slice(0, 4) ? ' de ' + d.data.slice(0, 4) : '') : '';
const conta = (n, m) => MUNDO[m].palco ? `${n} ${n === 1 ? 'peça' : 'peças'}` : `${n} ${n === 1 ? 'entrada' : 'entradas'}`;
const pags = x => x.p ? x.p[1] && x.p[1] !== x.p[0] ? `p. ${x.p[0]} a ${x.p[1]}` : x.p[1] ? `p. ${x.p[0]}` : `da p. ${x.p[0]} em diante` : '';
const ONDE = {pasta: ['pc', 'Está na pasta deste computador'], aparelho: ['certo', 'Guardada neste aparelho, abre sem rede'], nuvem: ['nuvem', 'Abre em qualquer aparelho teu, com rede'], longe: ['pasta', 'Só na pasta do computador']};
const cx = el => { el.innerHTML = '<div class="pilha dos"></div>'; return el.firstChild; };

/* ---------- a entrada ---------- */
M.vistaDossiers = (el, m, id) => {
  const [a, k] = (id || '').split('~'), d = a && D.le('dossier-' + a);
  if (d && k) return tocar(el, d.m, d, k);
  if (d) return um(cx(el), d.m, d);
  if (a && !M.ins?.ordem.includes(a)) { /* pode ainda estar a chegar */ const c = cx(el); c.innerHTML = `<div class="cartao"><h2>Não encontro ${MUNDO[m].palco ? 'esse espectáculo' : 'essa lista'}</h2><p>Pode ter sido apagad${MUNDO[m].palco ? 'o' : 'a'}, ou ainda não ter chegado a este aparelho.</p><a class="lig" href="${vai(m)}">Ver todos ${ic('seta')}</a></div>`; M.quando('itens/dossier-' + a, () => M.rota()); return; }
  todos(cx(el), m);
};
/* ---------- todos ---------- */
const cartao = D.cartao = d => { const m = d.m, g = MUNDO[m], ok = g.palco ? d.l.filter(x => D.folha(x) && !D.coisa(x).falta).length : d.l.filter(x => D.coisa(x).ok).length;
    return `<li class="cartao d-c" style="--c:${M.mundo(m)?.c || '#1d4fa3'}"><a href="${vai(m, d.id)}"><b>${esc(d.nome)}</b><small>${esc([quando(d), d.data ? falta(d.data) : '', d.local].filter(Boolean).join(' · ') || (g.palco ? 'sem data' : ''))}</small><small>${conta(d.l.length, m)}${g.palco && d.l.length ? `, ${ok === d.l.length ? 'todas com partitura' : `${ok} com partitura`}` : !g.palco && ok ? `, ${ok} ${{cinema: 'vistos', leitura: 'lidos'}[m] || 'feitas'}` : ''}${d.fich && M.partilhas ? ` · ${esc(M.partilhas.onde(d))}` : ''}</small></a><button class="ic" data-op="${d.id}" aria-label="Opções de ${esc(d.nome)}">⋯</button></li>`; };
function todos(el, m) {
  const g = MUNDO[m], l = D.todos(m), vivos = l.filter(d => !d.arq), h = M.iso(), ant = vivos.filter(d => d.data && d.data < h), arq = l.filter(d => d.arq);
  M.marca(m, g.palco ? 'Espectáculos' : 'Listas', vai(m));
  const bloco = (t, l) => l.length ? `<section>${t ? `<h2 class="e-h">${t}</h2>` : ''}<ul class="d-g">${l.map(cartao).join('')}</ul></section>` : '';
  el.innerHTML = `<div class="acoes dos-a"><button class="bt cheio" data-novo>${ic('mais')} ${g.novo}</button>${m === 'coro' && !l.some(d => d.l.some(x => x.de === 'andamento')) ? '<button class="bt" data-req>Começar pelo Requiem de Mozart</button>' : ''}</div>
  ${vivos.length ? '' : `<section class="cartao cor"><h2>${g.palco ? 'Um dossier para cada espectáculo' : 'Uma lista para cada ocasião'}</h2><p>${g.palco ? 'Escolhes as peças, pões por ordem, e no leitor passas de uma para a seguinte sem voltar atrás. A mesma partitura pode estar em vários espectáculos: existe uma vez só, e tirá-la de um não a apaga.' : 'A mesma coisa pode estar em várias listas. Tirá-la de uma não a apaga.'}</p></section>`}
  ${bloco('', vivos.filter(d => !ant.includes(d)))}${bloco('Já passaram', ant)}${arq.length ? `<details class="cartao"><summary>Arquivados <small>${arq.length}</small></summary><ul class="d-g" style="margin-top:10px">${arq.map(cartao).join('')}</ul></details>` : ''}`;
  el.onclick = e => { const b = e.target.closest('button'); if (!b) return; if ('novo' in b.dataset) g.palco || !M.novaLista ? ficha(m) : M.novaLista(m); else if ('req' in b.dataset) M.ir(vai(m, D.cria('coro', {nome: 'Requiem de Mozart'}, REQ()))); else if (b.dataset.op) opcoes(D.le(b.dataset.op)); };
}
function ficha(m, d, l) {
  const g = MUNDO[m]; M.folha(d ? 'Mudar nome e dados' : g.novo, `<form class="form"><label>Nome<input name="nome" required maxlength="80" value="${esc(d?.nome || '')}" placeholder="${esc(g.palco ? 'Concerto de Ano Novo' : g.ex)}" autofocus></label>${g.palco ? `<div class="par"><label>Data<input name="data" type="date" value="${esc(d?.data || '')}"></label><label>Local<input name="local" maxlength="80" value="${esc(d?.local || '')}"></label></div>${d ? `<label>Mundo<select name="m"><option value="instrumentos" ${d.m === 'instrumentos' ? 'selected' : ''}>Instrumentos</option><option value="coro" ${d.m === 'coro' ? 'selected' : ''}>Voz e coro</option></select></label>` : ''}` : ''}<label>Nota<textarea name="nota" rows="2" placeholder="${g.palco ? 'Chegar às 19h, roupa preta' : ''}">${esc(d?.nota || '')}</textarea></label><button class="bt cheio">Guardar</button></form>`, (x, fecha) => {
    $('form', x).onsubmit = e => { e.preventDefault(); const f = M.campos(e.target), o = {nome: f.nome.trim(), data: f.data || '', local: (f.local || '').trim(), nota: f.nota.trim()}; fecha();
      if (d) { D.poe({...D.le(d.id), ...o, m: f.m || d.m}); M.ir(vai(f.m || d.m, d.id)); } else { const id = D.cria(m, o, l); if (l) M.avisa('Criado, com a peça lá dentro.', 'Abrir', () => M.ir(vai(m, id))); else M.ir(vai(m, id)); } }; });
}
D.opcoes = d => opcoes(d);
const m0 = d => MUNDO[d.m].tipo;
function opcoes(d) {
  const g = MUNDO[d.m], volta = () => M.rota();
  M.folha(d.nome, `<div class="menu"><button data-x="ficha">Mudar nome${g.palco ? ', data e local' : ' e nota'}</button><button data-x="dup">Duplicar</button>${!g.palco && M.guardaLista ? '<button data-x="fich">Guardar num ficheiro</button>' : ''}<button data-x="arq">${d.arq ? 'Tirar do arquivo' : 'Arquivar'}</button><button data-x="apaga">${d.fich ? 'Tirar esta lista do meu Mundos' : `Apagar ${g.palco ? 'este espectáculo' : 'esta lista'}`}</button></div><p class="nota">${d.fich ? 'O ficheiro da lista fica onde está, e as outras pessoas continuam a tê-la.' : m0(d) === 'coisa' ? 'Apagar a lista apaga também o que está nela.' : `Apagar ${g.palco ? 'o espectáculo não apaga as partituras' : 'a lista não apaga o que está na tua biblioteca'}.`}</p>`, (x, fecha) => { x.onclick = e => { const q = e.target.closest('[data-x]')?.dataset.x; if (!q) return; fecha();
    if (q === 'ficha') ficha(d.m, d);
    else if (q === 'fich') M.guardaLista(D.le(d.id));
    else if (q === 'dup') { const {id, criado, arq, fich, h, hm, ...r} = d, n = M.poeItem({...r, nome: d.nome + ', cópia', data: '', l: d.l.map(y => ({...y, k: chave()}))}); M.ir(vai(d.m, n)); M.avisa('Duplicado. As peças são as mesmas; a ordem e as notas são só desta cópia.'); }
    else if (q === 'arq') { M.poeItem({id: d.id, tipo: 'dossier', arq: d.arq ? 0 : 1}); volta(); M.avisa(d.arq ? 'De volta à lista.' : 'Arquivado.', 'Desfazer', () => { M.poeItem({id: d.id, tipo: 'dossier', arq: d.arq ? 1 : 0}); M.rota(); }); }
    else { const antes = M.le('itens/' + d.id); M.tiraItem(d.id); M.ir(vai(d.m)); M.avisa(`«${d.nome}» apagado.`, 'Desfazer', () => { M.poe('itens/' + d.id, antes); M.rota(); }); } }; });
}

/* ---------- um dossier ---------- */
function um(el, m, d) {
  const g = MUNDO[m], id = d.id; M.marca(m, d.nome, vai(m, id));
  el.innerHTML = `<section class="cartao cor"><a class="lig im-v" href="${vai(m)}">${ic('esq')} ${g.palco ? 'Espectáculos' : 'Listas'}</a><h2 class="d-n">${esc(d.nome)}</h2>${g.palco ? `<p class="grande">${esc([quando(d), d.data ? falta(d.data) : '', d.local].filter(Boolean).join(' · ') || 'Sem data marcada')}</p>` : ''}${d.nota ? `<p class="d-nt">${esc(d.nota)}</p>` : ''}<div data-pt></div><div class="acoes" data-ac></div><div data-lig></div></section>
  <section class="cartao"><h2>${g.palco ? 'Programa' : 'Por ordem'} <small class="d-ct"></small></h2><ol class="d-l"></ol></section>
  <section class="cartao" data-juntar><h2>Juntar</h2><div></div></section>`;
  const ol = $('.d-l', el), ficha0 = k => D.naBib(D.le(id).l.find(x => x.k === k));
  const pinta = () => { d = D.le(id); if (!d) return; $('.d-ct', el).textContent = d.l.length || '';
    const ac = `${g.palco && d.l.length ? `<a class="bt cheio" href="${vai(m, id, d.l[0].k)}">${ic('tocar')} Abrir na primeira peça</a><button class="bt" data-palco>${ic('baixar')} Levar para o palco</button>` : ''}${g.palco ? `<button class="bt" data-ag>${ic('agenda')} Ligar à agenda</button>` : ''}${!g.palco && M.partilhas ? `<button class="bt cheio" data-partilha>${ic('pessoas')} Partilhar</button>` : ''}<button class="bt" data-op aria-label="Mais opções">⋯</button>`; if (ac !== pinta.ac) $('[data-ac]', el).innerHTML = pinta.ac = ac;
    ol.innerHTML = d.l.map((x, i) => { const c = D.coisa(x), f = D.folha(x), o = g.palco && (f && E.item(f) ? ONDE[E.onde(f)] : ['folha', c.falta ? 'Já não está na estante' : 'Sem partitura ligada']), tom = g.palco && D.tom(x), u = /^https?:\/\//.test(c.u || '') ? c.u : '';
      const sub = [c.falta ? 'já não está na biblioteca' : c.s, g.palco ? pags(x) : '', tom].filter(Boolean).join(' · ');
      const corpo = `<b>${esc(c.t)}</b>${sub ? `<small>${esc(sub)}</small>` : ''}${x.nota ? `<small class="d-nt">${esc(x.nota)}</small>` : ''}`;
      const bt = c.falta ? '' : x.de === 'filme' ? `<button class="bt" data-visto="${x.k}">${c.ok ? 'Repor' : 'Vi'}</button>${c.ok ? '' : `<button class="bt" data-hoje="${x.k}">Hoje</button>`}` : x.de === 'coisa' ? `${u ? `<a class="bt" href="${esc(u)}" target="_blank" rel="noopener">Abrir ${ic('fora')}</a>` : ''}<button class="bt" data-feito="${x.k}">${c.ok ? 'Repor' : 'Feito'}</button>` : x.de === 'livro' && !c.ok ? `<button class="bt" data-ler="${x.k}">Começar</button>` : x.de === 'musica' ? `<a class="bt" href="${esc(u || 'https://open.spotify.com/search/' + encodeURIComponent([c.t, c.s].filter(Boolean).join(' ')))}" target="_blank" rel="noopener">${u ? 'Abrir' : 'Procurar no Spotify'} ${ic('fora')}</a>` : '';
      return `<li data-k="${x.k}" class="${c.ok ? 'feito' : ''}"><button class="d-h" aria-label="Mover ${esc(c.t)}. Usa as setas para cima e para baixo." title="Arrasta para mudar a ordem">⠿</button><span class="d-i">${i + 1}</span>${g.palco || !c.capa ? '' : M.capa(c.capa)}${g.palco ? `<a class="e-t" href="${vai(m, id, x.k)}">${corpo}</a>` : `<span class="e-t">${corpo}</span>`}${bt ? `<span class="d-b">${bt}</span>` : ''}${o ? `<span class="e-o" role="img" title="${o[1]}" aria-label="${o[1]}">${ic(o[0])}</span>` : ''}<button class="ic" data-e="${x.k}" aria-label="Mudar ${esc(c.t)}">${ic('lapis')}</button></li>`; }).join('') || `<li class="nota">${g.palco ? 'Ainda sem peças. Procura-as aqui em baixo.' : 'Ainda vazia.'}</li>`; };
  const ligs = () => { const l = ligadas(id); $('[data-lig]', el).innerHTML = l.length ? `<p class="d-lg">Abre a partir da agenda em:</p><ul class="d-lg">${l.map((x, i) => `<li><span>${esc(x.t)}</span><button class="ic" data-solta="${i}" aria-label="Desligar de ${esc(x.t)}">${ic('x')}</button></li>`).join('')}</ul>` : ''; };
  pinta(); if (g.palco) ligs(); juntar($('[data-juntar]>div', el), m, id, pinta); E.pronto.then(() => el.isConnected && pinta());
  arrasta(ol, () => { const o = $$('[data-k]', ol).map(x => x.dataset.k); muda(id, y => { y.l.sort((a, b) => o.indexOf(a.k) - o.indexOf(b.k)); }); pinta(); });
  let tq; const refaz = () => { clearTimeout(tq); tq = setTimeout(() => el.isConnected && !$('.arrasta', ol) && !ol.contains(document.activeElement) && pinta(), 250); }; M.quando('estado/estante-', refaz); M.quando('itens/' + id, refaz);
  el.onclick = e => { const b = e.target.closest('button'); if (!b) return; const x = b.dataset;
    if ('op' in x) opcoes(d); else if ('partilha' in x) M.partilhas.partilha(id); else if ('palco' in x) levar(id, pinta); else if ('ag' in x) agenda(id, ligs); else if (x.e) entrada(id, x.e, pinta);
    else if (x.solta) { ligadas(id)[+x.solta]?.solta(); ligs(); }
    else if (x.visto) { const f = ficha0(x.visto); M.poeItem({id: f, tipo: 'filme', visto: M.le('itens/' + f).visto ? null : M.iso(), vendo: 0}); pinta(); }
    else if (x.hoje) { const f = ficha0(x.hoje); M.mudaDia(y => { y.filme = f; }); M.ir('cinema-hoje'); }
    else if (x.feito) { mudaE(id, x.feito, {ok: d.l.find(y => y.k === x.feito)?.ok ? null : 1}); pinta(); }
    else if (x.ler) { const f = ficha0(x.ler); M.itens('livro').forEach(y => y.lendo && M.poeItem({id: y.id, tipo: 'livro', lendo: 0})); M.poeItem({id: f, tipo: 'livro', lendo: 1}); M.ir('leitura-agora'); } };
  if (d.fich && M.partilhas) M.partilhas.mostra($('[data-pt]', el), id);
}
/* mudar a ordem: arrasta-se pela pega, ou usam-se as setas do teclado */
M.arrasta = arrasta;
function arrasta(ol, fim) {
  let li = null, y0 = 0; const lis = () => $$('[data-k]', ol);
  ol.addEventListener('pointerdown', e => { const h = e.target.closest('.d-h'); if (!h || e.button > 0) return; e.preventDefault(); li = h.closest('li'); y0 = e.clientY; li.classList.add('arrasta'); h.setPointerCapture(e.pointerId); });
  ol.addEventListener('pointermove', e => { if (!li) return; const y = e.clientY; if (y < 120) scrollBy(0, -14); else if (y > innerHeight - 90) scrollBy(0, 14);
    const s = li.nextElementSibling, a = li.previousElementSibling; if (s) { const r = s.getBoundingClientRect(); if (y > r.top + r.height / 2) s.after(li); } if (a) { const r = a.getBoundingClientRect(); if (y < r.top + r.height / 2) a.before(li); } });
  const larga = () => { if (!li) return; li.classList.remove('arrasta'); li = null; fim(); }; ol.addEventListener('pointerup', larga); ol.addEventListener('pointercancel', larga);
  ol.addEventListener('keydown', e => { const h = e.target.closest('.d-h'); if (!h || !['ArrowUp', 'ArrowDown'].includes(e.key)) return; e.preventDefault(); e.stopPropagation(); const x = h.closest('li'), k = x.dataset.k, v = e.key === 'ArrowUp' ? x.previousElementSibling : x.nextElementSibling; if (!v) return; e.key === 'ArrowUp' ? v.before(x) : v.after(x); fim(); $(`[data-k="${k}"] .d-h`, ol)?.focus(); });
}

/* ---------- procurar na biblioteca: partituras, peças de dentro dos livros, e peças tuas sem partitura ---------- */
function procurador(c, m, escolhe, o = {}) {
  c.innerHTML = `<label class="e-q">${ic('lupa')}<input type="search" data-q placeholder="${o.dica || 'Peça ou compositor, nas tuas partituras e livros'}" aria-label="Procurar" autocomplete="off"></label><ul class="d-r" aria-live="polite"></ul>`;
  const q = $('[data-q]', c), ul = $('.d-r', c); let r = [], t;
  const pinta = () => { const w = q.value.trim(); if (w.length < 2) { r = []; ul.innerHTML = ''; return; } const p = E.sem(w).split(/\s+/), bate = s => { const z = E.sem(s); return p.every(y => z.includes(y)); };
    r = E.procura(w).filter(x => ['pdf', 'imagem', 'notas', ...(o.so ? [] : ['som'])].includes(x.k) && !E.meu(x.id).x).slice(0, 14).map(x => ({x: {de: 'partitura', id: x.id}, t: x.t, s: [x.a, x.v, x.k === 'som' ? 'gravação' : ''].filter(Boolean).join(' · ')}));
    r.push(...E.dentro(w).filter(x => !E.meu(x.it.id).x).slice(0, 12).map(x => ({x: {de: 'partitura', id: x.it.id, t: x.t, p: ate(x.it.id, x.p)}, t: x.t, s: `em «${x.it.t}», p. ${x.p}`})));
    if (!o.so) r.unshift(...M.itens('peca').filter(x => x.nome && bate(`${x.nome} ${x.autor}`)).map(x => ({x: {de: 'peca', id: x.id}, t: x.nome, s: [x.autor, 'peça sem partitura'].filter(Boolean).join(' · ')})), ...(m === 'coro' ? M.requiem.filter(x => bate(x.nome + ' requiem mozart')).map(x => ({x: {de: 'andamento', id: x.id}, t: x.nome, s: 'Mozart, Requiem, com texto e tradução'})) : []));
    ul.innerHTML = r.map((y, i) => `<li><button data-i="${i}"><span><b>${esc(y.t)}</b><small>${esc(y.s)}</small></span>${ic('mais')}</button></li>`).join('') + (o.so ? r.length ? '' : '<li class="nota">Nada com essas palavras.</li>' : `<li><button data-nova><span><b>Juntar «${esc(w)}» sem partitura</b><small>Ligas-lhe a partitura depois, se quiseres</small></span>${ic('mais')}</button></li>`); };
  q.oninput = () => { clearTimeout(t); t = setTimeout(pinta, 140); }; q.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); clearTimeout(t); pinta(); } };
  ul.onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.i) escolhe(r[+b.dataset.i].x); else { const [nome, ...a] = q.value.trim().split(/,\s*/); escolhe({de: 'peca', id: M.poeItem({tipo: 'peca', nome, autor: a.join(', ')})}); } b.disabled = true; b.lastElementChild.outerHTML = ic('certo'); };
  return q;
}
/* texto colado, uma coisa por linha: o autor vem depois da vírgula, menos nas listas livres, onde a linha é toda o nome */
D.linhas = (t, tipo) => t.split('\n').map(x => x.trim()).filter(Boolean).map(x => { const u = (x.match(/https?:\/\/\S+/) || [])[0], r = x.replace(u || '', '').trim(), [nome, ...a] = tipo === 'coisa' ? [r] : r.split(/,\s+/); return {n: (nome || u).slice(0, 300), s: a.join(', ').trim(), ...(u ? {u} : {})}; });
/* uma peça de um livro vai da página onde começa até à véspera da seguinte */
const ate = (id, p) => { const s = E.indice(id).map(x => x[1]).filter(x => x > p).sort((a, b) => a - b)[0]; return s ? [p, Math.max(p, s - 1)] : [p]; };
/* junta coisas a uma lista, {n, s, u, capa, serie}, sem repetir as que já lá estão; devolve quantas entraram.
   Numa lista com ficheiro próprio, ou livre, ficam só nela; nas outras vão para a biblioteca, e a lista aponta para lá */
D.mete = (id, l) => {
  const d = D.le(id), {tipo} = MUNDO[d.m], ch = x => E.sem(x || '').trim(), novos = []; l = l.filter(x => x.n);
  if (D.eSolta(d)) { const ha = new Set(d.l.map(x => ch(D.coisa(x).t))); for (const x of l) if (!ha.has(ch(x.n))) { ha.add(ch(x.n)); novos.push({de: tipo, id: '', so: 1, ...x}); } }
  else { const bib = M.itens(tipo), ha = new Set(d.l.map(x => x.id)), porN = new Map(bib.map(y => [ch(y.nome), y])); l.forEach((x, i) => {
    const ja = porN.get(ch(x.n)), k = ja ? ja.id : M.poeItem({tipo, nome: x.n, [tipo === 'filme' ? 'nota' : 'autor']: x.s || '', ...(x.u ? {u: x.u} : {}), ...(x.capa ? {capa: x.capa} : {}), ...(x.serie ? {serie: 1} : {}), ordem: bib.length + i});
    if (ja && x.capa && !ja.capa) M.poeItem({id: k, tipo, capa: x.capa}); if (!ja) porN.set(ch(x.n), {id: k, capa: x.capa}); if (!ha.has(k)) { ha.add(k); novos.push({de: tipo, id: k, ...(x.nota ? {nota: x.nota} : {})}); } }); }
  if (novos.length) D.junta(id, novos); return novos.length;
};
function juntar(c, m, id, volta) {
  const g = MUNDO[m]; if (g.palco) { procurador(c, m, x => { D.junta(id, [x]); volta(); M.avisa('Está no fim do programa.'); }); return; }
  const livre = g.tipo === 'coisa', tem = () => new Set(D.le(id).l.map(D.ficha0)), mete = l => D.mete(id, l);
  const bib = () => { if (livre) return; const t = tem(), l = M.itens(g.tipo).filter(x => x.nome && !t.has(x.id)); $('[data-bib]', c).innerHTML = l.length ? `<summary>Escolher do que já tens <small>${l.length}</small></summary><ul class="d-r">${l.map(x => `<li><button data-id="${esc(x.id)}"><span><b>${esc(x.nome)}</b><small>${esc(x.autor || x.nota || '')}</small></span>${ic('mais')}</button></li>`).join('')}</ul>` : ''; $('[data-bib]', c).hidden = !l.length; };
  const cat = M.catalogo?.serve(g.tipo);
  c.innerHTML = `${cat ? '<div data-cat></div><details data-mao><summary>Escrever ou colar vários</summary>' : ''}<form class="form"><label>${livre ? 'Um por linha' : 'Um por linha, com o autor depois de uma vírgula'}<textarea name="t" rows="3" required placeholder="${{filme: 'Playtime, Jacques Tati', livro: 'Os Maias, Eça de Queirós', musica: 'Verdes anos, Carlos Paredes', coisa: 'Luvas para a avó'}[g.tipo]}"></textarea></label><button class="bt cheio" style="justify-self:start">Juntar</button></form>${cat ? '</details>' : ''}${livre ? '' : '<details data-bib></details>'}`; bib();
  if (cat) M.catalogo.monta($('[data-cat]', c), g.tipo, x => { const n = mete([x]); volta(); bib(); M.avisa(n ? 'Junto à lista.' : 'Já lá estava.'); });
  $('form', c).onsubmit = e => { e.preventDefault(); const n = mete(D.linhas(M.campos(e.target).t, g.tipo)); e.target.reset(); volta(); bib(); M.avisa(n === 1 ? 'Junto à lista.' : n ? `${n} juntos à lista.` : 'Já lá estavam.'); };
  c.onclick = e => { const b = e.target.closest('[data-id]'); if (b) { D.junta(id, [{de: g.tipo, id: b.dataset.id}]); volta(); b.closest('li').remove(); } };
}

/* ---------- uma entrada: páginas, tom e nota, só neste dossier ---------- */
function entrada(id, k, volta) {
  const d = D.le(id), x = d.l.find(y => y.k === k), g = MUNDO[d.m], c = D.coisa(x), f = D.folha(x), it = f && E.item(f), ix = it ? E.indice(f) : [], tira = () => { const antes = D.le(id).l; muda(id, y => { y.l = y.l.filter(z => z.k !== k); }); volta(); M.avisa(`Tirada ${g.deste}.${x.so ? '' : ' Continua na biblioteca.'}`, 'Desfazer', () => { muda(id, y => { if (!y.l.some(z => z.k === k)) y.l.splice(antes.findIndex(z => z.k === k), 0, antes.find(z => z.k === k)); }); M.rota(); }); };
  M.folha(c.t, `<form class="form">${g.palco ? `${ix.length ? `<label>Do índice deste livro<select data-ix><option value="">Escolher…</option>${ix.map(([t, p], i) => `<option value="${i}">${esc(t)}, p. ${p}</option>`).join('')}</select></label>` : ''}${it?.k === 'pdf' ? `<div class="par"><label>Da página<input name="p0" type="number" min="1" inputmode="numeric" value="${x.p?.[0] || ''}" placeholder="primeira"></label><label>Até à página<input name="p1" type="number" min="1" inputmode="numeric" value="${x.p?.[1] || ''}" placeholder="última"></label></div>` : ''}
    <label>Tom<span class="d-tm"><input name="tom" maxlength="30" value="${esc(x.tom || '')}" placeholder="${esc(D.tom(x) || 'ré menor')}"><button type="button" class="bt" data-da>${ic('som')} Ouvir</button></span></label>` : ''}${x.so ? `<label>Nome<input name="n" required maxlength="300" value="${esc(x.t || x.n || '')}"></label>${x.de === 'coisa' ? '' : `<label>${x.de === 'filme' ? 'Realizador, ano' : 'Autor'}<input name="s" maxlength="300" value="${esc(x.s || '')}"></label>`}${x.de === 'coisa' || x.de === 'musica' ? `<label>Ligação<input name="u" type="url" value="${esc(x.u || '')}" placeholder="https://…"></label>` : ''}` : `<label>Título ${g.no}<input name="t" maxlength="120" value="${esc(x.t || '')}" placeholder="${esc(c.t)}"></label>`}<label>Nota<textarea name="nota" rows="3" placeholder="${g.palco ? 'Sem repetição. Virar depressa na segunda página.' : ''}">${esc(x.nota || '')}</textarea></label><button class="bt cheio">Guardar</button></form>
    <p class="nota">${d.fich ? 'Quem partilha esta lista vê o que mudares aqui.' : `Isto fica só ${g.palco ? 'neste espectáculo. A partitura não muda.' : 'nesta lista.'}`}</p><div class="menu">${g.palco && x.de !== 'partitura' ? `<button data-x="liga">${f ? 'Trocar a partitura ligada' : 'Ligar uma partitura'}</button>${f ? '<button data-x="desliga">Desligar a partitura</button>' : ''}` : ''}<button data-x="tira">Tirar ${g.deste}</button></div>`, (el, fecha) => {
    const fm = $('form', el), sx = $('[data-ix]', el); if (sx) sx.onchange = () => { const y = ix[+sx.value]; if (sx.value === '' || !y) return; const p = ate(f, y[1]); fm.p0.value = p[0]; fm.p1.value = p[1] || ''; fm.t.value = y[0]; };
    const bd = $('[data-da]', el); if (bd) bd.onclick = () => { const t = fm.tom.value || D.tom(x); if (D.nota(t) == null) M.avisa('Escreve a nota: «ré menor», «Si♭» ou «F#».'); else da(d.m, t); };
    fm.onsubmit = e => { e.preventDefault(); const v = M.campos(fm), a = +v.p0 || 0, b = +v.p1 || 0, o = {nota: v.nota.trim(), ...(x.so ? {t: null, n: v.n.trim(), ...('s' in v ? {s: v.s.trim()} : {}), ...('u' in v ? {u: v.u.trim()} : {})} : {t: v.t.trim()})}; if ('tom' in v) o.tom = v.tom.trim(); if ('p0' in v) o.p = a || b ? [Math.max(1, b && a > b ? b : a || 1), ...(b ? [Math.max(a, b)] : [])] : null; mudaE(id, k, o); fecha(); volta(); };
    el.onclick = e => { const q = e.target.closest('[data-x]')?.dataset.x; if (!q) return; fecha(); if (q === 'tira') tira(); else if (q === 'desliga') { mudaE(id, k, {f: null, p: null}); volta(); } else liga(id, k, volta); }; });
}
function liga(id, k, volta) { M.folha('Ligar uma partitura', '<div data-c></div>', (x, fecha) => { procurador($('[data-c]', x), 'coro', y => { mudaE(id, k, {f: y.id, p: y.p || null}); fecha(); volta(); }, {so: 1}).focus(); }); }

/* ---------- do leitor para um dossier ---------- */
D.juntaDe = (m, it, L) => {
  const l = D.todos().filter(d => MUNDO[d.m].palco && !d.arq), p = L?.pagina?.() || 1, ix = E.indice(it.id), dentro = ix.filter(x => x[1] <= p).sort((a, b) => b[1] - a[1])[0];
  M.folha('Juntar a um espectáculo', `${dentro ? `<div class="form" style="margin-bottom:10px"><label class="op"><input type="radio" name="q" value="p" checked> Só «${esc(dentro[0])}»</label><label class="op"><input type="radio" name="q" value="t"> O livro inteiro</label></div>` : ''}<div class="menu">${l.map(d => `<button data-d="${d.id}"><span>${esc(d.nome)}</span><small>${esc(quando(d))}</small></button>`).join('')}<button data-novo>${ic('mais')} Novo espectáculo</button></div>`, (x, fecha) => { x.onclick = e => { const b = e.target.closest('.menu button'); if (!b) return; const so = $('[name=q]:checked', x)?.value === 'p', y = {de: 'partitura', id: it.id, ...(so ? {t: dentro[0], p: ate(it.id, dentro[1])} : {})}; fecha();
    if (b.dataset.d) { D.junta(b.dataset.d, [y]); M.avisa('Está no fim do programa.', 'Abrir', () => M.ir(D.rota(b.dataset.d))); } else ficha(m, null, [{...y, n: it.t}]); }; });
};

/* ---------- tocar: o leitor, de peça em peça ---------- */
let noFim = '';   /* quando se volta à peça anterior, entra-se pela última página */
const passa = h => { history.replaceState(null, '', h); M.rota(); };
function tocar(el, m, d, k) {
  const i = Math.max(0, d.l.findIndex(x => x.k === k)), x = d.l[i]; if (!x) return M.ir(vai(m, d.id));
  const c = D.coisa(x), f = D.folha(x), it = f && E.item(f), ant = d.l[i - 1], seg = d.l[i + 1], tom = D.tom(x), fim = noFim === x.k; noFim = '';
  const vaiA = y => y && {t: D.coisa(y).t, h: vai(m, d.id, y.k)}, a = vaiA(ant), s = vaiA(seg);
  M.marca(m, `${d.nome}: ${c.t}`, vai(m, d.id, x.k));
  const faixa = `<nav class="l-d" aria-label="Programa">${a ? `<a data-pa href="${a.h}" title="${esc(a.t)}">${ic('esq')}<span>${esc(a.t)}</span></a>` : '<i></i>'}<p><button data-lista aria-label="Ver o programa">${i + 1} de ${d.l.length}</button>${tom && D.nota(tom) != null ? `<button data-tom title="Ouvir a nota">${ic('som')} ${esc(tom)}</button>` : tom ? `<span>${esc(tom)}</span>` : ''}${x.nota ? `<span class="d-nt">${esc(x.nota)}</span>` : ''}</p>${s ? `<a data-ps href="${s.h}" title="${esc(s.t)}"><span>${esc(s.t)}</span>${ic('dir')}</a>` : `<a data-pf href="${vai(m, d.id)}"><span>Fim</span>${ic('certo')}</a>`}</nav>`;
  const antes = a ? () => { noFim = ant.k; passa(a.h); } : null, depois = s ? () => passa(s.h) : null;
  const programa = () => M.folha(d.nome, `<div class="menu l-ix">${d.l.map((y, n) => `<button data-n="${n}" ${n === i ? 'aria-current="true"' : ''}><span>${n + 1}. ${esc(D.coisa(y).t)}</span></button>`).join('')}</div>`, (z, fecha) => { z.onclick = e => { const b = e.target.closest('[data-n]'); if (b) { fecha(); passa(vai(m, d.id, d.l[+b.dataset.n].k)); } }; });
  const volta = () => M.rota(), menu = () => [['Páginas, tom e nota nesta peça', () => entrada(d.id, x.k, volta)], ...(it ? [['Abrir só a partitura', () => M.ir(`${it.i === 'voz' ? 'coro' : 'instrumentos'}-estante-${it.id}`)]] : []), ...(m === 'coro' ? [['Como está esta peça', () => M.ir('coro-repertorio-' + D.ficha(x))]] : [])];
  if (it && it.k !== 'outro') {
    M.leitor(el, {id: it.id, riscos: it.id, tipo: it.k, titulo: c.t, sub: [d.nome, c.s].filter(Boolean).join(' · '), volta: vai(m, d.id), de: x.p?.[0], ate: x.p?.[1], pagina: fim ? 1e6 : 1, bpm: E.meu(it.id).b, cred: it.cred, sons: (it.k === 'som' ? [it] : E.sonsDe(it)).map(y => ({id: y.id, t: y.t, abre: () => E.abre(y.id)})), faixa, antes, depois, lista: programa,
      abre: p => E.abre(it.id, p), aoBpm: b => E.poeMeu(it.id, {b}), menu, longe: `«${it.t}» está só na pasta do teu computador. Antes do espectáculo, usa «Levar para o palco».`,
      aoFalhar: (y, e) => { y.innerHTML = e?.code === 'longe' ? `<button class="bt cheio" data-pede>Pedir ao computador</button>${s ? `<a class="bt" href="${s.h}">Seguinte</a>` : ''}` : '<button class="bt" data-de>Tentar outra vez</button>'; y.onclick = ev => { const b = ev.target.closest('button'); if (!b) return; if ('pede' in b.dataset) { E.pede(it.id); M.avisa('Pedida. Segue para aqui quando abrires as Partituras no computador.'); } else M.rota(); }; }});
    /* a seguinte vem já a caminho, para a passagem não esperar pela rede */
    const n = seg && D.folha(seg); if (n && n !== f && E.onde(n) === 'nuvem') { const t = setTimeout(() => E.abre(n).catch(() => {}), 1500); M.aoSair(() => clearTimeout(t)); }
  } else {
    const r = c.r; M.ecraCheio(el, `<section class="leitor" aria-label="${esc(c.t)}"><header class="l-b"><a class="ic" href="${vai(m, d.id)}" aria-label="Voltar" title="Voltar">${ic('esq')}</a><div class="l-t"><b>${esc(c.t)}</b><small>${esc([d.nome, c.s].filter(Boolean).join(' · '))}</small></div><div class="l-f"><button class="ic" data-menu aria-label="Mais opções">⋯</button></div></header>${faixa}<div class="l-c" tabindex="0"><div class="d-sp"><h2>${esc(c.t)}</h2>${r ? `<p>${esc(r.and)} · ${esc(r.quem)}</p>${r.txt.map(([l, p]) => `<p><b lang="la">${esc(l)}</b><br>${esc(p)}</p>`).join('')}` : ''}${x.nota ? `<p class="d-nt">${esc(x.nota)}</p>` : ''}<p class="nota">${it ? 'Este ficheiro não abre no leitor.' : c.falta ? 'A partitura já não está na estante.' : 'Esta peça ainda não tem partitura ligada.'}</p>${x.de !== 'partitura' ? '<div class="acoes"><button class="bt cheio" data-liga>Ligar uma partitura</button></div>' : ''}</div></div></section>`);
    $('[data-menu]', el).onclick = () => { const l = menu(); M.folha(c.t, `<div class="menu">${l.map((y, n) => `<button data-i="${n}">${esc(y[0])}</button>`).join('')}</div>`, (z, fecha) => { z.onclick = e => { const b = e.target.closest('[data-i]'); if (b) { fecha(); l[+b.dataset.i][1](); } }; }); };
    const bl = $('[data-liga]', el); if (bl) bl.onclick = () => liga(d.id, x.k, volta);
    M.teclas = e => { if (['ArrowRight', 'PageDown', ' ', 'n'].includes(e.key) && depois) { depois(); return true; } if (['ArrowLeft', 'PageUp', 'p'].includes(e.key) && antes) { antes(); return true; } return false; };
  }
  $('.l-d', el).onclick = e => { const b = e.target.closest('a,button'); if (!b) return; const y = b.dataset; if ('pa' in y || 'ps' in y) { if (e.ctrlKey || e.metaKey) return; e.preventDefault(); passa(b.getAttribute('href')); } else if ('lista' in y) programa(); else if ('tom' in y) da(m, tom); };
}
/* a ficha de estudo de uma peça, no Repertório do coro: itens/peca-<isto> */
D.ficha = x => x.id.replace(/^peca-/, '');

/* ---------- levar para o palco: tudo neste aparelho, e aviso do que faltar ---------- */
function levar(id, volta) {
  const d = D.le(id), sem = d.l.filter(x => !D.folha(x) || !E.item(D.folha(x))), ids = [...new Set(d.l.map(D.folha).filter(f => f && E.item(f)))]; let para = false;
  M.folha('Levar para o palco', `<p data-t>A guardar as partituras neste aparelho…</p><div class="barra" style="background:var(--line)"><i style="width:0;background:#1d4fa3"></i></div><div data-f></div>`, async (x, fecha) => {
    M.fechaFolha = (f => () => { para = true; f(); })(fecha); const mal = [];
    for (const [i, f] of ids.entries()) { if (para || !x.isConnected) return; const it = E.item(f); $('[data-t]', x).textContent = `${i + 1} de ${ids.length}: ${it.t}`; try { await E.guardaAqui(f); } catch (e) { console.warn('palco', it.nome, e); mal.push([it, e?.code === 'longe' ? 'está só no computador' : e?.pt || 'não consegui guardar']); } $('.barra i', x).style.width = (i + 1) / ids.length * 100 + '%'; }
    if (d.l.some(y => D.tom(y))) M.sons.busca(M.sons.de(d.m === 'coro' ? 'coro' : M.ins.actual())).catch(() => {});
    if (!x.isConnected) return; const bons = ids.length - mal.length, tudo = !mal.length && !sem.length;
    $('[data-t]', x).innerHTML = tudo ? '<b>Está tudo neste aparelho.</b>' : `<b>${mal.length ? `Faltam ${mal.length} de ${ids.length} partituras.` : ids.length ? `As ${bons} partituras estão neste aparelho.` : 'Nenhuma peça tem partitura.'}</b>`;
    $('[data-f]', x).innerHTML = `${mal.length ? `<h3>Não ficaram guardadas</h3><ul class="d-lg">${mal.map(([it, p]) => `<li><span>${esc(it.t)}<br><small>${esc(p)}</small></span></li>`).join('')}</ul>${mal.some(y => /computador/.test(y[1])) ? '<div class="acoes"><button class="bt cheio" data-pede>Pedir ao computador</button></div>' : ''}` : ''}${sem.length ? `<h3>Sem partitura ligada</h3><ul class="d-lg">${sem.map(y => `<li><span>${esc(D.coisa(y).t)}</span></li>`).join('')}</ul>` : ''}<p class="nota">${CLAUDE ? 'A app do Claude precisa de rede para abrir. Para tocar num sítio sem rede, usa o Mundos do browser, instalado no aparelho, e faz lá este passo.' : 'Antes de saíres, põe o aparelho em modo de avião e abre o espectáculo uma vez, para confirmares.'}</p>`;
    const b = $('[data-pede]', x); if (b) b.onclick = () => { mal.forEach(([it]) => E.pede(it.id)); fecha(); M.avisa('Pedidas. Seguem quando abrires as Partituras no computador. Depois repete este passo.'); }; volta();
  });
}

/* ---------- a agenda: um compromisso, ou a série toda, abre um dossier ---------- */
/* o que vale num dia: primeiro o que se marcou só para esse dia (0 é «nenhum»), depois o da série ou do bloco */
D.doBloco = (b, d) => { const x = M.dia(d).dos?.[b.k], i = x !== undefined ? x : b.cal ? A.cfg().series?.[b.t]?.d : b.dos; return i && D.le(i) ? i : ''; };
D.poeBloco = (b, d, id, sempre) => {
  if (!sempre) return M.mudaDia(x => { (x.dos = x.dos || {})[b.k] = id || 0; }, d);
  if (M.dia(d).dos?.[b.k] !== undefined) M.mudaDia(x => { delete x.dos[b.k]; }, d);
  if (b.cal) { const c = JSON.parse(JSON.stringify(A.cfg())); c.series = c.series || {}; const s = c.series[b.t] = c.series[b.t] || {}; if (id) s.d = id; else delete s.d; M.poe('estado/agenda', c); }
  else { const p = JSON.parse(JSON.stringify(A.plano())); for (const l of Object.values(p)) if (Array.isArray(l)) for (const y of l) if (y?.id === b.k) { if (id) y.dos = id; else delete y.dos; } M.poe('estado/plano', p); }
};
const aEscolher = () => D.todos().filter(d => !d.arq && MUNDO[d.m].palco);
/* a partir do compromisso */
D.escolhe = (b, d = M.iso()) => { const l = aEscolher(), ja = D.doBloco(b, d); if (!l.length) return M.avisa('Ainda não tens espectáculos.', 'Criar', () => M.ir(vai('coro')));
  M.folha('Que espectáculo abre aqui?', `<form class="form">${b.extra ? '' : `<fieldset><legend>${esc(b.t)}</legend><label class="op"><input type="radio" name="q" value="1" checked> Sempre que aparecer</label><label class="op"><input type="radio" name="q" value="0"> Só neste dia</label></fieldset>`}</form><div class="menu">${l.map(x => `<button data-d="${x.id}" ${x.id === ja ? 'aria-current="true"' : ''}><span>${esc(x.nome)}</span><small>${esc(quando(x))}</small></button>`).join('')}${ja ? '<button data-d="">Nenhum</button>' : ''}</div>`, (x, fecha) => { x.onclick = e => { const y = e.target.closest('[data-d]'); if (!y) return; const q = !b.extra && $('[name=q]:checked', x)?.value === '1'; fecha(); D.poeBloco(b, d, y.dataset.d, q); A.pinta(); M.avisa(y.dataset.d ? 'Ligado. Ao entrar neste compromisso, abre o espectáculo.' : 'Desligado.'); if (M.parte().m === 'painel') M.rota(); }; }); };
const kEv = e => 'c' + e.id.replace(/[^\w]/g, ''), blocosPlano = () => { const s = new Map(); for (const [n, l] of Object.entries(A.plano())) if (['aulas', 'ferias', 'leve'].includes(n)) for (const b of l || []) if (['coro', 'instrumentos'].includes(b.m)) s.set(b.id, {...b, k: b.id}); return [...s.values()]; };
const ligadas = id => { const h = M.iso(), l = []; for (const [t, s] of Object.entries(A.cfg().series || {})) if (s.d === id) l.push({t: `${t}, sempre`, solta: () => D.poeBloco({k: '', t, cal: 1}, h, '', true)});
  for (const b of blocosPlano()) if (b.dos === id) l.push({t: `${b.t}, ${b.i}, sempre`, solta: () => D.poeBloco(b, h, '', true)});
  for (let n = 0; n < 200; n++) { const d = M.iso(M.mais(new Date(), n)), o = M.le('dias/' + d)?.dos; for (const k in o || {}) if (o[k] === id) { const e = A.eventos().find(y => kEv(y) === k) || A.doDia(d).find(y => y.k === k); l.push({t: `${e?.t || 'Compromisso'}, ${M.porExtenso(M.deIso(d))}`, solta: () => M.mudaDia(x => { delete x.dos[k]; }, d)}); } } return l; };
/* a partir do espectáculo: os próximos compromissos, e os blocos de música do plano */
function agenda(id, volta) {
  const h = M.iso(), vistos = new Set(), evs = A.eventos().filter(e => e.d >= h && !e.todo && !A.cfg().series?.[e.t]?.x).filter(e => !vistos.has(e.t) && vistos.add(e.t)), peso = e => ['coro', 'instrumentos'].includes(e.m) ? 0 : 1; evs.sort((a, b) => peso(a) - peso(b));
  const l = [...blocosPlano().map(b => ({b, s: `do teu plano, às ${b.i}`})), ...evs.slice(0, 30).map(e => ({b: {k: kEv(e), t: e.t, cal: e.cn || 1}, d: e.d, s: `${M.porExtenso(M.deIso(e.d))}${e.i != null ? ', ' + M.hora(e.i) : ''}`}))];
  M.folha('Ligar à agenda', l.length ? `<p class="nota">Ao entrar no compromisso, abre este espectáculo. Não muda nada na Google Agenda.</p><ul class="linhas">${l.map((x, i) => `<li><span><b>${esc(x.b.t)}</b><small>${esc(x.s)}</small></span><span class="d-b">${x.d ? `<button class="bt" data-i="${i}">Só esse</button>` : ''}<button class="bt" data-i="${i}" data-s>Sempre</button></span></li>`).join('')}</ul>` : `<p>${A.ligado() ? 'Não há compromissos nos próximos dias.' : 'Ainda não há compromissos aqui: liga a Google Agenda no painel, ou põe um bloco de música na tua semana.'}</p>`, (x, fecha) => { x.onclick = e => { const b = e.target.closest('[data-i]'); if (!b) return; const y = l[+b.dataset.i]; D.poeBloco(y.b, y.d || h, id, 's' in b.dataset); A.pinta(); fecha(); volta(); M.avisa('Ligado.'); }; });
}
M.indice.push(() => D.todos().filter(d => !d.arq).map(d => ({t: d.nome, s: MUNDO[d.m].palco ? ['Espectáculo', quando(d)].filter(Boolean).join(' · ') : 'Lista', h: vai(d.m, d.id), m: d.m})));
})();
