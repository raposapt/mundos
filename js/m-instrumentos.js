/* m-instrumentos.js — o mundo Instrumentos: o Estúdio de Música por dentro (motor em estudio-motor.js),
   mais a sessão, o metrónomo e as ligações. */
(() => {
const M = window.M, {$, $$, esc, ic} = M;
const E = M.estudio || {NOMES: {}, CURSOS: {}}, NOMES = E.NOMES;
/* separador do mundo <-> área do estúdio */
const AREAS = [['hoje', 'today'], ['aulas', 'aulas'], ['pauta', 'pauta'], ['bib', 'biblioteca'], ['cons', 'conservatorio'], ['comprar', 'instrumentos']];
const area = v => (AREAS.find(a => a[0] === v) || [])[1], sepDe = v => (AREAS.find(a => a[1] === v) || ['hoje'])[0];
const NOTAS = ['Dó', 'Dó♯', 'Ré', 'Mi♭', 'Mi', 'Fá', 'Fá♯', 'Sol', 'Lá♭', 'Lá', 'Si♭', 'Si'], nota = m => NOTAS[m % 12] + (Math.floor(m / 12) - 2);
const CASA = /claudeusercontent\.com$/i.test(location.hostname) ? 0 : 1; /* fora do artefacto há vídeo e impressão */

/* ---------- onde o estúdio guarda o progresso: nos dados do painel, não só neste browser ---------- */
const CH = 'estado/estudio';
const loja = {
  getItem: k => { const v = M.le(CH, {})[k]; return v === undefined || v === null ? null : JSON.stringify(v); },
  setItem: (k, v) => { M.junta(CH, {[k]: JSON.parse(v)}); },
  removeItem: k => { const t = {...M.le(CH, {})}; delete t[k]; M.poe(CH, t); }
};
const curso = () => { const c = M.le(CH, {})['musica-estudio-v1']?.course; return NOMES[c] ? c : 'guitarra'; };

/* ---------- o desenhador de pautas só se carrega quando a Pauta se abre ---------- */
let pedido = null;
const abcjs = () => window.ABCJS ? Promise.resolve(true) : (pedido = pedido || new Promise(ok => {
  const s = document.createElement('script'); s.src = 'js/abc.js';
  s.onload = () => ok(true); s.onerror = () => { pedido = null; ok(false); }; document.head.appendChild(s);
}));

/* ---------- o Estúdio dentro da moldura do mundo ---------- */
const casca = () => `<div class="estudio"><header><div class="top"><div class="logo"><span id="brandicon" aria-hidden="true">♪</span><div><span class="over">Estúdio de música</span>
<select id="instruments" aria-label="Instrumento">${Object.entries(NOMES).map(([k, v]) => `<option value="${k}">${esc(v[0])}</option>`).join('')}</select></div></div>
<nav aria-label="Área do estúdio"><button id="today">Hoje</button><button id="tabA">Aulas</button><button id="vtab">Pauta</button><button id="tabB">Biblioteca</button><button id="tabC">Conservatório</button><button id="tabD">Instrumentos</button></nav></div></header>
<div class="frame"><section class="hero"><div><p class="eyebrow" id="path"></p><h1 id="hero-title"></h1><p id="description"></p></div>
<div class="progress"><p class="eyebrow">O teu progresso</p><p id="progress"></p><progress id="meter" aria-label="Aulas concluídas" value="0" max="1"></progress><p id="storage-note" class="quiet"></p></div></section><main id="main"></main></div></div>`;
/* o resto da rota: um instrumento, uma aula ou um grau */
function deRota(v, id) {
  const p = {}; if (!id) return p;
  const [a, b] = id.split('-');
  if (NOMES[a]) p.instrumento = a; else if (v === 'cons' && /^\d+$/.test(a)) p.grau = a;
  const n = /^\d+$/.test(b) ? +b : /^\d+$/.test(a) && v !== 'cons' ? +a : null;
  if (n != null) { if (v === 'aulas') p.aula = n - 1; else if (v === 'cons') p.grau = String(n); }
  return p;
}
async function abreEstudio(el, v, id) {
  const p = deRota(v, id);
  el.innerHTML = '<p class="nota">A abrir o estúdio…</p>';
  if (v === 'pauta' && !await abcjs()) { el.innerHTML = `<div class="cartao"><h2>Pauta</h2><p>Não consegui carregar o desenhador de pautas. Recarrega a página; o resto do estúdio funciona à mesma.</p><a class="lig" href="#instrumentos-hoje">Voltar a Hoje ${ic('seta')}</a></div>`; return; }
  if (!el.isConnected) return;
  el.innerHTML = (v === 'hoje' ? `<form class="e-topo e-pp"><label class="e-q">${ic('lupa')}<input type="search" name="q" placeholder="Procurar partitura" aria-label="Procurar uma partitura: peça ou compositor" autocomplete="off" enterkeyhint="search"></label><button class="bt cheio" aria-label="Procurar"><span>Procurar</span>${ic('seta')}</button></form>` : '') + casca();
  const fp = $('.e-pp', el); if (fp) fp.onsubmit = e => { e.preventDefault(); const q = M.campos(fp).q.trim(); if (q) M.procuraPartituras(q); };
  /* o que é partitura ou programa abre cá dentro, com o cabeçalho do Mundos; o resto continua a abrir à parte */
  $('.estudio', el).addEventListener('click', e => { const a = e.target.closest('a[href^="http"]'), h = a && !e.ctrlKey && !e.metaKey && !e.shiftKey && M.porDentro(a.href); if (h) { e.preventDefault(); M.ir(h); } });
  let motor = null, vivo = true; M.aoSair(() => { vivo = false; try { motor?.para(); } catch {} });
  const porta = {
    loja, videos: CASA, view: area(v) || 'today', aula: p.aula,
    q: '?' + (p.instrumento ? 'instrumento=' + p.instrumento + '&' : '') + (p.grau ? 'grau=' + p.grau + '&' : '') + 'area=' + (area(v) || 'today'),
    imprime: () => CASA ? print() : M.avisa('Aqui não consigo abrir a impressão. Abre esta página no browser e usa Ctrl+P.'),
    nota: () => M.sinc === 'sim' ? 'O progresso segue contigo para o telemóvel.' : 'O progresso fica guardado neste aparelho e segue quando houver ligação.',
    mudou(vista, c, aula, titulo, n) {
      if (!vivo) return; const s = sepDe(vista);
      const h = `#instrumentos-${s}-${c}${s === 'aulas' && n ? '-' + n : ''}`;
      try { if (location.hash !== h) history.replaceState(null, '', h); } catch {}
      M.marca('instrumentos', `${(NOMES[c] || [c])[0]}${titulo && s !== 'comprar' ? ': ' + titulo : ''}`, h);
      $$('.m-seps a').forEach(a => a.setAttribute('aria-current', a.dataset.v === s ? 'page' : 'false'));
      queueMicrotask(() => vivo && minhas(el, s, c));
    },
    sessao(nome, min, res) {
      if (+min > 0) M.mudaDia(d => { d.musica = d.musica || {}; d.musica[nome] = (d.musica[nome] || 0) + +min; });
      M.avisa(`${nome}, ${M.duracao(+min || 0)} · ${res}`);
    }
  };
  try { motor = M.motorEstudio($('.estudio', el), porta); }
  catch (x) { console.error(x); el.innerHTML = `<div class="cartao"><h2>O estúdio não abriu</h2><p>Recarrega a página. O que guardaste está nos dados do painel, não se perde.</p></div>`; }
}

/* na Biblioteca e no Conservatório, as tuas partituras aparecem primeiro */
function minhas(el, s, c) {
  $('[data-minhas]', el)?.remove(); if (s !== 'bib' && s !== 'cons') return;
  const g = s === 'cons' && $('[data-grade][aria-pressed=true]', el)?.dataset.grade, r = M.estanteDe('instrumentos', c, g ? `${g}.º grau` : ''), alvo = $('#main > .panel', el); if (!alvo) return;
  const nome = (NOMES[c] || [c])[0].toLowerCase(), d = document.createElement('section'); d.className = 'cartao minhas'; d.dataset.minhas = '';
  if (g && !r.total) return;
  d.innerHTML = `<h2>${g ? `As tuas partituras de ${g}.º grau` : `As tuas partituras de ${esc(nome)}`} <small>${r.total || ''}</small></h2>${r.total ? `<ul class="e-ls">${r.html}</ul>` : '<p>Ainda não tens nenhuma na estante.</p>'}<div class="acoes"><a class="bt cheio" href="#instrumentos-estante-de~${c}">${r.total > 8 ? `Ver as ${r.total}` : 'Abrir Partituras'} ${ic('seta')}</a></div>`;
  g ? $('.grades', alvo)?.parentElement.insertAdjacentElement('afterend', d) || alvo.after(d) : alvo.before(d);
  d.onclick = e => { const b = e.target.closest('[data-est]'); if (b) { const on = b.getAttribute('aria-pressed') !== 'true'; M.estante.poeMeu(b.dataset.est, {e: on ? 1 : undefined}); b.setAttribute('aria-pressed', on); } };
}

/* ---------- os instrumentos: os seis cursos do estúdio, mais os que juntares ---------- */
const INS = () => {
  const meus = M.itens('instrumento');
  const base = Object.entries(NOMES).map(([k, v], i) => ({id: 'ins-' + k, tipo: 'instrumento', chave: k, nome: v[0], icone: v[2], ordem: i, ...(meus.find(m => m.id === 'ins-' + k) || {})}));
  return [...base, ...meus.filter(m => !NOMES[m.chave] && !base.some(b => b.id === m.id))];
};
M.vistas.instrumentos = (el, v, id, m) => {
  if (area(v)) return abreEstudio(el, v, id);
  if (v === 'estante') return M.vistaEstante(el, 'instrumentos', id);
  if (v === 'metro') return metro(el);
  if (v === 'docs') return ligacoes(el);
  const l = INS(), a = l.find(x => x.id === id) || l.find(x => x.chave === curso()) || l[0];
  M.marca('instrumentos', `${a.nome}${a.peca ? ': ' + a.peca : ''}`, `#instrumentos-sessao-${a.id}`); const ult = M.ultimasDe('instrumentos', a.chave);
  el.innerHTML = `<div class="chips">${l.map(x => `<a href="#instrumentos-sessao-${x.id}" ${x.id === a.id ? 'aria-pressed="true"' : ''}>${x.icone ? esc(x.icone) + ' ' : ''}${esc(x.nome)}</a>`).join('')}<button data-novo>${ic('mais')} Instrumento</button></div>
  <div class="duas l"><div class="cartao cor"><h2>Onde ficaste</h2><form class="form" data-pos><label>Peça ou estudo<input name="peca" value="${esc(a.peca || '')}" placeholder="Invenção n.º 1, Bach"></label><div class="par"><label>Compassos<input name="comp" value="${esc(a.comp || '')}" placeholder="12 a 20"></label><label>Metrónomo<input name="bpm" type="number" min="30" max="240" value="${esc(a.bpm || '')}" placeholder="60"></label></div><label>O que falta<textarea name="falta" rows="2" placeholder="Mão esquerda sozinha até sair sem olhar">${esc(a.falta || '')}</textarea></label></form><p style="margin:10px 0 0">Guarda sozinho e abre aqui da próxima vez.</p>${ult.length ? `<h3 style="margin-top:14px">Últimas partituras</h3><ul class="linhas">${ult.map(u => `<li><a href="${u.h}"><b>${esc(u.t)}</b><small>${esc([u.a, u.n > 1 ? `p. ${u.p} de ${u.n}` : ''].filter(Boolean).join(' · '))}</small></a></li>`).join('')}</ul>` : ''}</div>
  <div class="cartao"><h2>Sessão de estudo</h2><div data-s></div>${NOMES[a.chave] ? `<div class="acoes" style="margin-top:14px"><a class="bt" href="#instrumentos-hoje-${a.chave}">Plano de hoje ${ic('seta')}</a><a class="bt" href="#instrumentos-aulas-${a.chave}">Aulas de ${esc(a.nome.toLowerCase())}</a></div>` : ''}</div></div>
  <div class="cartao"><h2>Últimos dias</h2><div data-h></div></div>`;
  let t; const fm = $('[data-pos]', el);
  fm.oninput = () => { clearTimeout(t); t = setTimeout(() => { const f = M.campos(fm); M.poeItem({id: a.id, tipo: 'instrumento', chave: a.chave, nome: a.nome, ordem: a.ordem, ...f}); M.marca('instrumentos', `${a.nome}: ${f.peca || 'estudo'}${f.comp ? ', c. ' + f.comp : ''}`, `#instrumentos-sessao-${a.id}`); }, 700); };
  M.blocosCrono($('[data-s]', el), M.blocosEstudo[a.chave] || M.blocosEstudo.outro, min => { M.mudaDia(d => { d.musica = d.musica || {}; d.musica[a.nome] = (d.musica[a.nome] || 0) + min; }); historico(); }, () => +M.campos(fm).bpm || 60);
  const historico = () => { const u = []; for (let n = 0; n < 14; n++) { const d = M.mais(new Date(), -n), x = M.dia(M.iso(d)).musica; if (x) u.push([d, x]); }
    $('[data-h]', el).innerHTML = u.length ? `<ul class="linhas">${u.map(([d, x]) => `<li><span><b>${Object.entries(x).map(([k, min]) => `${esc(k)} ${M.duracao(min)}`).join(', ')}</b><small>${M.porExtenso(d)}</small></span></li>`).join('')}</ul>` : '<p>Os minutos de cada sessão aparecem aqui, venham do cronómetro ou do plano de hoje. Trinta minutos em cinco dias rendem mais do que duas horas num só.</p>'; };
  historico();
  $('[data-novo]', el).onclick = () => M.folha('Novo instrumento', '<form class="form"><label>Nome<input name="n" required maxlength="24" autofocus></label><button class="bt cheio">Juntar</button></form>', (x, fecha) => { $('form', x).onsubmit = e => { e.preventDefault(); const k = M.poeItem({tipo: 'instrumento', nome: M.campos(e.target).n.trim(), chave: 'outro', ordem: 90}); fecha(); M.ir('instrumentos-sessao-' + k); }; });
};
/* ---------- ligações e cadernos ---------- */
const VAULT = [['Piano', 'Piano - do 3.º ao 8.º grau'], ['Violino', 'Violino - plano de iniciante'], ['Flauta', 'Flauta'], ['Violoncelo', 'Violoncelo']];
function ligacoes(el) {
  const cofre = M.cfg('cofre', '');      /* nome do cofre do Obsidian, só para quem o tiver nas definições */
  el.innerHTML = `${cofre ? `<div class="cartao"><h2>Cadernos no computador</h2><p class="nota">Abrem o Obsidian, no computador onde tens o cofre «${esc(cofre)}».</p><div class="atalhos">${VAULT.map(([n, f]) => `<span class="atalho"><a href="obsidian://open?vault=${encodeURIComponent(cofre)}&file=${encodeURIComponent('08 Pessoal/Musica/' + n + '/' + f)}">${esc(n)}</a></span>`).join('')}<span class="atalho"><a href="zotero://select/library">Zotero</a></span></div></div>` : ''}
  <div class="cartao"><h2>Partituras e exercícios</h2>${M.barraLigacoes('instrumentos', x => !x.site)}</div>`;
  $$('.atalhos', el).at(-1).addEventListener('click', e => { const a = e.target.closest('a'), h = a && M.porDentro(a.href); if (h) { e.preventDefault(); M.ir(h); } });
}
/* ---------- metrónomo e bordão ---------- */
function metro(el) {
  let bpm = M.le('estado/geral', {}).bpm || 80, comp = 4, p = null, toques = [], bord = null, n0 = 69;
  el.innerHTML = `<div class="duas"><div class="cartao cor" style="text-align:center"><h2>Metrónomo</h2><div class="cron" style="font-size:96px" data-b>${bpm}</div><input type="range" id="m-bpm" min="30" max="240" value="${bpm}" aria-label="Batimentos por minuto" style="accent-color:var(--t)"><div style="display:flex;justify-content:center;gap:9px;margin:10px 0 14px" data-l></div><div class="acoes" style="justify-content:center"><button class="bt cheio" data-go>${ic('tocar')} Começar</button><button class="bt" data-toca>Marcar o tempo</button><button class="bt" data-c>Compasso: 4</button></div></div>
  <div class="cartao"><h2>Bordão para afinar</h2><p>Deixa a nota a soar e afina por ela: ouve os batimentos desaparecerem.</p><div class="chips" data-n>${[55, 57, 60, 62, 64, 67, 69, 71, 74, 76].map(m => `<button data-m="${m}" aria-pressed="false">${nota(m)}</button>`).join('')}</div><p class="nota" style="margin-top:12px">Lá3 a 440 Hz. No violino: Sol2, Ré3, Lá3, Mi4. No violoncelo, uma oitava abaixo: Dó1, Sol1, Ré2, Lá2.</p></div></div>`;
  const lz = $('[data-l]', el), luz = () => { lz.innerHTML = Array.from({length: comp}, (_, i) => `<i style="width:17px;height:17px;border-radius:50%;border:2px solid currentColor;display:block" data-i="${i}"></i>`).join(''); }; luz();
  const mostra = () => { $('[data-b]', el).textContent = bpm; $('#m-bpm', el).value = bpm; clearTimeout(mostra.t); mostra.t = setTimeout(() => M.poeCfg('bpm', bpm), 900); }, go = $('[data-go]', el);
  go.onclick = () => { if (p) { p(); p = null; go.innerHTML = `${ic('tocar')} Começar`; return; } go.innerHTML = `${ic('parar')} Parar`; p = M.som.pulso(() => bpm, (i, t) => { M.som.clique(i % comp === 0, t); M.som.quando(t, () => $$('i', lz).forEach((x, k) => { x.style.background = p && k === i % comp ? 'currentColor' : 'none'; })); }); };
  $('#m-bpm', el).oninput = e => { bpm = +e.target.value; mostra(); }; $('[data-c]', el).onclick = e => { comp = comp % 7 + 1; if (comp === 1) comp = 2; e.target.textContent = `Compasso: ${comp}`; luz(); };
  $('[data-toca]', el).onclick = () => { const t = performance.now(); toques = toques.filter(x => t - x < 2500); toques.push(t); if (toques.length > 2) { bpm = Math.min(240, Math.max(30, Math.round(6e4 / ((t - toques[0]) / (toques.length - 1))))); mostra(); } };
  const cala = () => { if (bord) { const a = M.som.ctx(); bord.g.gain.linearRampToValueAtTime(0, a.currentTime + .2); const o = bord.o; setTimeout(() => o.forEach(x => x.stop()), 300); bord = null; } };
  $('[data-n]', el).onclick = e => { const b = e.target.closest('button'); if (!b) return; const on = b.getAttribute('aria-pressed') === 'true'; cala(); $$('[data-n] button', el).forEach(x => x.setAttribute('aria-pressed', 'false')); if (on) return; b.setAttribute('aria-pressed', 'true'); n0 = +b.dataset.m;
    const a = M.som.ctx(), g = a.createGain(), f = 440 * 2 ** ((n0 - 69) / 12), o = [1, 2, 3].map((h, i) => { const s = a.createOscillator(), k = a.createGain(); s.frequency.value = f * h; k.gain.value = [.16, .06, .03][i]; s.connect(k).connect(g); s.start(); return s; });
    g.gain.setValueAtTime(0, a.currentTime); g.gain.linearRampToValueAtTime(1, a.currentTime + .2); g.connect(a.destination); bord = {o, g}; };
  M.aoSair(() => { p?.(); p = null; cala(); }); M.teclas = e => { if (e.key === ' ') { go.click(); return true; } return false; };
}
/* ---------- a pesquisa encontra cada instrumento e cada aula ---------- */
M.indice.push(() => [
  ...Object.entries(NOMES).map(([k, v]) => ({t: `Instrumentos: ${v[0]}`, s: v[1], h: `#instrumentos-hoje-${k}`, m: 'instrumentos'})),
  ...Object.entries(E.CURSOS || {}).flatMap(([k, aulas]) => aulas.map((x, i) => ({t: `${(NOMES[k] || [k])[0]}: ${x[1]}`, s: x[2], h: `#instrumentos-aulas-${k}-${i + 1}`, m: 'instrumentos'}))),
  {t: 'Metrónomo e bordão', s: 'Marcar o tempo, afinar', h: '#instrumentos-metro', m: 'instrumentos'}
]);
})();
