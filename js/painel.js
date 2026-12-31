/* painel.js — a fachada com todas as janelas, a moldura de cada mundo, a doca, a pesquisa, a semana e as definições. */
(() => {
const M = window.M, A = M.agenda, {$, $$, esc, ic} = M;
const reduz = matchMedia('(prefers-reduced-motion: reduce)');
let actual = null; /* mundo aberto */

/* ---------- a fachada ---------- */
const linha = b => { const m = M.mundo(b.m), t = M.agoraMin(), passou = b.f <= t, h = A.rota(b);
  return `<li class="${b.feito ? 'feito' : passou ? 'passou' : b.i <= t ? 'ja' : ''}" style="--c:${m?.c || '#8a8577'}"><time>${M.hora(b.i)}</time><a ${h ? `href="${esc(h)}"` : ''} ${h.startsWith('http') ? 'target="_blank" rel="noopener"' : ''}><b>${esc(b.t)}</b><small>${m ? esc(m.nome) : esc(b.cal || 'Livre')} · ${M.duracao(b.f - b.i)}${b.n ? ' · ' + esc(b.n) : ''}</small></a><button class="vis" data-k="${esc(b.k)}" aria-pressed="${!!b.feito}" aria-label="Marcar ${esc(b.t)} como feito">${ic('certo')}</button><button class="mais-b" data-op="${esc(b.k)}" aria-label="Opções de ${esc(b.t)}">⋯</button></li>`; };
/* brief da manhã: escrito todos os dias úteis pela tarefa agendada do Claude em estado/brief */
const brief = () => { const c = M.le('estado/brief'), f = M.briefFora?.le(), b = !f ? c : !c || f.dia >= c.dia ? f : c; return b && b.dia === M.iso() ? b : null; };
const ok = u => /^https:\/\//.test(u || '') ? u : '';
const briefBotao = () => { const b = brief(), fora = M.briefFora?.ligado(), ant = fora ? '<button class="p-ant" data-antes>Briefs anteriores</button>' : '';
  if (!b) return fora ? `<div class="p-br"><p class="p-brief"><span>Brief da manhã</span>${[0, 6].includes(new Date().getDay()) ? 'Ao fim-de-semana não há brief.' : 'O brief de hoje ainda não chegou.'}</p>${ant}</div>` : ''; const n = (b.atencao || []).length;
  return `<div class="p-br"><button class="p-brief" data-brief><span>Brief da manhã</span><b>${esc(b.titulo)}</b><small>${n ? `${n} ${n > 1 ? 'coisas pedem' : 'coisa pede'} atenção` : 'Nada urgente'} · ${(b.seccoes || []).length} secções de notícias</small></button>${ant}</div>`; };
/* por baixo da agenda, uma linha cada: o brief, o que vestir e o batido do dia */
const topoPorta = () => { const b = briefBotao(), v = (M.vestirHoje?.() || '') + (M.batidoPorta?.() || ''); return !v ? b : b ? b.replace(/<\/div>$/, v + '</div>') : `<div class="p-br">${v}</div>`; };
M.briefHtml = b => {
  const item = x => `<li>${ok(x.u) ? `<a href="${esc(ok(x.u))}" target="_blank" rel="noopener"><b>${esc(x.t)}</b></a>` : `<b>${esc(x.t)}</b>`}<p>${esc(x.s)}</p></li>`;
  const lista = (tit, l) => l?.length ? `<h3>${esc(tit)}</h3><ol>${l.map(item).join('')}</ol>` : '';
  return `<p class="br-tit">${esc(b.titulo)}</p>
    ${(b.actos || []).length ? `<ul class="br-actos">${b.actos.map(a => `<li><b>${esc(a.h)}</b><span>${esc(a.t)}</span></li>`).join('')}</ul>` : ''}
    ${(b.atencao || []).length || (b.resolvido || []).length ? lista('Pede atenção', b.atencao) + lista('Resolvido', b.resolvido) : '<p class="nota">Nada te esperava nessa manhã.</p>'.replace('esperava nessa', b.dia === M.iso() ? 'espera esta' : 'esperava nessa')}
    ${(b.seccoes || []).map(s => lista(s.nome, s.itens)).join('')}`;
};
function abreBrief() {
  const b = brief(); if (M.briefFora?.ligado()) return M.briefFora.abre(b); if (!b) return M.avisa('O brief de hoje ainda não chegou.');
  M.folha('Brief da manhã', `<div class="br"><p class="nota">${esc(M.porExtenso(M.deIso(b.dia)))}</p>${M.briefHtml(b)}</div>`);
}
M.abreBrief = abreBrief;
/* os últimos sítios onde estiveste, para voltar lá com um toque; o mundo de agora e o seguinte já têm botão */
function continuar(b, s) {
  const l = M.todos().map(m => ({m, p: M.pos(m.id)})).filter(({m, p}) => p?.h && p.t && m.id !== b?.m && m.id !== s?.m).sort((x, y) => (y.p.ts || 0) - (x.p.ts || 0)).slice(0, 3);
  return l.length ? `<nav class="p-cont" aria-label="Continuar"><span>Continuar</span>${l.map(({m, p}) => `<a href="${esc(p.h)}" style="--c:${esc(m.c)}"><b>${esc(p.t)}</b><small>${esc(m.nome)}</small></a>`).join('')}</nav>` : '';
}
/* ao fim do dia, o que abre o de amanhã */
function amanha(l, t) {
  if (t < 1080 && l.some(x => !x.feito && x.i > t)) return ''; const a = A.doDia(M.iso(M.mais(new Date(), 1)))[0];
  return a ? `<p class="p-am">Amanhã começa às ${M.hora(a.i)}, com ${esc(a.t)}.</p>` : '';
}
/* onde é, ou por onde se entra: «Como chegar» para um sítio, e a ligação para uma reunião à distância */
const sitio = l => l && !/^https?:|zoom|teams|meet\.google|webex|online|remoto/i.test(l) ? l : '';
M.mapa = l => 'https://www.google.com/maps/dir/?api=1&destination=' + encodeURIComponent(l);
const onde = b => b ? [ok(b.r) ? `<a href="${esc(b.r)}" target="_blank" rel="noopener">Entrar na reunião ${ic('fora')}</a>` : '', sitio(b.l) ? `<a href="${esc(M.mapa(b.l))}" target="_blank" rel="noopener">Como chegar ${ic('fora')}</a><span>${esc(b.l)}</span>` : ''].filter(Boolean).map(x => `<p class="p-onde">${x}</p>`).join('') : '';
function porta() {
  const {l, actual: b, seguinte: s} = A.agora(), m = b && M.mundo(b.m), t = M.agoraMin(), td = A.todoDia(), env = M.vendas?.linhas() || '', porFazer = l.filter(x => !x.feito && !x.cal && x.f <= t && x.m);
  return `${td.length || env ? `<div class="todo-dia">${td.length ? `<p>${td.map(e => esc(e.t)).join(' · ')}</p>` : ''}${env}</div>` : ''}
  <div class="p-lado">${b ? `<div class="p-agora" style="${m ? M.cores(m) : ''}"><span>Agora, até às ${M.hora(b.f)}</span><h2>${esc(b.t)}</h2>${onde(b) || (b.n ? `<p>${esc(b.n)}</p>` : '')}<div class="barra"><i style="width:${Math.min(100, (t - b.i) / (b.f - b.i) * 100)}%"></i></div><div class="acoes">${A.rota(b) ? `<a class="bt cheio" href="${esc(A.rota(b))}" ${A.rota(b)[0] === '#' ? '' : 'target="_blank" rel="noopener"'}>Entrar ${ic('seta')}</a>` : ''}${M.foco ? `<button class="bt" data-foco title="Começar o temporizador" aria-label="Começar o temporizador">${ic('relogio')}</button>` : ''}<button class="bt" data-seguir>Feito, seguir</button></div></div>`
    : `<div class="p-agora livre"><span>${s ? `A seguir, às ${M.hora(s.i)}` : 'O dia está fechado'}</span><h2>${s ? esc(s.t) : 'Boa noite'}</h2>${onde(s)}<div class="acoes">${s && A.rota(s) ? `<a class="bt cheio" href="${esc(A.rota(s))}" aria-label="Adiantar: ${esc(s.t)}" title="Adiantar">${ic('seta')}</a>` : `<a class="bt cheio" href="#noite-amanha" aria-label="Preparar amanhã" title="Preparar amanhã">${ic('seta')}</a>`}</div></div>`}</div>
  <ol class="p-lista">${l.map(linha).join('') || '<li class="vazio">Hoje não há nada marcado. Junta um bloco ou entra num mundo à escolha.</li>'}</ol>
  ${continuar(b, s)}
  <div class="p-baixo">${amanha(l, t)}<div class="p-pe"><button class="lig" data-novo>${ic('mais')} Só hoje</button>${porFazer.length ? `<button class="lig" data-encaixa>${ic('repetir')} Encaixar ${porFazer.length}</button>` : ''}${M.lig ? `<button class="lig so" data-sv="tudo" aria-label="Os teus serviços" title="Os teus serviços">${ic('roda')}</button>` : ''}</div>
  <div class="p-cx">${avisoCal()}</div></div>${topoPorta()}`;
}
/* o que a agenda precisa: uma conta que pede que se volte a entrar, uma por ligar neste aparelho, ou nenhuma ainda */
function avisoCal() {
  if (M.lig) { const x = M.lig.porTratar(); if (x?.l) return `<button class="p-cal" data-reentra="${esc(x.l.id)}">${ic('agenda')} Voltar a entrar com ${esc(x.l.nome)}, para actualizar a agenda</button>`; if (x) return `<a class="p-cal" href="#definicoes-ligacoes">${ic('agenda')} Ligar aqui a conta ${esc(x.fora)}, para veres a agenda toda</a>`;
    if (!A.ligado()) return `<button class="p-cal" data-sv="agenda">${ic('agenda')} Ligar os teus calendários, para veres aqui os compromissos</button>`; }
  return A.ligado() ? (A.falha ? `<p class="p-cal">${esc(A.falha)}</p>` : '') : `<button class="p-cal" data-cal>${ic('agenda')} Ligar a Google Agenda, para veres aqui os teus compromissos</button>`;
}
M.avisoCal = avisoCal;
/* os botões do aviso: voltar a entrar numa conta, ou pedir acesso à Google Agenda. Diz se o botão era dele */
M.trataCal = (b, fim) => {
  if (b.dataset.reentra) { const l = M.lig.uma(b.dataset.reentra); b.disabled = true; M.lig.f(l).entra(l).then(() => A.carrega()).catch(x => x?.code !== 'cancelled' && M.avisa(x?.pt || 'Não consegui.')).finally(fim); return true; }
  if ('cal' in b.dataset) { b.disabled = true; b.textContent = 'A pedir acesso…'; A.carrega().then(n => { M.avisa(`Agenda ligada: ${n} compromissos nos próximos dias.`); fim(); }, x => { M.avisa(x.pt); fim(); }); return true; }
  return false;
};
/* põe o que ficou por fazer nos espaços livres até às 23:15 */
function encaixa() {
  const t = Math.ceil(M.agoraMin() / 5) * 5 + 5, l = A.doDia(), falta = l.filter(b => !b.feito && !b.cal && b.f <= M.agoraMin() && b.m), antes = JSON.stringify(M.dia());
  let oc = l.filter(b => !falta.includes(b) && b.f > t).map(b => [b.i, b.f]), n = 0;
  for (const b of falta) { const dur = Math.min(b.f - b.i, 60); let c = t; for (const [i, f] of [...oc, [1395, 1395]].sort((x, y) => x[0] - y[0])) { const livre = i - c; if (livre >= 15) { const d = Math.min(dur, livre); A.move(b, c, c + d); oc.push([c, c + d]); n++; break; } c = Math.max(c, f); } }
  M.avisa(n ? `${n} ${n > 1 ? 'blocos encaixados' : 'bloco encaixado'} no resto do dia.` : 'Hoje já não há espaço livre. Amanhã há mais.', n && 'Desfazer', () => M.poe('dias/' + M.iso(), JSON.parse(antes)));
}
function janela(m, luz, agora) {
  return `<a class="janela${luz.has(m.id) ? ' acesa' : ''}${agora === m.id ? ' agora' : ''}" href="#${m.id}" data-m="${m.id}" style="${M.cores(m)}"><span class="vidro"><svg preserveAspectRatio="xMidYMid slice" aria-hidden="true"></svg></span><span class="placa"><b>${esc(m.nome)}</b></span></a>`; }
let chegou = false, altura = 0;   /* as janelas só chegam uma a uma da primeira vez; altura: onde se estava no painel ao sair dele */
function painel(el) {
  el.innerHTML = `<div class="parede"><section class="faixa" aria-label="Hora e tempo"><div class="p-rel"></div><div class="tempo" role="group" aria-label="Tempo nas tuas cidades"></div></section><section class="porta" aria-label="Agenda"><header class="p-cab"></header><div class="p-resto"></div></section><section class="fachada" aria-label="Todos os mundos"><div class="tf-h"></div><header class="cornija"><h1 class="oculto">Todos os mundos</h1><p data-luz></p></header><div class="janelas"></div></section></div>`;
  const pt = $('.porta', el), js = $('.janelas', el);
  const resto = $('.p-resto', pt);
  /* a hora e a agenda refazem-se de 20 em 20 segundos; o tempo, ao lado da hora, fica quieto para não perder o deslize */
  const relogio = () => { $('.p-rel', el).innerHTML = `<b>${M.hora(Math.floor(M.agoraMin()))}</b><span>${M.porExtenso(new Date()).replace(', ', ', <br>')}</span>`; };
  const ag = M.portaAgenda($('.p-cab', pt), resto, {hoje: porta, depois: () => saltoAgora()});
  const pinta = () => { relogio(); ag.pinta(); };
  const vidros = () => { const luz = A.acesos(), ag = A.agora().actual?.m; js.innerHTML = M.todos().map(m => janela(m, luz, ag)).join('') + `<button class="janela nova" data-novo-mundo><span class="vidro"><svg preserveAspectRatio="xMidYMid slice" aria-hidden="true"></svg></span><span class="placa"><b>Novo mundo</b></span></button>`;
    $$('.janela', js).forEach(j => M.pintaCena($('svg', j), j.dataset.m ? (j.dataset.m[0] === 'x' ? 'meu' : j.dataset.m) : 'novo')); luzes(); };
  const luzes = () => { const luz = A.acesos(), ag = A.agora().actual?.m; $$('.janela[data-m]', js).forEach(j => { j.classList.toggle('acesa', luz.has(j.dataset.m)); j.classList.toggle('agora', ag === j.dataset.m); }); $('[data-luz]', el).textContent = luz.size ? `Hoje já acendeste ${luz.size} ${luz.size > 1 ? 'janelas' : 'janela'}` : 'Entra num mundo e a janela dele acende-se'; };
  pinta(); vidros(); M.tempo?.($('.tempo', el)); /* sem ele, se o browser ainda tiver o index antigo */ { const {v, id} = M.parte(); if (v === 'tempo') M.tempoAbre?.(id); }
  M.hojeCartao?.($('.tf-h', el));
  M.magia?.inclina(js); if (!chegou) { chegou = true; $$('.janela', js).forEach((j, i) => j.style.setProperty('--i', i)); js.classList.add('chega'); setTimeout(() => js.classList.remove('chega'), 1100); }
  function saltoAgora() { if (!ag.hoje()) return; const l = $('.p-lista', pt), i = $$('li', l).find(x => !x.classList.contains('feito') && !x.classList.contains('passou')); if (i) l.scrollTop = Math.max(0, i.offsetTop - l.offsetTop - 60); } saltoAgora();
  A.ouve = [() => { relogio(); ag.hoje() ? ag.pinta() : ag.le(); }]; const rel = setInterval(() => { if (!resto.contains(document.activeElement)) pinta(); else relogio(); luzes(); }, 20000); M.aoSair(() => { clearInterval(rel); A.ouve = []; });
  M.quando('dias/', () => { pinta(); luzes(); }); M.quando('estado/', () => { pinta(); luzes(); }); M.quando('itens/mundo', vidros); M.quando('itens/venda', pinta);
  pt.onclick = e => {
    const b = e.target.closest('button'); if (!b || (resto.contains(b) && ag.toque(e))) return;
    if ('antes' in b.dataset) return abreBrief();
    if ('brief' in b.dataset) abreBrief();
    else if (b.dataset.k) A.faz(b.dataset.k, b.getAttribute('aria-pressed') !== 'true');
    else if (b.dataset.enviei) M.vendas.enviei(b.dataset.enviei);
    else if (b.dataset.op) opcoes(A.doDia().find(x => x.k === b.dataset.op));
    else if ('foco' in b.dataset) focar(A.agora().actual); else if ('seguir' in b.dataset) A.seguir(); else if ('novo' in b.dataset) A.edita(null, {hoje: true, d: M.iso(), i: Math.ceil(M.agoraMin() / 15) * 15, f: Math.ceil(M.agoraMin() / 15) * 15 + 45}); else if ('encaixa' in b.dataset) encaixa();
    else M.trataCal(b, pinta);
  };
  js.onclick = e => { if (e.target.closest('[data-novo-mundo]')) novoMundo(); };
}
/* o temporizador de um bloco conta até ao fim dele */
const focar = b => { if (!b) return; const t = M.agoraMin(); M.foco.comeca({t: b.t, m: b.m, k: b.k, ref: b.ref, alvo: Math.max(5, Math.round(b.f - Math.max(b.i, b.f > t ? t : b.i)))}); };
function opcoes(b) {
  if (!b) return; const d = M.iso();
  M.folha(b.t, `<p class="nota">${M.hora(b.i)}–${M.hora(b.f)}${b.cal ? ' · do calendário ' + esc(b.cal) : ''}</p><div class="menu">${ok(b.r) ? `<a href="${esc(b.r)}" target="_blank" rel="noopener">Entrar na reunião</a>` : ''}${sitio(b.l) ? `<a href="${esc(M.mapa(b.l))}" target="_blank" rel="noopener">Como chegar a ${esc(b.l)}</a>` : ''}${M.foco ? '<button data-x="foco">Começar agora, com temporizador</button>' : ''}<button data-x="15">Atrasar 15 min</button><button data-x="30">Atrasar 30 min</button><button data-x="curto">Fazer só 10 minutos</button><button data-x="salta">Tirar de hoje</button>${!b.m || ['coro', 'instrumentos'].includes(b.m) ? `<button data-x="dos">${b.dos ? 'Mudar o espectáculo que abre' : 'Abrir um espectáculo aqui'}</button>` : ''}${b.cal ? '<button data-x="serie">Esconder esta série do painel</button>' : '<button data-x="edita">Mudar hora, dias ou nome</button>'}${b.u ? `<a href="${esc(b.u)}" target="_blank" rel="noopener">${M.lig ? 'Abrir no calendário' : 'Abrir na Google Agenda'}</a>` : ''}</div>`, (el, fecha) => {
    el.onclick = e => { const x = e.target.closest('[data-x]')?.dataset.x; if (!x) return; fecha();
      if (x === 'foco') focar(b); else if (x === 'salta') A.salta(b.k); else if (x === 'dos') M.dossiers.escolhe(b, d); else if (x === 'curto') { const i = Math.max(b.i, Math.floor(M.agoraMin())); A.move(b, i, i + 10); } else if (x === 'serie') { const c = A.cfg(); M.poe('estado/agenda', {...c, series: {...(c.series || {}), [b.t]: {...(c.series?.[b.t] || {}), x: 1}}}); M.avisa('Série escondida. Podes mostrá-la nas Definições.'); } else if (x === 'edita') A.edita({...(b.extra ? M.dia().extra : A.plano()[A.modo(d)]).find(y => y.id === b.k)}, {hoje: b.extra, d}); else A.move(b, b.i + +x, b.f + +x); };
  });
}
function novoMundo() { const cs = ['#1d6f86', '#2f6b3f', '#8a5a14', '#a33a5e', '#5b3fa0', '#444c57'];
  if (M.pedeMundo) return M.folha('Novo mundo', `<div class="menu"><button data-x="ia">${ic('estrela')} Descrever o que quero, e o ${M.IA} monta</button><button data-x="mao">${ic('lapis')} Fazer à mão, só com notas e ligações</button></div>`, (el, fecha) => { el.onclick = e => { const x = e.target.closest('[data-x]')?.dataset.x; if (!x) return; fecha(); if (x === 'ia') M.pedeMundo(); else maoMundo(cs); }; });
  maoMundo(cs); }
function maoMundo(cs) {
  M.folha('Novo mundo', `<form class="form"><label>Nome<input name="nome" required maxlength="24" autofocus></label><label>Para que serve<input name="sub" maxlength="40"></label><fieldset><legend>Cor</legend><div class="cores">${cs.map((c, i) => `<label><input type="radio" name="cor" value="${c}" ${i ? '' : 'checked'}><span style="background:${c}"></span></label>`).join('')}</div></fieldset><button class="bt cheio">Criar</button></form>`, (el, fecha) => { el.querySelector('form').onsubmit = e => { e.preventDefault(); const f = M.campos(e.target); M.poeItem({tipo: 'mundo', nome: f.nome.trim(), sub: f.sub.trim(), cor: f.cor}); fecha(); M.rota(); }; }); }

/* ---------- a moldura de um mundo ---------- */
function abreMundo(el, m, v, id) {
  const c = $('.mundo', el); let corpo, lado = 0;
  if (c && c.dataset.m === m.id) { corpo = $('.m-corpo', c); const l = $$('.m-seps a', c), de = l.findIndex(a => a.getAttribute('aria-current') === 'page'); lado = Math.sign(l.findIndex(a => a.dataset.v === v) - de); $$('.m-seps a', c).forEach(a => a.setAttribute('aria-current', a.dataset.v === v ? 'page' : 'false')); }
  else {
    const todos = M.todos(), i = todos.findIndex(x => x.id === m.id), viz = n => todos[(i + n + todos.length) % todos.length];
    el.innerHTML = `<section class="mundo" data-m="${m.id}" style="${M.cores(m)}"><header class="m-topo"><div class="m-tit"><h1>${esc(m.nome)}</h1><p>${esc(m.sub)}</p></div><svg class="m-cena" preserveAspectRatio="xMidYMid slice" aria-hidden="true"></svg><div class="m-viz"><a class="ic" href="#${viz(-1).id}" aria-label="Mundo anterior: ${esc(viz(-1).nome)}" title="${esc(viz(-1).nome)}">${ic('esq')}</a><a class="ic" href="#${viz(1).id}" aria-label="Mundo seguinte: ${esc(viz(1).nome)}" title="${esc(viz(1).nome)}">${ic('dir')}</a></div>${M.barras[m.id] ? '<div class="m-barra" role="group"></div>' : ''}
    <nav class="m-seps" aria-label="Partes de ${esc(m.nome)}">${m.seps.map(([k, n]) => `<a href="#${m.id}-${k}" data-v="${k}" aria-current="${k === v ? 'page' : 'false'}">${n}</a>`).join('')}</nav></header><div class="m-tar cartao" hidden></div><div class="m-corpo"></div>${M.peMundo ? '<footer class="m-serv"></footer>' : ''}</section>`;
    M.pintaCena($('.m-cena', el), m.meu ? 'meu' : m.id); corpo = $('.m-corpo', el);
  }
  $('.m-seps a[aria-current=page]', el)?.scrollIntoView({block: 'nearest', inline: 'center'});
  M.tarefasDoMundo?.($('.m-tar', el), m); M.barras[m.id]?.($('.m-barra', el), v, id); M.peMundo?.($('.m-serv', el), m);
  corpo.innerHTML = '';
  try { (m.meu ? (M.le('itens/' + m.chave, {}).spec ? M.meuMundoSpec : meuMundo) : M.vistas[m.id])(corpo, v, id, m); } catch (x) { console.error(x); corpo.innerHTML = '<p class="nota">Esta parte falhou ao abrir. Recarrega a página; os teus dados estão guardados.</p>'; }
  if (lado) M.magia?.separador(corpo, lado);
}
function meuMundo(el, v, id, m) {
  if (v === 'ligacoes') { el.innerHTML = `<div class="cartao"><h2>Ligações</h2>${M.barraLigacoes(m.id)}</div>`; return; }
  const x = M.le('itens/' + m.chave, {});
  el.innerHTML = `<div class="cartao"><h2>Notas</h2><textarea class="caderno" rows="14" placeholder="Escreve aqui: listas, próximos passos, o que quiseres." aria-label="Notas de ${esc(m.nome)}">${esc(x.nota || '')}</textarea><p class="nota">Guarda sozinho.</p></div><button class="lig" data-fim>${ic('lixo')} Apagar este mundo</button>`;
  let t; $('textarea', el).oninput = e => { clearTimeout(t); t = setTimeout(() => M.junta('itens/' + m.chave, {nota: e.target.value}), 700); };
  $('[data-fim]', el).onclick = () => { const antes = M.le('itens/' + m.chave); M.tiraItem(m.chave); M.ir('painel'); M.avisa('Mundo apagado.', 'Desfazer', () => { M.poe('itens/' + m.chave, antes); M.rota(); }); };
}

/* ---------- navegação ---------- */
let desde = 0;
const conta = () => { if (!actual || document.visibilityState !== 'visible') { desde = Date.now(); return; } const n = Math.floor((Date.now() - desde) / 6e4); if (n >= 1) { const m = actual; M.mudaDia(x => { (x.min = x.min || {})[m] = (x.min[m] || 0) + n; }); desde = Date.now(); } };
setInterval(() => { if (Date.now() - desde >= 18e4) conta(); }, 3e4);
let ultima = '';   /* onde se estava: «#apontar» abre a caixa por cima, sem sair daí */
M.rota = () => {
  if (/^#apontar\b/.test(location.hash) && M.captura) { let t = ''; try { t = decodeURIComponent(location.hash.slice(9)); } catch {} history.replaceState(null, '', ultima || '#painel'); if (ultima) return M.captura.abre(t); setTimeout(() => M.captura.abre(t), 0); }
  ultima = location.hash || '#painel';
  const {m, v, id} = M.parte(), el = $('#vista'), w = !['painel', 'semana', 'calendario', 'definicoes', 'listas'].includes(m) && M.mundo(m);
  if (w && (!v || !w.seps.some(s => s[0] === v))) { const p = M.pos(m), ok = p?.h && p.h.startsWith(`#${m}-`) && Date.now() - p.ts < 14 * 864e5; location.replace(ok ? p.h : `#${m}-${w.seps[0][0]}`); return; }
  const muda = (w ? m : null) !== actual || !w, veio = actual; conta();
  const G = M.magia, meio = G?.larga(), noPainel = !!$('.parede .janelas', el); if (noPainel && !meio && w) altura = scrollY;
  const faz = () => {
    M.limpaVista(); M.voz.para(); M.teclas = null; M.$('#busca').hidden = true; if (!$('#folha').hidden) M.fechaFolha?.();
    actual = w ? m : null; desde = Date.now(); document.body.dataset.onde = w ? 'mundo' : m; document.body.style.cssText = w ? M.cores(w) : '';
    document.title = w ? `${w.nome} · Mundos` : 'Mundos';
    if (w) abreMundo(el, w, v, id); else (m === 'semana' ? semana : m === 'calendario' ? M.vistaCalendario : m === 'definicoes' ? definicoes : m === 'listas' ? M.vistaListas : M.paginas?.[m] || painel)(el);
    if (muda) scrollTo(0, m === 'painel' && veio ? altura : 0); doca(); const f = M.aoChegar; M.aoChegar = null; f?.();
  };
  /* do painel para um mundo, a janela vira-se como uma carta e cresce; de um mundo para o painel, volta a fechar-se nela */
  const jan = x => $$('.janela[data-m]', el).find(j => j.dataset.m === x);
  if (G && muda && !meio && !G.quieto()) {
    if (w && noPainel && G.naVista(jan(m))) return G.entra(jan(m), w, faz);
    if (m === 'painel' && veio && M.mundo(veio)) return G.sai(M.mundo(veio), faz, () => jan(veio));
  }
  if (!document.startViewTransition || meio || reduz.matches || !muda || document.visibilityState !== 'visible') return faz();
  const de = veio && !w ? null : $(`.janela[data-m="${m}"] svg`); if (de) de.style.viewTransitionName = 'cena';
  if (w && veio) { const l = M.todos(), n = l.findIndex(x => x.id === m) - l.findIndex(x => x.id === veio); document.documentElement.dataset.passa = (Math.abs(n) === l.length - 1 ? -n : n) > 0 ? 'frente' : 'tras'; } else delete document.documentElement.dataset.passa;
  const t = document.startViewTransition(() => { faz(); if (veio && !w) { const j = $(`.janela[data-m="${veio}"] svg`); if (j) j.style.viewTransitionName = 'cena'; } });
  t.ready.catch(() => {}); /* se o browser desistir da animação, a página já mudou à mesma */
  t.finished.catch(() => {}).finally(() => $$('.janela svg').forEach(s => { s.style.viewTransitionName = ''; }));
};
addEventListener('hashchange', () => M.rota());

/* ---------- a doca: agora, quanto falta, e passar ao seguinte ---------- */
let ultAviso = '';
function doca() {
  const d = $('#doca'), {actual: b, seguinte: s, t} = A.agora(), onde = document.body.dataset.onde; d.hidden = onde === 'painel';
  const x = b || s, m = x && M.mundo(x.m), falta = b ? b.f - t : s ? s.i - t : 0;
  d.innerHTML = `<a class="d-p" href="#painel">${ic('grelha')}<span>Painel</span></a>${x ? `<a class="d-a" href="${esc(A.rota(x) || '#painel')}" ${A.rota(x)[0] === 'h' ? 'target="_blank" rel="noopener"' : ''} style="--c:${m?.c || '#8a8577'}"><b>${esc(x.t)}</b><small>${b ? `faltam ${M.duracao(Math.max(1, falta))}` : `começa às ${M.hora(s.i)}`}</small>${b ? `<i style="width:${Math.min(100, (t - b.i) / (b.f - b.i) * 100)}%"></i>` : ''}</a>` : '<span class="d-a"><b>Agenda livre</b><small>nada marcado até à meia-noite</small></span>'}${b || s ? `<button class="d-s"><span>${b ? (s ? `Feito. Seguir: ${esc(s.t)}` : 'Feito') : `Adiantar: ${esc(s.t)}`}</span> ${ic('seta')}</button>` : ''}`;
  const bt = $('.d-s', d); if (bt) bt.onclick = () => b ? A.seguir() : M.ir(A.rota(s) || 'painel');
  if (b && ultAviso && ultAviso !== b.k && Math.abs(t - b.i) < 1.5) { M.som.bip(1); M.avisa(`Agora: ${b.t}`, A.rota(b)[0] === '#' ? 'Entrar' : '', () => M.ir(A.rota(b))); M.desktop?.notifica(`Agora: ${b.t}, até às ${M.hora(b.f)}`); }
  ultAviso = b?.k || '-';
}
setInterval(doca, 20000); M.doca = doca;

/* ---------- pesquisa ---------- */
function abreBusca() {
  const b = $('#busca'); if (!b.hidden) { b.hidden = true; return; }
  const itens = [...M.todos().flatMap(m => [{t: m.nome, s: m.sub, h: `#${m.id}`, m: m.id}, ...m.seps.map(([k, n]) => ({t: `${m.nome}: ${n}`, s: '', h: `#${m.id}-${k}`, m: m.id}))]), {t: 'Calendário', s: 'Ver por semana, mês ou ano', h: '#calendario'}, {t: 'Plano da semana', s: 'Os blocos que se repetem', h: '#semana'}, {t: 'As minhas listas', s: 'Filmes, livros, música e o que quiseres', h: '#listas'}, {t: 'Definições', s: M.lig ? 'Tempo, som, séries, instalar' : 'Calendários, som, atalho', h: '#definicoes'}, ...(M.lig ? [{t: 'Ligações', s: 'Calendários, Google, Outlook, Nextcloud, drives, assistente', h: '#definicoes-ligacoes'}, {t: 'Dados e cópia de segurança', s: '', h: '#definicoes-dados'}] : []), ...M.indice.flatMap(f => typeof f === 'function' ? f() : [f])];
  const lisa = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  b.innerHTML = `<div class="busca-c" role="dialog" aria-label="Pesquisar"><label class="busca-i">${ic('lupa')}<input id="q-busca" type="search" placeholder="Mundo, exercício, técnica, receita, projecto…" autocomplete="off"></label><ul></ul></div>`; b.hidden = false;
  const q = $('input', b), ul = $('ul', b); let sel = 0, res = [];
  const pinta = () => { const w = lisa(q.value).split(/\s+/).filter(Boolean); res = itens.map(x => { const a = lisa(x.t), z = a + ' ' + lisa(x.s || ''); return w.every(k => z.includes(k)) ? [x, (a.startsWith(w[0] || '') ? 0 : 2) + (w.every(k => a.includes(k)) ? 0 : 1) + a.length / 200] : null; }).filter(Boolean).sort((x, y) => x[1] - y[1]).slice(0, 30).map(x => x[0]); sel = 0; const p = q.value.trim(); if (p.length > 2) res.splice(Math.min(3, res.length), 0, ...M.procuras.map(f => f(p)));
    ul.innerHTML = res.map((x, i) => `<li><a href="${esc(x.h)}" aria-selected="${!i}" style="--c:${M.mundo(x.m)?.c || '#8a8577'}"><b>${esc(x.t)}</b><small>${esc(x.s || '')}</small></a></li>`).join('') || '<li class="nota">Não encontrei nada com essas palavras.</li>'; };
  q.oninput = pinta; pinta(); q.focus();
  b.onclick = e => { if (e.target === b || e.target.closest('a')) b.hidden = true; };
  b.onkeydown = e => { if (e.key === 'Escape') { b.hidden = true; e.stopPropagation(); } else if (e.key === 'Enter' && res[sel]) { b.hidden = true; M.ir(res[sel].h); } else if (/Arrow(Up|Down)/.test(e.key)) { e.preventDefault(); sel = Math.min(Math.max(sel + (e.key === 'ArrowDown' ? 1 : -1), 0), res.length - 1); $$('a', ul).forEach((a, i) => { a.setAttribute('aria-selected', i === sel); if (i === sel) a.scrollIntoView({block: 'nearest'}); }); } };
}
M.abreBusca = abreBusca;

/* ---------- teclado e gestos ---------- */
addEventListener('keydown', e => {
  const campo = e.target.closest?.('input,textarea,select,[contenteditable]');
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k' || (e.key === '/' && !campo)) { e.preventDefault(); abreBusca(); return; }
  if (e.key === 'Escape') { if (!$('#folha').hidden) M.fechaFolha(); else if (!$('#busca').hidden) $('#busca').hidden = true; else if (!campo) { const v = $('[data-volta]'); v ? v.click() : M.ir('painel'); } return; }
  if (campo || e.ctrlKey || e.metaKey || e.altKey || !$('#folha').hidden || !$('#busca').hidden) return;
  if (M.teclas?.(e)) { e.preventDefault(); return; }
  if (e.key.toLowerCase() === 'n' && M.captura) { e.preventDefault(); M.captura.abre(); return; }
  if (actual && /^Arrow(Left|Right)$/.test(e.key) && !e.target.closest?.('button,[role=slider]')) { const l = M.todos(), i = l.findIndex(x => x.id === actual); M.ir(l[(i + (e.key === 'ArrowRight' ? 1 : -1) + l.length) % l.length].id); }
});
/* beliscar para dentro no touchpad ou no ecrã, ou deslizar 3 dedos para cima: volta ao painel */
let acum = 0, tAc; addEventListener('wheel', e => { if (!e.ctrlKey || !actual || document.body.dataset.leitor) return; e.preventDefault(); acum += e.deltaY; clearTimeout(tAc); tAc = setTimeout(() => { acum = 0; }, 260); if (acum > 60) { acum = -400; M.ir('painel'); } }, {passive: false});
let g0 = null; const dist = t => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
addEventListener('touchstart', e => { g0 = e.touches.length === 2 ? {n: 2, d: dist(e.touches)} : e.touches.length === 3 ? {n: 3, y: e.touches[0].clientY} : null; }, {passive: true});
addEventListener('touchmove', e => { if (!g0 || !actual || document.body.dataset.leitor) return; if ((g0.n === 2 && e.touches.length === 2 && dist(e.touches) < g0.d * .62) || (g0.n === 3 && e.touches.length === 3 && g0.y - e.touches[0].clientY > 70)) { g0 = null; M.ir('painel'); } }, {passive: true});

/* ---------- a semana ---------- */
let modoSem = null, diaSem = null;
function semana(el) {
  const p = A.plano(); modoSem = modoSem && p[modoSem] ? modoSem : A.modo(M.iso()); diaSem = diaSem || M.diaSem();
  const bl = p[modoSem] || [], I = 360, F = 1470, H = F - I, NM = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'];
  const doDia = n => bl.filter(b => b.d.includes(n)).map(b => { const i = M.min(b.i); let f = M.min(b.f); if (f <= i) f += 1440; return {...b, i, f}; }).sort((a, b) => a.i - b.i);
  const tot = {}; for (const b of bl) { const i = M.min(b.i); let f = M.min(b.f); if (f <= i) f += 1440; tot[b.m || '-'] = (tot[b.m || '-'] || 0) + (f - i) * b.d.length; }
  const sono = M.cfg('sono', 8) * 60 * 7, usado = Object.values(tot).reduce((a, b) => a + b, 0), livre = 10080 - sono - usado, des = p.desejos || [], ordem = Object.entries(tot).filter(x => x[0] !== '-').sort((a, b) => b[1] - a[1]), mx = Math.max(...ordem.map(x => x[1]), ...des.map(d => d.b * 7), 1);
  const dmin = des.reduce((a, d) => a + d.a, 0), dmax = des.reduce((a, d) => a + d.b, 0), pior = p.pior;
  el.innerHTML = `<section class="pagina sem"><header class="pg-t"><h1>O plano da semana</h1><div class="seg" role="group" aria-label="Plano">${['aulas', 'ferias', 'leve'].filter(k => p[k]?.length || k === 'aulas').map(k => `<button data-modo="${k}" aria-pressed="${k === modoSem}">${A.nomeModo[k]}</button>`).join('')}</div></header>
  <div class="acoes"><a class="bt" href="#calendario">${ic('esq')} Calendário</a><button class="bt" data-novo>${ic('mais')} Bloco</button><button class="bt cheio" data-exp>${ic('agenda')} ${M.lig ? 'Pôr no calendário' : 'Pôr na Google Agenda'}</button></div>
  <div class="dias" role="group" aria-label="Dia">${NM.map((n, i) => `<button data-d="${i + 1}" aria-pressed="${diaSem === i + 1}">${n}</button>`).join('')}</div>
  <div class="grelha-sem"><div class="horas">${Array.from({length: 10}, (_, i) => `<span style="top:${i * 120 / H * 100}%">${M.hora(I + i * 120)}</span>`).join('')}</div>${NM.map((n, i) => `<div class="col${diaSem === i + 1 ? ' sel' : ''}" data-col="${i + 1}"><h2>${n}</h2><div class="col-b">${doDia(i + 1).map(b => { const m = M.mundo(b.m), h = (b.f - b.i); return `<button class="bloco${h < 26 ? ' fino' : h < 46 ? ' curto' : ''}" data-b="${esc(b.id)}" style="top:${(b.i - I) / H * 100}%;height:${h / H * 100}%;--c:${m?.c || '#8a8577'};--t:${m?.t || '#fff'}" title="${esc(b.t)}, ${M.hora(b.i)}–${M.hora(b.f)}"><b>${esc(b.t)}</b><small>${M.hora(b.i)}</small></button>`; }).join('')}</div></div>`).join('')}</div>
  <section class="orc"><h2>${des.length ? 'O que cabe mesmo' : 'Para onde vão as horas'}</h2>
  ${des.length ? `<p class="grande">Somado por dia, o que pediste dá entre <b>${String(dmin / 60).replace('.', ',')} e ${String(dmax / 60).replace('.', ',')} horas</b>${pior ? `. ${esc(pior)}` : ''}</p>` : ''}
  <div class="tiras">${[['Sono', sono, '#10224a'], ['Planeado', usado, '#cf3b22'], ['Livre', Math.max(livre, 0), '#cfc6b6']].map(([n, v, c]) => `<div style="flex:${v};background:${c};color:${n === 'Livre' ? '#2a2418' : '#fff'}"><b>${Math.round(v / 60)} h</b>${n}</div>`).join('')}</div>
  <ul class="barras">${ordem.map(([id, v]) => { const m = M.mundo(id), d = des.find(x => x.m === id); return m ? `<li style="--c:${m.c}"><span>${esc(m.nome)}</span><div class="bb"><i style="width:${v / mx * 100}%"></i>${d ? `<em style="left:${d.a * 7 / mx * 100}%;width:${Math.max((d.b - d.a) * 7 / mx * 100, .6)}%"></em>` : ''}</div><b>${M.duracao(v)}</b></li>` : ''; }).join('')}</ul>${des.length ? '<p class="nota">A barra é o que está no plano por semana. O traço é o que pediste, se fosse feito todos os dias.</p>' : ''}</section>${M.tempoReal ? '<section class="orc"><h2>Esta semana, de facto e planeado</h2><div data-real></div></section>' : ''}</section>`; M.tempoReal?.($('[data-real]', el));
  M.quando('estado/plano', () => semana(el));
  el.firstChild.onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.modo) { modoSem = b.dataset.modo; semana(el); } else if (b.dataset.d) { diaSem = +b.dataset.d; $$('.col', el).forEach(c => c.classList.toggle('sel', +c.dataset.col === diaSem)); $$('.dias button', el).forEach(x => x.setAttribute('aria-pressed', x === b)); }
    else if (b.dataset.b) A.edita(bl.find(x => x.id === b.dataset.b), {modo: modoSem}); else if ('novo' in b.dataset) A.edita(null, {modo: modoSem, ds: diaSem}); else if ('exp' in b.dataset) exporta(modoSem, bl);
  };
}
function exporta(modo, bl) {
  const ess = bl.filter(b => b.e), ja = A.cfg().exportado?.[modo], w = M.lig && A.escreveEm(), wn = w && A.cfg().calendarios.find(c => c.lig === w.lig && c.id === w.id)?.n;
  if (!ja && M.lig && !w) return M.folha('Pôr no calendário', `<p>Primeiro escolhe em que calendário se escreve. Só lá se escreve, e só quando carregas neste botão.</p><div class="acoes"><a class="bt cheio" href="#definicoes-ligacoes">Escolher em Ligações ${ic('seta')}</a></div>`);
  if (ja) return M.folha(M.lig ? 'No calendário' : 'Google Agenda', `<p>Este plano já está na tua agenda, de ${M.porExtenso(M.deIso(ja.ini))} a ${M.porExtenso(M.deIso(ja.fim))}, em ${ja.ids.length} séries.</p><p class="nota">Se mudaste blocos aqui, tira as séries antigas e volta a pôr.</p><div class="acoes"><button class="bt" data-tira>${ic('lixo')} Tirar da agenda</button></div><p class="nota" data-pr></p>`, (el, fecha) => { $('[data-tira]', el).onclick = async e => { e.target.disabled = true; try { const n = await A.desexporta(modo, (a, b) => { $('[data-pr]', el).textContent = `A tirar ${a} de ${b}…`; }); fecha(); M.avisa(`${n} séries tiradas da agenda.`); } catch (x) { $('[data-pr]', el).textContent = x.pt; e.target.disabled = false; } }; });
  M.folha(M.lig ? 'Pôr no calendário' : 'Pôr na Google Agenda', `<p>Cria séries semanais ${wn ? `em «${esc(wn)}»` : 'na tua agenda principal'}. Cada uma avisa 5 minutos antes no telemóvel e traz a ligação que abre o mundo certo.</p><form class="form"><fieldset><legend>O que pôr</legend>${ess.length ? `<label class="op"><input type="radio" name="q" value="e" checked> Só o essencial (${ess.length} séries)</label>` : ''}<label class="op"><input type="radio" name="q" value="t" ${ess.length ? '' : 'checked'}> Tudo (${bl.length} séries)</label></fieldset><button class="bt cheio">Criar séries</button><p class="nota" data-pr>Podes tirá-las todas de uma vez, neste mesmo botão.</p></form>`, (el, fecha) => {
    $('form', el).onsubmit = async e => { e.preventDefault(); const q = M.campos(e.target).q, bt = $('button', el); bt.disabled = true; const pr = $('[data-pr]', el); pr.textContent = M.lig ? 'A escrever…' : 'A pedir autorização à Google Agenda…'; try { const r = await A.exporta(modo, q === 'e' ? ess : bl, (a, b) => { pr.textContent = `A criar ${a} de ${b}…`; }); fecha(); M.avisa(`${r.n} séries criadas, até ${M.porExtenso(M.deIso(r.fim))}.`); } catch (x) { pr.textContent = x.pt || 'Não consegui criar as séries.'; bt.disabled = false; } }; });
}

/* ---------- definições ---------- */
/* No site há três separadores: o geral, as ligações (m-ligacoes.js) e os dados. Dentro do Claude é uma página só. */
function definicoes(el) {
  const L = M.lig, v = L ? M.parte().v : '', c = A.cfg(), esc2 = Object.entries(c.series || {}).filter(x => x[1].x);
  const abas = L ? `<nav class="lg-abas" aria-label="Partes das definições">${[['', 'Geral'], ['ligacoes', 'Ligações'], ['dados', 'Dados']].map(([k, n]) => `<a href="#definicoes${k && '-' + k}" ${k === v ? 'aria-current="page"' : ''}>${n}</a>`).join('')}</nav>` : '';
  el.innerHTML = `<section class="pagina def"><header class="pg-t"><h1>Definições</h1>${abas}</header>${L && v ? '<div data-corpo></div>' : ''}${L && v ? '' : `
  ${L ? '' : `<div class="cartao"><h2>Calendários</h2><p class="nota">Escolhe os que entram na agenda do dia. Os de baixo só aparecem dentro do mundo respectivo.</p><ul class="linhas">${c.calendarios.map((x, i) => `<li><span><b>${esc(x.n)}</b><small>${x.m ? esc(M.mundo(x.m)?.nome || '') : 'Geral'}</small></span><label class="int"><input type="checkbox" data-on="${i}" ${x.on ? 'checked' : ''}><i></i>Ler</label><label class="int"><input type="checkbox" data-ag="${i}" ${x.agenda !== false ? 'checked' : ''}><i></i>Na agenda</label></li>`).join('')}</ul><div class="acoes"><button class="bt" data-cal>${ic('repetir')} ${A.ligado() ? 'Actualizar agora' : 'Ligar a Google Agenda'}</button><button class="bt" data-mais>${ic('mais')} Outro calendário</button></div>${A.lido ? `<p class="nota">Última leitura às ${M.hora(new Date(A.lido).getHours() * 60 + new Date(A.lido).getMinutes())}.</p>` : ''}</div>`}
  ${L ? `<a class="cartao lg-ir" href="#definicoes-ligacoes"><b>Ligações</b><span>Calendários, drives, assistente e brief da manhã: que serviço usas para cada coisa.</span>${ic('seta')}</a>` : ''}
  ${M.tempoGere ? '<div class="cartao"><h2>Tempo</h2><div data-tempo></div></div>' : ''}
  <div class="cartao"><h2>Séries escondidas</h2>${esc2.length ? `<ul class="linhas">${esc2.map(([t]) => `<li><span><b>${esc(t)}</b></span><button class="bt" data-mostra="${esc(t)}">Mostrar</button></li>`).join('')}</ul>` : '<p class="nota">Nenhuma. Para esconder uma série do calendário, abre ⋯ ao lado dela na agenda.</p>'}</div>
  <div class="cartao"><h2>Som e voz</h2><label class="int"><input type="checkbox" data-c="sons" ${M.cfg('sons', true) ? 'checked' : ''}><i></i>Avisos sonoros nos exercícios e na mudança de bloco</label><label class="int"><input type="checkbox" data-c="voz" ${M.cfg('voz', false) ? 'checked' : ''}><i></i>Dizer em voz alta o exercício seguinte</label>${M.avisos ? `<label class="int"><input type="checkbox" data-avisos ${M.avisos.ligados() ? 'checked' : ''}><i></i>Avisar neste aparelho quando começa um bloco da agenda</label><p class="nota">Só avisa com o Mundos aberto, mesmo atrás de outras janelas.</p>` : ''}</div>
  ${M.local ? `<div class="cartao cor"><h2>Esta é a cópia local</h2><p>Abre do disco, sem servidor e sem conta, e guarda tudo neste aparelho e neste browser. Funcionam os mundos, a agenda, os exercícios, o estúdio de música e o som.</p><p style="margin:0">Entrar na Google ou na Microsoft só dá no site. Para passar o que fizeste de um lado para o outro, usa <b>Guardar cópia</b> no separador Dados e <b>Repor de um ficheiro</b> do outro lado.</p></div>` : ''}
  ${M.instala ? '<div class="cartao"><h2>Instalar como aplicação</h2><div data-ins></div></div>' : M.local ? '' : `<div class="cartao" data-dt><h2>No computador, com um atalho</h2><p>Instala o painel como aplicação e chama-o de qualquer programa com <kbd>Alt</kbd> <kbd>Shift</kbd> <kbd>M</kbd>.</p><div data-inst><p class="nota">A ver o que este aparelho permite…</p></div><details><summary>Usar o gesto de 3 dedos</summary><p>Windows 11, num portátil com touchpad de precisão: Definições → Bluetooth e dispositivos → Touchpad → Gestos avançados. Escolhe «deslizar para cima com 3 dedos», depois «Atalho personalizado», e grava Alt+Shift+M.</p><p>Dentro do painel: Esc, ou beliscar com dois dedos, volta à vista geral.</p></details></div>`}
  ${L ? '' : cartaoDados()}`}</section>`;
  const p = el.firstChild, corpo = $('[data-corpo]', p);
  if (corpo) { if (v === 'ligacoes') return M.vistaLigacoes(corpo); return dados(corpo); }
  if (!L) M.quando('~sinc', () => definicoes(el)); M.quando('estado/agenda', () => definicoes(el));
  p.onchange = e => { const x = e.target.dataset; if ('avisos' in x) M.avisos.liga(e.target.checked).then(v => { e.target.checked = v; }); else if (x.c) M.poeCfg(x.c, e.target.checked); else if (x.on != null || x.ag != null) { const n = JSON.parse(JSON.stringify(A.cfg())), i = +(x.on ?? x.ag); n.calendarios[i][x.on != null ? 'on' : 'agenda'] = e.target.checked; M.poe('estado/agenda', n); if (A.ligado()) A.carrega().catch(() => {}); } };
  p.onclick = async e => { const b = e.target.closest('button'); if (!b) return; const x = b.dataset;
    if ('cal' in x) { b.disabled = true; try { M.avisa(`${await A.carrega()} compromissos lidos.`); } catch (y) { M.avisa(y.pt); } definicoes(el); }
    else if (x.mostra) { const n = JSON.parse(JSON.stringify(A.cfg())); delete n.series[x.mostra].x; M.poe('estado/agenda', n); }
    else if ('mais' in x) { b.disabled = true; try { const r = await M.liga.chama('Google Calendar', 'list_calendars', {}), tem = new Set(A.cfg().calendarios.map(c => c.id)), l = (r?.calendars || []).filter(c => !tem.has(c.id)); M.folha('Outro calendário', l.length ? `<div class="menu">${l.map((c, i) => `<button data-i="${i}">${esc(c.summary)}</button>`).join('')}</div>` : '<p>Já tens todos os calendários da tua conta.</p>', (f, fecha) => { f.onclick = z => { const i = z.target.closest('[data-i]')?.dataset.i; if (i == null) return; const n = JSON.parse(JSON.stringify(A.cfg())); n.calendarios.push({id: l[i].id, n: l[i].summary, on: true, agenda: true}); fecha(); M.poe('estado/agenda', n); A.carrega().catch(() => {}); }; }); } catch (y) { M.avisa(y.pt); } b.disabled = false; }
    else accaoDados(x);
  };
  M.tempoGere?.($('[data-tempo]', el));
  M.instala ? M.instala.pinta($('[data-ins]', el)) : M.desktop?.pinta($('[data-inst]', el));
}
const SINC = () => ({sim: 'Guardado e sincronizado entre os teus aparelhos.', liga: 'A ligar aos teus dados…', lento: 'Ainda não consegui chegar à base de dados. O que fizeres fica guardado aqui e segue depois.', local: M.lig || M.local ? 'Tudo fica guardado neste browser, neste aparelho. Guarda uma cópia de vez em quando, ou escolhe em Ligações onde os dados se encontram com os dos outros aparelhos.' : 'Sem base de dados nesta vista: fica guardado só neste aparelho.', erro: 'A ligação aos dados caiu. O que fizeste neste aparelho está guardado.', longe: 'Sem rede. O que fizeres fica guardado aqui e segue depois.'}[M.sinc] || M.casa?.erro() || '') + (M.sinc === 'local' && M.casa?.usadas().length ? ' As listas com sítio próprio seguem para lá.' : '');
const cartaoDados = () => `<div class="cartao"><h2>${M.lig ? 'Cópia de segurança' : 'Dados'}</h2><p>${esc(SINC())}</p><div class="acoes"><button class="bt cheio" data-guarda>${ic('fora')} Guardar cópia</button><button class="bt" data-repoe>${ic('repetir')} Repor de um ficheiro</button><button class="bt" data-ics>${ic('agenda')} Semana em .ics</button><button class="bt" data-copia>${ic('copia')} Copiar</button></div><p class="nota">A cópia leva tudo: plano, mundos, registos e o progresso do estúdio. ${M.lig ? 'Não leva as chaves das contas nem os ficheiros das partituras.' : 'É assim que passas o que tens entre este painel e a cópia que guardaste no computador.'}</p></div>`;
function accaoDados(x) {
  if ('guarda' in x) M.guardaCopia(); else if ('repoe' in x) M.repoeCopia(); else if ('copia' in x) M.copia(JSON.stringify(M.copiaSeg(), null, 1));
  else if ('ics' in x) M.folha('Semana em .ics', `<p>Cria um ficheiro com uma série semanal por bloco, para importares em qualquer calendário.${M.lig ? '' : ' A Google Agenda tem o botão próprio na página da semana.'}</p><div class="menu">${Object.entries(A.nomeModo).filter(([k]) => (A.plano()[k] || []).length).map(([k, n]) => `<button data-m="${k}">${esc(n)}</button>`).join('')}</div>`, (f, fecha) => { f.onclick = z => { const k = z.target.closest('[data-m]')?.dataset.m; if (k) { fecha(); M.ics(k); } }; });
  else return false; return true;
}
/* o separador Dados, só no site: cópia, o que ocupa, e voltar atrás numa mudança de casa */
function dados(el) {
  const casa = M.casa.lig(), mb = n => n > 1e9 ? (n / 1e9).toFixed(1).replace('.', ',') + ' GB' : Math.max(1, Math.round(n / 1e6)) + ' MB';
  el.innerHTML = `<div class="lg-g">${cartaoDados()}<div class="cartao"><h2>Onde vivem</h2><p>${casa ? `Em <b>${esc(M.lig.nome(M.lig.uma(casa)) || casa)}</b>, e uma cópia em cada aparelho.` : 'Só neste aparelho.'}${M.casa.LISTAS.filter(([g]) => M.casa.propria(g) != null).map(([g, n]) => { const id = M.casa.propria(g); return `<br>${n}: ${id ? esc(M.lig.nome(M.lig.uma(id)) || id) : 'só neste aparelho'}.`; }).join('')}</p><div class="acoes"><a class="bt" href="#definicoes-ligacoes">Mudar em Ligações ${ic('seta')}</a></div><p class="nota" data-uso></p><div data-antes hidden><p class="nota">Antes de juntares os dados de outro sítio, guardei uma fotografia do que estava aqui.</p><button class="bt" data-volta-antes>${ic('repetir')} Voltar a essa fotografia</button></div></div></div>`;
  M.quando('~sinc', () => el.isConnected && dados(el));
  el.onclick = e => { const b = e.target.closest('button'); if (!b) return; if (accaoDados(b.dataset)) return;
    if ('voltaAntes' in b.dataset) M.folha('Voltar à fotografia?', '<p>Os registos ficam como estavam antes de juntares os dados do outro sítio. O que fizeste depois disso perde-se neste aparelho e, se houver uma casa ligada, também lá.</p><div class="acoes"><button class="bt" data-g>Guardar primeiro uma cópia de agora</button><button class="bt cheio" data-sim>Voltar atrás</button></div>', (f, fecha) => { f.onclick = async z => { const y = z.target.closest('button'); if (!y) return; if ('g' in y.dataset) return M.guardaCopia(); if ('sim' in y.dataset) { fecha(); await M.casa.voltaAntes(); M.avisa('Está tudo como estava.'); } }; }); };
  navigator.storage?.estimate?.().then(x => { const u = $('[data-uso]', el); if (u && x?.usage) u.textContent = `Neste aparelho ocupa ${mb(x.usage)}, com as partituras guardadas.`; }).catch(() => {});
  M.casa.temAntes().then(t => { const a = $('[data-antes]', el); if (a) a.hidden = !t; });
}

/* ---------- barra de cima ---------- */
$('#b-busca').innerHTML = `${ic('lupa')}<span>Pesquisar</span><kbd>Ctrl K</kbd>`; $('#b-busca').onclick = abreBusca; $('#b-semana').innerHTML = ic('agenda'); $('#b-listas').innerHTML = ic('indice'); $('#b-def').innerHTML = ic('roda');
})();
