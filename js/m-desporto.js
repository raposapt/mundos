/* m-desporto.js — Ténis, Jiu-jitsu e Dança. */
(() => {
const M = window.M, {$, $$, esc, ic} = M;
const yt = q => `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`, sp = q => `https://open.spotify.com/search/${encodeURIComponent(q)}`;
const cartas = (el, l) => { el.innerHTML = `<div class="fila">${l.map(x => `<a href="${x.h}" class="${x.ok ? 'ok' : ''}"><svg aria-hidden="true"></svg><b>${esc(x.nome)}</b><small>${esc(x.s || '')}</small></a>`).join('')}</div>`; $$('.fila svg', el).forEach((s, i) => { if (l[i].anim) M.miniEx(s, l[i]); else { s.remove(); } }); };

/* ---------- excertos de vídeo, por técnica ---------- */
/* cada um é itens/excerto-… {mundo, ref, nome, u, de, dur}, com de e dur em segundos. No site o vídeo toca aqui; na app do Claude, que não deixa mostrar outros sites, abre no YouTube já no ponto certo. */
const AQUI = !window.claude?.use && !M.local;
const idYT = u => { try { const x = new URL(u), h = x.hostname.replace(/^(www|m|music)\./, ''), p = x.pathname.split('/'), id = h === 'youtu.be' ? p[1] : /^youtube(-nocookie)?\.com$/.test(h) ? x.searchParams.get('v') || (/^(shorts|embed|live)$/.test(p[1]) ? p[2] : '') : ''; return /^[\w-]{11}$/.test(id || '') ? id : ''; } catch { return ''; } };
/* «83», «1:23», «1:02:03» ou «1m23s»; devolve null quando não se percebe */
const paraSeg = t => { t = String(t || '').trim().toLowerCase(); if (!t) return 0; if (/^\d+(:[0-5]?\d){0,2}$/.test(t)) return t.split(':').reduce((a, x) => a * 60 + +x, 0); const m = t.match(/^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s)?$/); return m ? (+m[1] || 0) * 3600 + (+m[2] || 0) * 60 + (+m[3] || 0) : null; };
const eFich = u => /^https:[^?#]+\.(mp4|webm|mov|m4v)([?#]|$)/i.test(u), noPonto = x => { const y = idYT(x.u); return y ? `https://www.youtube.com/watch?v=${y}&t=${x.de || 0}s` : eFich(x.u) ? `${x.u.split('#')[0]}#t=${x.de || 0},${(x.de || 0) + x.dur}` : x.u; };
function excertos(el, mundo, ref) {
  const cx = document.createElement('div'); cx.className = 'cartao'; el.appendChild(cx);
  const pinta = aberto => {
    const l = M.itens('excerto').filter(x => x.mundo === mundo && x.ref === ref);
    cx.innerHTML = `<h2>Os teus excertos de vídeo</h2>${l.length ? `<ul class="linhas">${l.map(x => `<li><span><b>${esc(x.nome)}</b><small>${idYT(x.u) || eFich(x.u) ? `a partir de ${M.relogio(x.de || 0)}, ${x.dur} s` : 'abre a página do vídeo'}</small></span>${AQUI && (idYT(x.u) || eFich(x.u)) ? `<button class="bt" data-xv="${esc(x.id)}">${ic('tocar')} Ver</button>` : ''}<a class="${AQUI ? 'ic' : 'bt'}" href="${esc(noPonto(x))}" target="_blank" rel="noopener" aria-label="Abrir «${esc(x.nome)}» fora do Mundos">${AQUI ? '' : 'Ver '}${ic('fora')}</a><button class="ic" data-xx="${esc(x.id)}" aria-label="Tirar ${esc(x.nome)}">${ic('lixo')}</button></li>`).join('')}</ul><div data-xp></div>` : '<p>Guarda aqui só o pedaço que interessa de um vídeo: o endereço, onde começa e quanto dura.</p>'}
    <details ${aberto ? 'open' : ''}><summary>Juntar um excerto</summary><form class="form" style="margin-top:10px"><label>Endereço do vídeo<input name="u" type="url" required placeholder="https://www.youtube.com/watch?v=…"></label><div class="par"><label>Começa em<input name="de" placeholder="1:20"></label><label>Dura, em segundos<input name="dur" type="number" min="3" max="1800" value="30" inputmode="numeric"></label></div><label>Nome<input name="nome" maxlength="60" placeholder="O pormenor do pulso"></label><button class="bt cheio" style="justify-self:start">${ic('mais')} Juntar</button></form></details>`;
    $('form', cx).onsubmit = e => { e.preventDefault(); const f = M.campos(e.target), u = f.u.trim(); let de = paraSeg(f.de);
      if (!/^https:\/\//i.test(u)) return M.avisa('O endereço tem de começar por https://'); if (de === null) return M.avisa('Escreve o começo assim: 1:20');
      if (!f.de.trim()) try { de = paraSeg(new URL(u).searchParams.get('t')) || 0; } catch {}   /* a ligação «no minuto actual» do YouTube já traz o ponto */
      M.poeItem({tipo: 'excerto', mundo, ref, u, de, dur: Math.min(1800, Math.max(3, +f.dur || 30)), nome: f.nome.trim() || `Excerto ${l.length + 1}`}); pinta(); };
  };
  const toca = x => { const y = idYT(x.u), a = x.de || 0, p = $('[data-xp]', cx);
    p.innerHTML = `${y ? `<iframe title="${esc(x.nome)}" src="https://www.youtube-nocookie.com/embed/${y}?start=${a}&end=${a + x.dur}&autoplay=1&playsinline=1&rel=0" allow="autoplay; encrypted-media; fullscreen; picture-in-picture" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen style="width:100%;aspect-ratio:16/9;border:0;border-radius:12px"></iframe>` : `<video controls autoplay playsinline src="${esc(noPonto(x))}" style="width:100%;border-radius:12px"></video>`}<button class="bt" data-xv="${esc(x.id)}" style="margin-top:8px">${ic('repetir')} Outra vez</button>`; };
  cx.onclick = e => { const b = e.target.closest('button'); if (!b) return; const {xv, xx} = b.dataset, x = (xv || xx) && M.le('itens/' + (xv || xx)); if (!x) return;
    if (xv) toca({...x, id: xv}); else { M.tiraItem(xx); pinta(); M.avisa('Excerto tirado.', 'Desfazer', () => { M.poe('itens/' + xx, x); M.rota(); }); } };
  pinta();
}

/* ---------- ténis ---------- */
const GS = () => Object.keys(M.golpes), daSemana = () => { const l = ['servico', 'direita', 'esquerda', 'servico', 'volei', 'amortie', 'splitstep']; return l[M.nSemana() % l.length]; };
const campo = (setas, pts) => `<svg viewBox="0 0 220 400" style="height:min(62vh,470px)" role="img" aria-label="Campo de ténis visto de cima"><rect width="220" height="400" fill="#8f421f"/><rect x="28" y="22" width="164" height="356" fill="#b4562b"/><g fill="none" stroke="#fff" stroke-width="2.4"><rect x="28" y="22" width="164" height="356"/><path d="M48 22V378M172 22V378M48 106H172M48 294H172M110 106V294M110 22v7M110 378v-7"/></g><path d="M16 200H204" stroke="#1d3f34" stroke-width="5"/>${setas.map(([a, b, c, d, t]) => `<path d="M${a} ${b}Q${(a + c) / 2 + (d - b) * .12} ${(b + d) / 2} ${c} ${d}" fill="none" stroke="${t ? '#d8e63c' : '#fff'}" stroke-width="3.4" stroke-dasharray="${t ? '' : '6 6'}" marker-end="url(#pt${t ? 1 : 0})"/>`).join('')}${pts.map(([x, y, n, c]) => `<circle cx="${x}" cy="${y}" r="13" fill="${c || '#1d1b18'}"/><text x="${x}" y="${y + 5}" text-anchor="middle" fill="#fff" font-size="15" font-weight="700">${n}</text>`).join('')}<defs>${[0, 1].map(i => `<marker id="pt${i}" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0L10 5L0 10z" fill="${i ? '#d8e63c' : '#fff'}"/></marker>`).join('')}</defs></svg>`;
const TAC = [
  ['Recuperar para o sítio certo', 'Depois de uma cruzada, volta para um passo ao lado do meio, do lado para onde mandaste a bola. Depois de uma paralela, tens de correr mais: por isso, na dúvida, cruza.', [[150, 372, 70, 60, 1], [150, 372, 122, 386, 0]], [[150, 384, 1], [70, 40, 'A', '#1d4fa3']]],
  ['Serviço aberto e bola ao lado vazio', 'Serve para fora, ele sai do campo, e a bola seguinte vai para o lado contrário. É a jogada com menos esforço do ténis.', [[118, 384, 178, 118, 1], [96, 330, 56, 60, 1], [186, 60, 70, 40, 0]], [[118, 388, 1], [96, 344, 2], [188, 60, 'A', '#1d4fa3']]],
  ['Bola funda ao meio', 'Quando estás apertado: alta, funda e ao meio. Tira-lhe os ângulos e dá-te tempo para voltar.', [[40, 384, 110, 44, 1], [40, 384, 106, 386, 0]], [[36, 388, 1], [110, 28, 'A', '#1d4fa3']]],
  ['Amortie e fechar', 'Só com ele atrás da linha de fundo e contigo dentro do campo. Depois do amortie, avança: a resposta vem curta.', [[80, 316, 60, 176, 1], [80, 316, 78, 236, 0], [120, 30, 70, 160, 0]], [[80, 330, 1], [120, 24, 'A', '#1d4fa3']]]
];
M.vistas.tenis = (el, v, id) => {
  if (v === 'tecnica') {
    if (M.golpes[id]) { const g = M.golpes[id]; el.innerHTML = '<div data-f></div><div data-t></div>'; M.fichaEx($('[data-f]', el), g, `<a class="lig" href="${yt(g.nome + ' ténis técnica câmara lenta')}" target="_blank" rel="noopener">Ver com pessoas reais ${ic('fora')}</a>`); treino($('[data-t]', el), id); excertos(el, 'tenis', id); M.marca('tenis', g.nome, `#tenis-tecnica-${id}`); return; }
    return cartas(el, GS().map(k => ({...M.golpes[k], s: M.golpes[k].foco, h: `#tenis-tecnica-${k}`})));
  }
  if (v === 'tactica') { el.innerHTML = TAC.map(([t, d, s, p], i) => `<div class="cartao duas"><div class="palco">${campo(s, p)}</div><div><h2>${t}</h2><p class="grande">${d}</p></div></div>`).join(''); return; }
  if (v === 'pp') { if (M.ping[id]) { el.innerHTML = `<div data-f></div><a class="lig" href="#tenis-pp">${ic('esq')} Pingue-pongue</a>`; M.fichaEx($('[data-f]', el), M.ping[id], `<a class="lig" href="${yt('table tennis ' + {ppdireita: 'forehand drive', ppesquerda: 'backhand drive', ppservico: 'backspin serve'}[id] + ' slow motion')}" target="_blank" rel="noopener">Ver com pessoas reais ${ic('fora')}</a>`); excertos(el, 'tenis', id); return; }
    el.innerHTML = '<div data-c></div><div class="cartao"><h2>Treino de 20 minutos</h2><ul class="linhas"><li><span><b>Direita com direita, cruzada</b><small>5 min, a contar as bolas seguidas</small></span></li><li><span><b>Esquerda com esquerda</b><small>5 min</small></span></li><li><span><b>Uma direita, uma esquerda</b><small>5 min, passos pequenos de lado</small></span></li><li><span><b>Serviço curto e terceira bola</b><small>5 min</small></span></li></ul></div>'; return cartas($('[data-c]', el), Object.entries(M.ping).map(([k, g]) => ({...g, s: g.como[1], h: `#tenis-pp-${k}`}))); }
  if (v === 'futebol') { el.innerHTML = `<div class="cartao"><h2>Aquecer para não te lesionares</h2><p>Quinze minutos antes do jogo, inspirados no programa FIFA 11+: corrida, força, equilíbrio e sprints.</p></div><div data-c></div><a class="bt cheio" style="justify-self:start" href="#corpo-seq-aquecer">${ic('tocar')} Aquecimento guiado</a>`; return cartas($('[data-c]', el), M.futebol.map(([n, a, d, c]) => ({nome: n, anim: a, s: `${d}. ${c}`, h: `#corpo-bib-${a}`}))); }
  /* aula de hoje */
  const k = M.golpes[id] ? id : daSemana(), g = M.golpes[k];
  el.innerHTML = `<div class="cartao cor"><h2>Hoje: ${esc(g.nome.toLowerCase())}</h2><p class="grande" style="margin:0">${esc(g.foco)}. Uma ideia só por aula; o resto do tempo é jogar solto, com o mínimo de esforço.</p></div><div data-f></div><div data-t></div><div class="acoes"><a class="bt" href="#corpo-seq-aquecer">Aquecer primeiro</a><span class="nota">Muda sozinho todas as semanas. Outro golpe:</span></div><div class="chips">${GS().map(x => `<a href="#tenis-aula-${x}" ${x === k ? 'aria-pressed="true"' : ''}>${esc(M.golpes[x].nome)}</a>`).join('')}</div>`;
  M.fichaEx($('[data-f]', el), g); treino($('[data-t]', el), k); excertos(el, 'tenis', k); M.marca('tenis', `Aula: ${g.nome.toLowerCase()}`, `#tenis-aula-${k}`);
};
function treino(el, k) {
  const g = M.golpes[k], hoje = M.dia().tenis?.[k] || {};
  el.innerHTML = `<div class="cartao"><h2>Exercícios para ${esc(g.nome.toLowerCase())}</h2><ul class="linhas">${g.treino.map(([n, d, m], i) => `<li><span><b>${esc(n)}</b><small>${esc(d)}</small></span><small>${m} min</small><button class="vis" style="border-color:var(--a)" data-i="${i}" aria-pressed="${!!hoje[i]}" aria-label="${esc(n)} feito">${ic('certo')}</button></li>`).join('')}</ul></div>`;
  el.onclick = e => { const b = e.target.closest('[data-i]'); if (!b) return; const on = b.getAttribute('aria-pressed') !== 'true'; b.setAttribute('aria-pressed', on); M.mudaDia(x => { x.tenis = x.tenis || {}; (x.tenis[k] = x.tenis[k] || {})[b.dataset.i] = on ? 1 : 0; }); };
}

/* ---------- jiu-jitsu ---------- */
const NV = ['', 'branca', 'branca, 2.º ano', 'azul'], est = id => M.le('itens/jj-' + id)?.estado || '';
const poeEst = (id, e) => M.poeItem({id: 'jj-' + id, tipo: 'tecnica', estado: e, quando: Date.now()});
const tresDaSemana = () => { const n = M.nSemana(), porCat = c => M.jj.filter(t => c.includes(t.cat) && est(t.id) !== 'sei'), p = (l, k) => l.length ? l[(n * k) % l.length] : null; return [p(porCat(['Base', 'Posições', 'Defesas']), 1), p(porCat(['Passagens', 'Raspagens', 'Quedas']), 1), p(porCat(['Finalizações']), 1)].filter(Boolean); };
M.vistas.jiujitsu = (el, v, id) => {
  const t = M.jj.find(x => x.id === id);
  if (t) {
    M.marca('jiujitsu', t.nome, `#jiujitsu-tecnicas-${id}`);
    const est0 = est(id), bt = `<div class="seg" style="margin:12px 0">${[['', 'Por ver'], ['treino', 'A treinar'], ['sei', 'Já sei']].map(([k, n]) => `<button data-e="${k}" aria-pressed="${k === est0}">${n}</button>`).join('')}</div><a class="bt" href="${yt(t.busca)}" target="_blank" rel="noopener">Ver com pessoas reais ${ic('fora')}</a>`;
    if (t.anim) { el.innerHTML = '<div data-f></div>'; M.fichaEx($('[data-f]', el), t, bt); } else el.innerHTML = `<div class="cartao"><h2 style="font-size:32px">${esc(t.nome)}</h2><p class="nota">${esc(t.cat)} · faixa ${NV[t.nivel]}</p><ol class="resp" style="font-size:18px">${t.como.map(c => `<li>${esc(c)}</li>`).join('')}</ol><p><b>Erro comum:</b> ${esc(t.erro)}</p>${bt}<p class="nota" style="margin-top:12px">Esta técnica ainda não tem boneco. Os passos chegam para relembrar; para ver o detalhe, o vídeo é melhor.</p></div>`;
    excertos(el, 'jiujitsu', id);
    el.insertAdjacentHTML('beforeend', `<p class="nota">Serve para relembrar o que o professor ensinou, não para aprender sozinho. Nas finalizações: devagar, parar na hora em que o parceiro bate, e bater cedo.</p><a class="lig" href="#jiujitsu-tecnicas">${ic('esq')} Todas as técnicas</a>`);
    el.onclick = e => { const b = e.target.closest('[data-e]'); if (!b) return; poeEst(id, b.dataset.e); $$('[data-e]', el).forEach(x => x.setAttribute('aria-pressed', x === b)); }; return;
  }
  if (v === 'tecnicas') return listaJJ(el);
  if (v === 'treino') return registoJJ(el);
  const l = tresDaSemana(), tr = M.jj.filter(x => est(x.id) === 'treino');
  el.innerHTML = `<div class="cartao cor"><h2>Três para esta semana</h2><p style="margin:0">Uma de base, uma para avançar, uma para acabar. Mudam à segunda-feira e saltam as que já sabes.</p></div><div data-l></div>${tr.length ? '<h2>A treinar</h2><div data-t></div>' : ''}<div class="acoes"><a class="bt" href="#corpo-seq-aquecer">Aquecer primeiro</a><a class="bt" href="#jiujitsu-treino">Registar treino</a></div>`;
  cartas($('[data-l]', el), l.map(x => ({...x, s: `${x.cat}. ${x.como[0]}`, h: `#jiujitsu-semana-${x.id}`}))); if (tr.length) cartas($('[data-t]', el), tr.map(x => ({...x, s: x.cat, h: `#jiujitsu-tecnicas-${x.id}`})));
};
function listaJJ(el) {
  let q = '', c = '', n = 0; const cats = [...new Set(M.jj.map(t => t.cat))], lisa = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  el.innerHTML = `<input id="jj-q" type="search" placeholder="Procurar técnica, em português ou inglês" aria-label="Procurar técnica"><div class="chips" data-c><button aria-pressed="true" data-v="">Todas</button>${cats.map(x => `<button aria-pressed="false" data-v="${x}">${x}</button>`).join('')}</div><div class="chips" data-n>${[[0, 'Qualquer nível'], [1, 'Faixa branca'], [2, 'Branca, 2.º ano'], [3, 'Azul']].map(([k, t]) => `<button aria-pressed="${!k}" data-v="${k}">${t}</button>`).join('')}</div><div data-l></div>`;
  const pinta = () => { const l = M.jj.filter(t => (!c || t.cat === c) && (!n || t.nivel === n) && lisa(t.nome + ' ' + t.busca + ' ' + t.cat).includes(lisa(q))); const cx = $('[data-l]', el); if (!l.length) { cx.innerHTML = '<p>Nenhuma técnica com esse nome.</p>'; return; } cartas(cx, l.map(t => ({...t, s: `${t.cat} · ${NV[t.nivel]}`, h: `#jiujitsu-tecnicas-${t.id}`, ok: est(t.id) === 'sei'}))); };
  $('#jj-q', el).oninput = e => { q = e.target.value; pinta(); };
  for (const [s, f] of [['[data-c]', x => { c = x; }], ['[data-n]', x => { n = +x; }]]) $(s, el).onclick = e => { const b = e.target.closest('button'); if (!b) return; f(b.dataset.v); $$(s + ' button', el).forEach(y => y.setAttribute('aria-pressed', y === b)); pinta(); }; pinta();
}
function registoJJ(el) {
  const l = M.itens('nota').filter(x => x.mundo === 'jiujitsu').reverse();
  el.innerHTML = `<form class="cartao form"><h2>O treino de hoje</h2><label>O que se ensinou<textarea name="a" rows="3" required></textarea></label><label>O que correu mal a rolar<textarea name="b" rows="2"></textarea></label><button class="bt cheio" style="justify-self:start">Guardar</button></form><div class="cartao"><h2>Treinos anteriores</h2>${l.length ? `<ul class="linhas">${l.map(x => `<li><span><b>${esc(x.a)}</b><small>${M.porExtenso(new Date(x.criado))}${x.b ? '. Corrigir: ' + esc(x.b) : ''}</small></span><button class="ic" data-x="${x.id}" aria-label="Apagar">${ic('lixo')}</button></li>`).join('')}</ul>` : '<p>Ainda sem registos. Duas linhas depois de cada treino valem mais do que vinte vídeos.</p>'}</div>`;
  $('form', el).onsubmit = e => { e.preventDefault(); const f = M.campos(e.target); M.poeItem({tipo: 'nota', mundo: 'jiujitsu', a: f.a.trim(), b: f.b.trim()}); registoJJ(el); M.avisa('Treino guardado.'); };
  el.onclick = e => { const b = e.target.closest('[data-x]'); if (b) { const antes = M.le('itens/' + b.dataset.x); M.tiraItem(b.dataset.x); registoJJ(el); M.avisa('Registo apagado.', 'Desfazer', () => { M.poe('itens/' + b.dataset.x, antes); registoJJ(el); }); } };
}

/* ---------- dança ---------- */
M.vistas.danca = (el, v, id) => {
  if (v === 'compas') return compas(el, id); if (v === 'bailes') return bailes(el);
  const D = M.dancas, k = D[id] ? id : 'lindy6', d = D[k]; let bpm = d.bpm, pára = null, som = true;
  M.marca('danca', d.nome, `#danca-passos-${k}`);
  el.innerHTML = `<div class="chips">${Object.entries(D).map(([x, y]) => `<a href="#danca-passos-${x}" ${x === k ? 'aria-pressed="true"' : ''}>${esc(y.nome)}</a>`).join('')}</div><div class="jog"><div data-p></div><section><h2>${esc(d.nome)}</h2><p class="dose">${esc(d.sub)}</p><ul class="como">${d.dicas.map(x => `<li>${esc(x)}</li>`).join('')}</ul><p class="nota">Pé esquerdo a preto, pé direito a vermelho. A frente é para cima. Quem é conduzido faz o espelho.</p><label>Velocidade: <b data-b>${bpm}</b> por minuto<input type="range" id="d-bpm" min="50" max="240" value="${bpm}"></label><div class="acoes"><button class="bt cheio" data-go>${ic('tocar')} Começar</button><button class="bt" data-meio>Metade da velocidade</button><a class="bt" href="${sp(d.ouvir)}" target="_blank" rel="noopener">Música ${ic('fora')}</a></div></section></div>`;
  excertos(el, 'danca', k);
  const pes = M.pes.palco($('[data-p]', el), {p: d.p, voz: d.voz}, {nome: d.nome}), go = $('[data-go]', el), forte = new Set([1]);
  const parar = () => { pára?.(); pára = null; pes.zera(); go.innerHTML = `${ic('tocar')} Começar`; };
  go.onclick = () => { if (pára) return parar(); go.innerHTML = `${ic('parar')} Parar`; const meios = d.p.some(p => p[4] % 1); let entrada = 4; pára = M.som.pulso(() => bpm * 2, (i, t) => { const n = i - entrada * 2; if (n < 0) { if (i % 2 === 0) M.som.clique(i === 0, t); return; } const tempo = (n / 2) % d.tempos + 1; if (som && n % 2 === 0) M.som.clique(forte.has(tempo), t); if (n % 2 === 0 || meios) M.som.quando(t, () => pára && pes.tempo(tempo)); }); };
  $('#d-bpm', el).oninput = e => { bpm = +e.target.value; $('[data-b]', el).textContent = bpm; }; $('[data-meio]', el).onclick = () => { bpm = Math.max(50, Math.round(d.bpm / 2)); $('#d-bpm', el).value = bpm; $('[data-b]', el).textContent = bpm; };
  M.aoSair(parar); M.teclas = e => { if (e.key === ' ') { go.click(); return true; } return false; };
};
function compas(el, id) {
  const C = M.compases, k = C[id] ? id : 'buleria', c = C[k]; let bpm = c.bpm, pára = null; M.marca('danca', `Compás de ${c.nome.toLowerCase()}`, `#danca-compas-${k}`);
  const pos = n => { const a = (n % c.n) / c.n * 2 * Math.PI - Math.PI / 2; return [150 + 108 * Math.cos(a), 150 + 108 * Math.sin(a)]; };
  el.innerHTML = `<div class="chips">${Object.entries(C).map(([x, y]) => `<a href="#danca-compas-${x}" ${x === k ? 'aria-pressed="true"' : ''}>${esc(y.nome)}</a>`).join('')}</div><div class="jog"><div class="palco" style="background:#2c0a17"><svg viewBox="0 0 300 300" role="img" aria-label="Relógio do compás">${Array.from({length: c.n}, (_, i) => { const n = i + 1, [x, y] = pos(n), f = c.forte.includes(n); return `<g data-n="${n}"><circle cx="${x}" cy="${y}" r="${f ? 23 : 15}" fill="${f ? '#c2255c' : '#5d2a3d'}"/><text x="${x}" y="${y + 6}" text-anchor="middle" fill="#fff" font-size="${f ? 19 : 15}" font-weight="700">${n}</text></g>`; }).join('')}<text x="150" y="166" text-anchor="middle" fill="#ffd36b" font-size="52" font-weight="700" data-c></text></svg></div><section><h2>${esc(c.nome)}</h2><p class="dose">Acentos em ${c.forte.join(', ')}</p><p>${esc(c.nota)}</p><ul class="como"><li>Bate palmas só nos acentos; o resto marca com o pé.</li><li>Conta em voz alta até deixares de precisar.</li><li>Depois inverte: palmas nos tempos fracos (contratiempo).</li></ul><label>Velocidade: <b data-b>${bpm}</b> por minuto<input type="range" id="c-bpm" min="60" max="260" value="${bpm}"></label><div class="acoes"><button class="bt cheio" data-go>${ic('tocar')} Começar</button><a class="bt" href="${sp(c.ouvir)}" target="_blank" rel="noopener">Música ${ic('fora')}</a></div></section></div>`;
  excertos(el, 'danca', k);
  const go = $('[data-go]', el), gs = $$('[data-n]', el), parar = () => { pára?.(); pára = null; go.innerHTML = `${ic('tocar')} Começar`; gs.forEach(g => { g.style.opacity = 1; }); $('[data-c]', el).textContent = ''; };
  go.onclick = () => { if (pára) return parar(); go.innerHTML = `${ic('parar')} Parar`; pára = M.som.pulso(() => bpm, (i, t) => { const n = (i + c.de - 1) % c.n + 1; M.som.palma(c.forte.includes(n), t); M.som.quando(t, () => { if (!pára) return; gs.forEach(g => { g.style.opacity = +g.dataset.n === n ? 1 : .42; }); $('[data-c]', el).textContent = n; }); }); };
  $('#c-bpm', el).oninput = e => { bpm = +e.target.value; $('[data-b]', el).textContent = bpm; }; M.aoSair(parar); M.teclas = e => { if (e.key === ' ') { go.click(); return true; } return false; };
}
function bailes(el) {
  const l = M.agenda.eventos().filter(e => e.m === 'danca' && e.d >= M.iso());
  el.innerHTML = `<div class="cartao"><h2>Próximos bailes e aulas</h2>${l.length ? `<ul class="linhas">${l.map(e => `<li><span><b>${esc(e.t)}</b><small>${M.porExtenso(M.deIso(e.d))}${e.i != null ? `, ${M.hora(e.i)}` : ''}${e.l ? ' · ' + esc(e.l) : ''}</small></span>${/^https:/.test(e.u) ? `<a class="bt" href="${esc(e.u)}" target="_blank" rel="noopener">Ver</a>` : ''}</li>`).join('')}</ul>` : `<p>${M.agenda.ligado() ? 'Não há bailes marcados nos calendários que segues.' : 'Liga a Google Agenda no painel para veres aqui os bailes dos calendários que segues.'}</p>`}</div>`;
}
})();
