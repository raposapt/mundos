/* m-casa.js — Cozinha, Cinema, Leitura e Noite. */
(() => {
const M = window.M, {$, $$, esc, ic} = M;
const sp = q => `https://open.spotify.com/search/${encodeURIComponent(q)}`, rec = id => M.receitas.find(r => r.id === id);

/* ---------- cozinha ---------- */
const MENU0 = Object.fromEntries(M.menuSemana.map(([d, r]) => [M.DIAS.find(x => x.startsWith(d)), r])), diaDe = d => M.DIAS[d.getDay()];
const menu = () => ({...MENU0, ...M.le('estado/menu', {})});
const hojeRec = () => rec(menu()[diaDe(new Date())]) || M.receitas[M.nSemana() % M.receitas.length];
/* marmitas: os jantares da semana que rendem para o almoço seguinte ficam em estado/marmitas, por dia da semana, como a ementa */
const rende = d => { const r = rec(menu()[d]); return r?.m && M.le('estado/marmitas', {})[d] ? r : null; };
const marmitaDe = M.marmitaDe = dt => rende(diaDe(M.mais(dt, -1)));   /* o que há na marmita desse dia: o jantar da véspera, ou nada */
const poeMarmita = (d, on) => M.poe('estado/marmitas', {...M.le('estado/marmitas', {}), [d]: on ? 1 : 0});
M.vistas.cozinha = (el, v, id) => {
  if (v === 'receitas') return id && rec(id) ? ficha(el, rec(id)) : listaRec(el);
  if (v === 'batidos') { const b = M.batidos.find(x => x.id === id); return b ? fichaBatido(el, b) : listaBatidos(el); }
  if (v === 'semana') return semanaMenu(el);
  if (v === 'compras') return compras(el);
  const r = hojeRec(), am = M.dia(M.iso(M.mais(new Date(), 1))), hj = diaDe(new Date()), noMenu = rec(menu()[hj]) === r, leva = !!rende(hj), almoco = marmitaDe(new Date()), n = M.cfg('doses', 2);
  M.marca('cozinha', r.nome, '#cozinha-hoje');
  el.innerHTML = `<div class="cartao cor"><p class="nota">Hoje, ${M.DIAS[new Date().getDay()]}</p><h2 style="font-size:30px;margin:2px 0 6px">${esc(r.nome)}</h2><p class="grande" style="margin:0">${r.t} minutos · ${esc(r.estilo)}${r.m ? ' · dá marmita para amanhã' : ''}</p>${almoco ? `<p style="margin:6px 0 0"><b>Almoço de hoje:</b> ${esc(almoco.nome)}, da marmita de ontem.</p>` : ''}<div class="acoes"><a class="bt cheio" href="#cozinha-receitas-${r.id}">Cozinhar ${ic('seta')}</a><a class="bt" href="#cozinha-semana">Mudar</a></div></div>
  <div class="duas"><div class="cartao"><h2>Música enquanto cozinhas</h2><div class="atalhos">${M.playlists.map(([n, q]) => `<span class="atalho"><a href="${sp(q)}" target="_blank" rel="noopener">${esc(n)}</a></span>`).join('')}</div><p class="nota">Abre no Spotify, fora desta página.</p></div>
  <div class="cartao"><h2>Marmita de amanhã</h2>${r.m && noMenu ? `<label class="int"><input type="checkbox" data-leva ${leva ? 'checked' : ''}><i></i>Este jantar é também o almoço de amanhã</label>${leva ? `<p class="nota">Cozinha ${n * 2} doses: ${n} para hoje e ${n} para a marmita. A receita já abre com as quantidades a dobrar. Vale todas as semanas, ${/^[sd].*o$/.test(hj) ? 'ao' : 'à'} ${esc(hj)}.</p>` : ''}` : ''}<label class="int"><input type="checkbox" data-marm ${am.marmita ? 'checked' : ''}><i></i>Já está feita e na caixa</label><p class="nota">${r.m ? noMenu ? 'O menu da semana diz que jantares seguem para a marmita.' : 'Esta receita rende: faz o dobro e fica arrumado.' : 'Esta é para comer na hora. Para amanhã, vê a sopa ou o dahl.'}</p><a class="lig" href="#cozinha-compras">${ic('mais')} Lista de compras</a></div></div>
  ${batidoHoje()}
  <div class="cartao"><h2>Com o que tenho em casa</h2><form class="form"><label>O que há no frigorífico<input name="t" placeholder="meia couve, três ovos, arroz de ontem, um limão" required></label><button class="bt" style="justify-self:start">Sugerir jantar</button></form><div data-r hidden></div></div>`;
  ligaBatido(el);
  $('[data-leva]', el)?.addEventListener('change', e => { poeMarmita(hj, e.target.checked); M.rota(); });
  $('[data-marm]', el).onchange = e => M.mudaDia(x => { x.marmita = e.target.checked; }, M.iso(M.mais(new Date(), 1)));
  $('form', el).onsubmit = e => { e.preventDefault(); const t = M.campos(e.target).t.trim(); M.claude.em($('[data-r]', el), `Tenho isto em casa: ${t}. Sugere UM jantar que se faça em menos de 30 minutos, mediterrânico, italiano ou asiático, só com estes ingredientes mais sal, azeite, alho, cebola e especiarias comuns. Dá o nome, os passos numerados em frases curtas, e no fim uma linha a dizer se dá para levar no dia seguinte. Português europeu, ortografia antiga (acordo de 1945). Se faltar mesmo alguma coisa essencial, diz qual em vez de inventar.`, {nivel: 'default'}); };
};
function listaRec(el) {
  let f = ''; const es = [...new Set(M.receitas.map(r => r.estilo))];
  el.innerHTML = `<div class="chips" data-f><button data-v="" aria-pressed="true">Todas</button>${es.map(x => `<button data-v="${esc(x)}" aria-pressed="false">${esc(x)}</button>`).join('')}<button data-v="m" aria-pressed="false">Dá marmita</button></div><div class="fila" data-l></div>`;
  const pinta = () => { const l = M.receitas.filter(r => !f || (f === 'm' ? r.m : r.estilo === f)); $('[data-l]', el).innerHTML = l.map(r => `<a href="#cozinha-receitas-${r.id}"><b>${esc(r.nome)}</b><small>${r.t} min · ${esc(r.estilo)}${r.m ? ' · marmita' : ''}</small></a>`).join(''); };
  $('[data-f]', el).onclick = e => { const b = e.target.closest('button'); if (!b) return; f = b.dataset.v; $$('[data-f] button', el).forEach(x => x.setAttribute('aria-pressed', x === b)); pinta(); }; pinta();
}
function ficha(el, r) {
  M.marca('cozinha', r.nome, `#cozinha-receitas-${r.id}`);
  const dobra = rec(menu()[diaDe(new Date())]) === r && !!rende(diaDe(new Date()));   /* o jantar de hoje que segue para a marmita abre com o dobro, sem mexer nas doses de sempre */
  let d = M.cfg('doses', 2) * (dobra ? 2 : 1); const q = (s, k) => s.replace(/(\d+(?:[.,]\d+)?)/, (m2, n) => { const x = parseFloat(n.replace(',', '.')) * k / 2; return String(Math.round(x * 100) / 100).replace('.', ','); });
  el.innerHTML = `<div class="cartao cor"><h2 style="font-size:30px;margin:0 0 4px">${esc(r.nome)}</h2><p class="grande" style="margin:0">${r.t} minutos · ${esc(r.estilo)}</p>${dobra ? '<p style="margin:6px 0 0">Quantidades a dobrar: metade para hoje, metade para o almoço de amanhã.</p>' : ''}</div>
  <div class="duas l"><div class="cartao"><h2>Ingredientes</h2><div class="seg" data-d>${[...new Set([2, 4, 6, d])].sort((a, b) => a - b).map(n => `<button data-n="${n}" aria-pressed="${n === d}">${n} doses</button>`).join('')}</div><ul class="linhas" data-i></ul></div>
  <div class="cartao"><h2>Passos</h2><ol class="resp" style="font-size:17px">${r.p.map((p, i) => `<li><label class="int" style="align-items:flex-start"><input type="checkbox"><i></i>${esc(p)}</label></li>`).join('')}</ol>${r.nota ? `<p><b>Nota:</b> ${esc(r.nota)}</p>` : ''}<div class="acoes"><button class="bt" data-t="600">Temporizador 10 min</button><button class="bt" data-t="1200">20 min</button><span data-cr class="cron" style="font-size:28px"></span></div></div></div>
  <div class="acoes"><a class="bt" href="#cozinha-receitas">${ic('esq')} Todas as receitas</a><button class="bt" data-cmp>${ic('mais')} Pôr na lista de compras</button><a class="bt" href="${sp(M.playlists[0][1])}" target="_blank" rel="noopener">Música ${ic('fora')}</a></div>`;
  const ing = () => { $('[data-i]', el).innerHTML = r.i.map(([n, c]) => `<li><span><b>${esc(n)}</b></span><small>${esc(/\d/.test(c) ? q(c, d) : c)}</small></li>`).join(''); }; ing();
  let tm, fim; const cr = $('[data-cr]', el);
  el.onclick = e => { const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.n) { d = +b.dataset.n; if (!dobra) M.poeCfg('doses', d); $$('[data-d] button', el).forEach(x => x.setAttribute('aria-pressed', x === b)); ing(); }
    else if (b.dataset.t) { M.som.ctx(); clearInterval(tm); fim = Date.now() + b.dataset.t * 1000; tm = setInterval(() => { const s = (fim - Date.now()) / 1000; cr.textContent = M.relogio(Math.max(0, s)); if (s <= 0) { clearInterval(tm); M.som.bip(3); M.avisa('Tempo!'); } }, 250); }
    else if ('cmp' in b.dataset) { const l = M.le('estado/compras', []); M.poe('estado/compras', [...l, ...r.i.filter(([n]) => !l.some(x => x.n === n)).map(([n, c]) => ({n, c: /\d/.test(c) ? q(c, d) : c}))]); M.avisa('Ingredientes na lista de compras.', 'Ver', () => M.ir('cozinha-compras')); } };
  M.aoSair(() => clearInterval(tm));
}
/* batidos: o de hoje sai dos que têm toda a fruta na época e pelo menos uma que não há o ano inteiro. Roda com a data, por isso é o mesmo em todos os aparelhos;
   «Outro» guarda a escolha em dias/<data>.batido */
const MESES = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
const ha = (k, m) => { const e = M.epocas[k]; return !Array.isArray(e) || (e[0] <= e[1] ? m >= e[0] && m <= e[1] : m >= e[0] || m <= e[1]); };
const foraDe = (b, m) => b.i.filter(x => !ha(x[2], m)), sazonal = b => b.i.some(x => Array.isArray(M.epocas[x[2]]));
const daEpoca = m => M.batidos.filter(b => sazonal(b) && !foraDe(b, m).length), mesDe = d => d.getMonth() + 1;
const batidoDe = (d = new Date()) => { const l = daEpoca(mesDe(d)), dias = Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5); return M.batidos.find(b => b.id === M.dia(M.iso(d)).batido) || l[dias % l.length]; };
const oQueLeva = b => b.i.map(x => x[0]).join(', ');
const batidoHoje = () => { const b = batidoDe(), m = mesDe(new Date()), f = b.i.filter(x => Array.isArray(M.epocas[x[2]])).map(x => x[0]); return `<div class="cartao"><p class="nota" style="margin:0">Batido de hoje</p><h2 style="margin:2px 0 6px">${esc(b.nome)}</h2><p style="margin:0">${esc(oQueLeva(b))}</p><p class="nota">Da época em ${MESES[m - 1]}: ${esc(f.join(', '))}.</p><div class="acoes"><a class="bt cheio" href="#cozinha-batidos-${b.id}">Fazer ${ic('seta')}</a><button class="bt" data-outro>${ic('repetir')} Outro</button></div></div>`; };
/* a linha da página inicial, que abre logo a receita */
M.batidoPorta = () => { const b = batidoDe(); return `<a class="p-brief" href="#cozinha-batidos-${b.id}"><span>Batido de hoje</span><b>${esc(b.nome)}</b><small>${esc(oQueLeva(b))}</small></a>`; };
const ligaBatido = el => $('[data-outro]', el)?.addEventListener('click', () => { const l = daEpoca(mesDe(new Date())), i = l.indexOf(batidoDe()); M.mudaDia(x => { x.batido = l[(i + 1) % l.length].id; }); M.rota(); });
function listaBatidos(el) {
  const m = mesDe(new Date()), frutas = Object.keys(M.epocas).filter(k => Array.isArray(M.epocas[k]) && ha(k, m)); let f = 'agora';
  el.innerHTML = `${batidoHoje()}<div class="chips" data-f>${[['agora', 'Na época agora'], ['Smoothies', 'Smoothies'], ['Milkshakes', 'Milkshakes'], ['', 'Todos']].map(([k, n]) => `<button data-v="${k}" aria-pressed="${k === f}">${n}</button>`).join('')}</div><div class="fila" data-l></div>
  <div class="cartao"><h2>Na época em ${MESES[m - 1]}</h2><p>${esc(frutas.join(', '))}. Banana da Madeira, ananás dos Açores, cenoura e limão há o ano todo.</p><p class="nota">Datas aproximadas para Portugal: mudam com a região e com o ano.</p></div>`;
  const pinta = () => { $('[data-l]', el).innerHTML = (f === 'agora' ? daEpoca(m) : M.batidos.filter(b => !f || b.g === f)).map(b => { const x = foraDe(b, m); return `<a href="#cozinha-batidos-${b.id}"><b>${esc(b.nome)}</b><small>${esc(oQueLeva(b))}${x.length ? `<br>Fora da época: ${esc(x.map(y => y[0]).join(', '))}` : ''}</small></a>`; }).join(''); };
  $('[data-f]', el).onclick = e => { const b = e.target.closest('button'); if (!b) return; f = b.dataset.v; $$('[data-f] button', el).forEach(x => x.setAttribute('aria-pressed', x === b)); pinta(); }; pinta(); ligaBatido(el);
}
function fichaBatido(el, b) {
  const m = mesDe(new Date()), fora = foraDe(b, m), milk = b.g === 'Milkshakes', liquido = b.i.some(x => /leite|bebida/.test(x[0]));
  const quando = k => { const e = M.epocas[k]; return e === undefined ? '' : e === 0 ? 'todo o ano' : e === 1 ? 'importado' : `${ha(k, m) ? 'na época' : 'fora da época'}, ${MESES[e[0] - 1].toLowerCase()} a ${MESES[e[1] - 1].toLowerCase()}`; };
  M.marca('cozinha', b.nome, `#cozinha-batidos-${b.id}`);
  el.innerHTML = `<div class="cartao cor"><h2 style="font-size:30px;margin:0 0 4px">${esc(b.nome)}</h2><p class="grande" style="margin:0">2 copos · 5 minutos</p></div>
  <div class="duas l"><div class="cartao"><h2>Ingredientes</h2><ul class="linhas">${b.i.map(([n, c, k]) => `<li><span><b>${esc(n)}</b>${quando(k) ? `<small>${esc(quando(k))}</small>` : ''}</span><small>${esc(c)}</small></li>`).join('')}</ul></div>
  <div class="cartao"><h2>Como se faz</h2><p>${esc(b.p || 'Tudo na liquidificadora, até ficar liso.')}</p>${milk || liquido ? '' : '<p>Junta gelo, e água aos poucos até ficar da espessura que quiseres.</p>'}${b.nota ? `<p><b>Nota:</b> ${esc(b.nota)}</p>` : ''}${fora.length ? `<p><b>Fora da época agora:</b> ${esc(fora.map(x => x[0]).join(', '))}. A fruta congelada resolve, e dispensa o gelo.</p>` : ''}</div></div>
  <div class="acoes"><a class="bt" href="#cozinha-batidos">${ic('esq')} Todos os batidos</a><button class="bt" data-cmp>${ic('mais')} Pôr na lista de compras</button></div>`;
  $('[data-cmp]', el).onclick = () => { const l = M.le('estado/compras', []); M.poe('estado/compras', [...l, ...b.i.filter(([n]) => !l.some(x => x.n === n)).map(([n, c]) => ({n, c}))]); M.avisa('Ingredientes na lista de compras.', 'Ver', () => M.ir('cozinha-compras')); };
}
function semanaMenu(el) {
  const m = menu();
  el.innerHTML = `<div class="cartao"><h2>O menu da semana</h2><p class="nota">O que escolheres aqui aparece no «Hoje» do dia respectivo. Liga a marmita nos jantares que queres levar para o almoço do dia seguinte: as doses passam a dobrar.</p><ul class="linhas">${M.DIAS.slice(1).concat(M.DIAS[0]).map(d => { const al = rende(M.DIAS[(M.DIAS.indexOf(d) + 6) % 7]); return `<li><span><b style="text-transform:capitalize">${esc(d.split('-')[0])}</b><small>${al ? `almoço: ${esc(al.nome)}, da marmita` : esc(rec(m[d])?.estilo || 'à escolha')}</small></span><select data-d="${esc(d)}"><option value="">—</option>${M.receitas.map(r => `<option value="${r.id}" ${m[d] === r.id ? 'selected' : ''}>${esc(r.nome)}</option>`).join('')}</select>${rec(m[d])?.m ? `<label class="int" style="flex:none"><input type="checkbox" data-mm="${esc(d)}" ${rende(d) ? 'checked' : ''}><i></i>Marmita</label>` : ''}</li>`; }).join('')}</ul><div class="acoes"><button class="bt" data-auto>${ic('repetir')} Sugerir uma semana</button><a class="bt cheio" href="#cozinha-compras">Lista de compras ${ic('seta')}</a></div></div>`;
  el.onchange = e => { const s = e.target; if (s.dataset.mm) poeMarmita(s.dataset.mm, s.checked); else if (s.dataset.d) M.poe('estado/menu', {...menu(), [s.dataset.d]: s.value}); semanaMenu(el); };
  $('[data-auto]', el).onclick = () => { const l = [...M.receitas].sort(() => Math.random() - .5), n = {}; M.DIAS.forEach((d, i) => { n[d] = l[i % l.length].id; }); M.poe('estado/menu', n); semanaMenu(el); };
}
function compras(el) {
  const l = M.le('estado/compras', []);
  el.innerHTML = `<div class="cartao"><h2>Compras</h2>${l.length ? `<ul class="linhas">${l.map((x, i) => `<li><label class="int"><input type="checkbox" data-i="${i}" ${x.ok ? 'checked' : ''}><i></i><span style="${x.ok ? 'opacity:.5;text-decoration:line-through' : ''}"><b>${esc(x.n)}</b>${x.c ? ` <small>${esc(x.c)}</small>` : ''}</span></label><button class="ic" data-x="${i}" aria-label="Tirar">${ic('x')}</button></li>`).join('')}</ul>` : '<p>A lista está vazia. Abre uma receita e carrega em «Pôr na lista de compras», ou escreve aqui.</p>'}
  <form class="par" style="margin-top:12px"><input name="n" placeholder="Juntar: azeite, pão, iogurtes" aria-label="Juntar à lista"><button class="bt cheio">${ic('mais')}</button></form>
  ${l.length ? `<div class="acoes"><button class="bt" data-copia>${ic('copia')} Copiar lista</button><button class="bt" data-limpa>Tirar as riscadas</button></div>` : ''}</div>
  <div class="cartao"><h2>Base da despensa</h2><p>Com isto em casa, há sempre jantar: massa, arroz, grão e feijão em frasco, atum, tomate pelado, cebola, alho, ovos, azeite, limão, especiarias, e legumes congelados.</p></div>`;
  $('form', el).onsubmit = e => { e.preventDefault(); const n = M.campos(e.target).n.trim(); if (n) M.poe('estado/compras', [...l, ...n.split(',').map(x => ({n: x.trim()})).filter(x => x.n)]); compras(el); };
  el.onchange = e => { const i = e.target.dataset.i; if (i != null) { const n = l.map((x, j) => +i === j ? {...x, ok: e.target.checked} : x); M.poe('estado/compras', n); compras(el); } };
  el.onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.x) { M.poe('estado/compras', l.filter((_, j) => j !== +b.dataset.x)); compras(el); } else if ('limpa' in b.dataset) { M.poe('estado/compras', l.filter(x => !x.ok)); compras(el); } else if ('copia' in b.dataset) M.copia(l.filter(x => !x.ok).map(x => `${x.n}${x.c ? ' — ' + x.c : ''}`).join('\n')); };
}

/* ---------- cinema ---------- */
/* uma série é um filme com serie: 1; as que já estavam na lista reconhecem-se pela nota («série, Vox, 2019»). temp e ep são o último episódio visto, min o minuto de um filme a meio */
const eSerie = f => !!(f.serie ?? /^série\b/i.test(f.nota || '')), notaF = f => [eSerie(f) && !/^série\b/i.test(f.nota || '') ? 'série' : '', f.nota || ''].filter(Boolean).join(', ');
const ondeF = f => eSerie(f) ? f.ep ? `temporada ${f.temp || 1}, episódio ${f.ep}` : 'por começar' : f.min ? `minuto ${f.min}` : '';
const viFilme = f => M.poeItem({id: f.id, tipo: 'filme', visto: M.iso(), vendo: 0});
const aVer = l => l.length ? `<div class="cartao"><h2>A ver</h2><ul class="linhas">${l.map(f => `<li><span><b>${esc(f.nome)}</b><small>${ondeF(f) ? `${f.ep || f.min ? 'ficaste em: ' : ''}${ondeF(f)}` : 'a meio'}</small></span>${eSerie(f) ? `<label class="nt">Temp.<input type="number" min="1" inputmode="numeric" value="${esc(f.temp || 1)}" data-tp="${esc(f.id)}"></label><label class="nt">Ep.<input type="number" min="0" inputmode="numeric" value="${esc(f.ep || 0)}" data-ep="${esc(f.id)}"></label><button class="bt cheio" data-mais1="${esc(f.id)}">Vi mais um</button>` : `<label class="nt">Minuto<input type="number" min="0" inputmode="numeric" value="${esc(f.min || 0)}" data-mi="${esc(f.id)}"></label>`}<button class="bt" data-acabei="${esc(f.id)}">Acabei</button></li>`).join('')}</ul></div>` : '';
M.vistas.cinema = (el, v, id) => {
  if (v === 'lista') return listaFilmes(el); if (v === 'listas') return M.vistaDossiers(el, 'cinema', id);
  if (v === 'ideias') return M.sugestoes.vista(el, 'filme');
  const l = M.itens('filme').filter(f => !f.visto), n = M.dia().filme, f = n ? l.find(x => x.id === n) || l[0] : l[0];
  M.marca('cinema', f ? f.nome : 'A lista', '#cinema-hoje');
  el.innerHTML = f ? `<div class="cartao cor"><p class="nota">Hoje à noite</p><h2 style="font-size:32px;margin:2px 0 6px">${esc(f.nome)}</h2>${notaF(f) ? `<p class="grande" style="margin:0">${esc(notaF(f))}</p>` : ''}<div class="acoes"><button class="bt cheio" data-vi>${ic('certo')} ${eSerie(f) ? 'Acabei a série' : 'Vi este'}</button><button class="bt" data-vendo>${f.vendo ? 'Deixar de ver' : eSerie(f) ? 'Estou a ver' : 'Ficou a meio'}</button><button class="bt" data-outro>${ic('repetir')} Outro</button><a class="bt" href="https://www.justwatch.com/pt/busca?q=${encodeURIComponent(f.nome)}" target="_blank" rel="noopener">Onde dá ${ic('fora')}</a>${verEm(f.nome)}</div></div>
  ${aVer(l.filter(x => x.vendo))}<div class="cartao"><h2>A seguir na lista</h2><ul class="linhas">${l.filter(x => x !== f && !x.vendo).slice(0, 7).map(x => `<li><span><b>${esc(x.nome)}</b><small>${esc(notaF(x))}</small></span><button class="bt" data-h="${esc(x.id)}">Hoje</button></li>`).join('') || '<li class="nota">Nada mais na lista.</li>'}</ul><a class="lig" href="#cinema-lista">Toda a lista ${ic('seta')}</a></div>`
  : `<div class="cartao cor"><h2>A lista está vazia</h2><p>Cola aqui a tua lista de filmes e séries: um por linha. Depois, todas as noites aparece um.</p><a class="bt cheio" href="#cinema-lista">Pôr a minha lista ${ic('seta')}</a></div>`;
  M.sugestoes.tira(el, 'filme');
  el.onclick = e => { const b = e.target.closest('button'); if (!b) return;
    if ('vi' in b.dataset) { viFilme(f); M.mudaDia(x => { delete x.filme; }); M.rota(); }
    else if ('vendo' in b.dataset) { M.poeItem({id: f.id, tipo: 'filme', vendo: f.vendo ? 0 : 1}); M.rota(); }
    else if (b.dataset.mais1) { const x = l.find(y => y.id === b.dataset.mais1); M.poeItem({id: x.id, tipo: 'filme', temp: x.temp || 1, ep: (+x.ep || 0) + 1}); M.rota(); }
    else if (b.dataset.acabei) { const x = l.find(y => y.id === b.dataset.acabei); viFilme(x); M.rota(); M.avisa(`«${x.nome}» passou para os vistos.`, 'Desfazer', () => { M.poeItem({id: x.id, tipo: 'filme', visto: null, vendo: 1}); M.rota(); }); }
    else if ('outro' in b.dataset) { const o = l.filter(x => x.id !== f.id); if (o.length) { M.mudaDia(x => { x.filme = o[Math.floor(Math.random() * o.length)].id; }); M.rota(); } }
    else if (b.dataset.h) { M.mudaDia(x => { x.filme = b.dataset.h; }); M.rota(); } };
  el.onchange = e => { const x = e.target.dataset, v = Math.max(0, parseInt(e.target.value) || 0);
    if (x.tp) M.poeItem({id: x.tp, tipo: 'filme', temp: Math.max(1, v)}); else if (x.ep) M.poeItem({id: x.ep, tipo: 'filme', ep: v}); else if (x.mi) M.poeItem({id: x.mi, tipo: 'filme', min: v}); else return; M.rota(); };
};
/* o Plex ou o Jellyfin da pessoa, se o tiver posto em Ligações */
const verEm = nome => { const x = M.verFilme?.(nome); return x ? `<a class="bt" href="${esc(x.u)}" target="_blank" rel="noopener">${x.n} ${ic('fora')}</a>` : ''; };
const FILTROS = [['', 'Tudo', () => true], ['f', 'Filmes', f => !eSerie(f)], ['s', 'Séries', eSerie], ['v', 'A ver', f => f.vendo]];
function listaFilmes(el, q = '') {
  const l = M.itens('filme'), por = l.filter(f => !f.visto), vis = l.filter(f => f.visto), passa = (FILTROS.find(x => x[0] === q) || FILTROS[0])[2], mostra = por.filter(passa);
  el.innerHTML = `${M.fitaListas('cinema')}<div class="cartao"><h2>Por ver (${por.length})</h2><div class="chips">${FILTROS.map(([k, n, p]) => `<button data-q="${k}" aria-pressed="${k === q}">${n} <small>${por.filter(p).length}</small></button>`).join('')}</div>${mostra.length ? `<ul class="linhas">${mostra.map(f => `<li>${M.capa(f.capa)}<span><b>${esc(f.nome)}</b><small>${esc([notaF(f), f.vendo ? 'a ver' + (ondeF(f) ? ': ' + ondeF(f) : '') : ''].filter(Boolean).join(' · '))}</small></span>${verEm(f.nome)}${f.vendo ? '' : `<button class="bt" data-av="${esc(f.id)}">A ver</button>`}<button class="ic" data-pl="cinema|${esc(f.id)}" title="Pôr numa lista" aria-label="Pôr ${esc(f.nome)} numa lista">${ic('indice')}</button><button class="ic" data-ed="${esc(f.id)}" aria-label="Editar ${esc(f.nome)}">${ic('lapis')}</button><button class="bt" data-v="${esc(f.id)}">Vi</button><button class="ic" data-x="${esc(f.id)}" aria-label="Tirar">${ic('lixo')}</button></li>`).join('')}</ul>` : '<p>Nada aqui.</p>'}</div>
  <div class="cartao"><h2>Juntar filmes ou séries</h2><div data-cat></div><form class="form"><label>Um por linha. Podes colar a tua lista inteira.<textarea name="t" rows="5" placeholder="O Sacrifício, Tarkovski&#10;Drive My Car&#10;A Chegada"></textarea></label><label class="int"><input type="checkbox" name="serie"><i></i>São séries</label><button class="bt cheio" style="justify-self:start">Juntar à lista</button></form></div>
  ${vis.length ? `<div class="cartao"><h2>Já vistos (${vis.length})</h2><ul class="linhas">${vis.slice(-20).reverse().map(f => `<li><span><b>${esc(f.nome)}</b><small>${esc(f.visto)}</small></span><button class="bt" data-r="${esc(f.id)}">Repor</button></li>`).join('')}</ul></div>` : ''}`;
  M.catalogo?.monta($('[data-cat]', el), 'filme', x => { const ja = l.find(f => M.estante.sem(f.nome) === M.estante.sem(x.n)); if (ja) return M.avisa('Já está na lista.'); M.poeItem({tipo: 'filme', nome: x.n, nota: x.s, ordem: M.itens('filme').length, ...(x.capa ? {capa: x.capa} : {}), ...(x.serie ? {serie: 1} : {})}); M.avisa(`«${x.n}» está na lista.`, 'Ver', () => { listaFilmes(el, q); scrollTo(0, 0); }); });
  $('form', el).onsubmit = e => { e.preventDefault(); const c = M.campos(e.target), t = c.t.split('\n').map(x => x.trim()).filter(Boolean); t.forEach((x, i) => { const [nome, ...n] = x.split(/\s*[—–|]\s*|,\s(?=[a-zà-ú])/); M.poeItem({tipo: 'filme', nome: nome.trim(), nota: n.join(', ').trim(), ordem: l.length + i, ...(c.serie ? {serie: 1} : {})}); }); listaFilmes(el, q); M.avisa(`${t.length} juntos à lista.`); };
  el.onclick = e => { const b = e.target.closest('button'); if (!b) return; const d = b.dataset; if (d.q != null) return listaFilmes(el, d.q); if (d.ed) return editaFilme(d.ed, () => listaFilmes(el, q)); if (d.av) M.poeItem({id: d.av, tipo: 'filme', vendo: 1}); else if (d.v) viFilme({id: d.v}); else if (d.r) { const f = M.le('itens/' + d.r); M.poe('itens/' + d.r, {...f, visto: null}); } else if (d.x) M.tiraItem(d.x); else return; listaFilmes(el, q); };
}
function editaFilme(id, volta) {
  const f = M.le('itens/' + id); if (!f) return;
  M.folha('Editar', `<form class="form"><label>Nome<input name="nome" required value="${esc(f.nome)}"></label><label>Nota<input name="nota" value="${esc(f.nota || '')}" placeholder="realizador, ano"></label><label class="int"><input type="checkbox" name="serie" ${eSerie(f) ? 'checked' : ''}><i></i>É uma série</label><button class="bt cheio">Guardar</button></form>`, (x, fecha) => { $('form', x).onsubmit = e => { e.preventDefault(); const c = M.campos(e.target); M.poeItem({id, tipo: 'filme', nome: c.nome.trim(), nota: c.nota.trim(), serie: c.serie ? 1 : 0}); fecha(); volta(); }; });
}
/* ---------- leitura ---------- */
const PRIO = [[1, 'Começar já'], [2, 'A seguir'], [3, 'Um dia']], nomeP = x => PRIO.find(p => p[0] === x.prio)?.[1] || '';
const porLer = () => M.itens('livro').filter(x => !x.fim).sort((a, b) => (a.prio || 9) - (b.prio || 9));   /* dentro da mesma prioridade fica a ordem em que os juntaste */
M.vistas.leitura = (el, v, id) => {
  if (id?.startsWith('ler~') && M.leAnexo) return M.leAnexo(el, id.slice(4), '#leitura-agora');
  if (v === 'fila') return fila(el); if (v === 'listas') return M.vistaDossiers(el, 'leitura', id);
  if (v === 'ideias') return M.sugestoes.vista(el, 'livro');
  if (v === 'ouvir') return audio(el);
  if (v === 'tabela') return tabela(el);
  const l = M.itens('livro'), a = l.find(x => x.lendo) || porLer()[0];
  M.marca('leitura', a ? `${a.nome}${a.pag ? ', p. ' + a.pag : ''}` : 'Escolher livro', '#leitura-agora');
  el.innerHTML = a ? `<div class="cartao cor"><p class="nota">A ler</p><h2 style="font-size:30px;margin:2px 0 4px">${esc(a.nome)}</h2><p>${esc(a.autor || '')}</p>
  <form class="par" style="max-width:420px"><label style="font-weight:600">Página<input name="pag" type="number" min="0" value="${esc(a.pag || '')}" inputmode="numeric"></label><label style="font-weight:600">de<input name="tot" type="number" min="0" value="${esc(a.tot || '')}" inputmode="numeric"></label></form>
  ${a.tot ? `<div class="barra" style="margin-top:12px"><i style="width:${Math.min(100, (a.pag || 0) / a.tot * 100)}%"></i></div><p class="nota">${Math.round((a.pag || 0) / a.tot * 100)}% · faltam ${Math.max(0, a.tot - (a.pag || 0))} páginas</p>` : ''}
  <div class="acoes"><button class="bt cheio" data-mais>+10 páginas</button><button class="bt" data-fim>${ic('certo')} Acabei</button>${M.anexos ? a.arq ? `<a class="bt" href="#leitura-agora-ler~${esc(a.id)}">${ic('folha')} Ler o PDF</a>` : `<button class="bt" data-pdf>${ic('mais')} Juntar o PDF</button>` : ''}</div></div>
  <div class="duas"><div class="cartao"><h2>O que sublinhaste</h2><textarea class="caderno" rows="5" placeholder="Uma frase, uma ideia, uma dúvida">${esc(a.notas || '')}</textarea></div>
  <div class="cartao"><h2>A seguir</h2><ul class="linhas">${porLer().filter(x => x.id !== a.id).slice(0, 5).map(x => `<li><span><b>${esc(x.nome)}</b><small>${esc([x.autor, nomeP(x)].filter(Boolean).join(' · '))}</small></span><button class="bt" data-l="${esc(x.id)}">Começar</button></li>`).join('') || '<li class="nota">Só tens este.</li>'}</ul><a class="lig" href="#leitura-fila">A fila toda ${ic('seta')}</a></div></div>`
  : `<div class="cartao cor"><h2>Ainda não há livros</h2><p>Junta o que estás a ler. Se tens a biblioteca numa folha do Google, podes abri-la no separador «Biblioteca».</p><a class="bt cheio" href="#leitura-fila">Juntar livros ${ic('seta')}</a></div>`;
  M.sugestoes.tira(el, 'livro');
  if (!a) return;
  let t; const fm = $('form', el); fm.oninput = () => { clearTimeout(t); t = setTimeout(() => { const f = M.campos(fm); M.poeItem({id: a.id, tipo: 'livro', pag: +f.pag || 0, tot: +f.tot || 0, lendo: 1}); M.marca('leitura', `${a.nome}, p. ${f.pag}`, '#leitura-agora'); M.rota(); }, 900); };
  let t2; $('textarea', el).oninput = e => { clearTimeout(t2); t2 = setTimeout(() => M.poeItem({id: a.id, tipo: 'livro', notas: e.target.value}), 700); };
  el.onclick = e => { const b = e.target.closest('button'); if (!b) return; if ('pdf' in b.dataset) M.juntaAnexo(a.id, 'livro', null, () => M.rota()); else if ('mais' in b.dataset) { M.poeItem({id: a.id, tipo: 'livro', pag: (+a.pag || 0) + 10, lendo: 1}); M.rota(); } else if ('fim' in b.dataset) { M.poeItem({id: a.id, tipo: 'livro', fim: M.iso(), lendo: 0}); M.rota(); } else if (b.dataset.l) { M.itens('livro').forEach(x => x.lendo && M.poeItem({id: x.id, tipo: 'livro', lendo: 0})); M.poeItem({id: b.dataset.l, tipo: 'livro', lendo: 1}); M.rota(); } };
};
let semAberto = null;
function fila(el) {
  const l = M.itens('livro'), por = porLer(), fim = l.filter(x => x.fim), comP = por.some(x => x.prio);
  const linha = x => `<li>${M.capa(x.capa)}<span><b>${esc(x.nome)}</b><small>${esc(x.autor || '')}${x.pag ? ` · p. ${x.pag}` : ''}${x.audio ? ' · audiolivro' : ''}</small></span><select data-p="${esc(x.id)}" aria-label="Prioridade de ${esc(x.nome)}"><option value="0">Sem prioridade</option>${PRIO.map(([k, n]) => `<option value="${k}" ${x.prio === k ? 'selected' : ''}>${n}</option>`).join('')}</select><button class="bt" data-l="${esc(x.id)}">${x.lendo ? 'A ler' : 'Começar'}</button><button class="ic" data-pl="leitura|${esc(x.id)}" title="Pôr numa lista" aria-label="Pôr ${esc(x.nome)} numa lista">${ic('indice')}</button><button class="ic" data-x="${esc(x.id)}" aria-label="Tirar">${ic('lixo')}</button></li>`;
  const sem = por.filter(x => !nomeP(x));
  el.innerHTML = `${M.fitaListas('leitura')}<div class="cartao"><h2>A ler e por ler</h2>${por.length ? PRIO.map(([k, n]) => { const g = por.filter(x => x.prio === k); return g.length ? `<h3 class="e-h">${n}</h3><ul class="linhas">${g.map(linha).join('')}</ul>` : ''; }).join('') + (sem.length ? `<details data-sem ${semAberto ?? !comP ? 'open' : ''}><summary>Sem prioridade (${sem.length})</summary><ul class="linhas">${sem.map(linha).join('')}</ul></details>` : '') : '<p>Nada na fila.</p>'}
  <div data-cat style="margin-top:14px"></div><form class="form" style="margin-top:12px"><div class="par"><label>Livro<input name="nome" required></label><label>Autor<input name="autor"></label><label>Prioridade<select name="prio"><option value="0">Sem prioridade</option>${PRIO.map(([k, n]) => `<option value="${k}">${n}</option>`).join('')}</select></label></div><label class="int"><input type="checkbox" name="audio"><i></i>É audiolivro</label><button class="bt" style="justify-self:start">${ic('mais')} Juntar</button></form></div>
  ${fim.length ? `<div class="cartao"><h2>Lidos este ano</h2><ul class="linhas">${fim.slice(-20).reverse().map(x => `<li><span><b>${esc(x.nome)}</b><small>${esc(x.fim)}</small></span></li>`).join('')}</ul></div>` : ''}`;
  $('form', el).onsubmit = e => { e.preventDefault(); const f = M.campos(e.target); M.poeItem({tipo: 'livro', nome: f.nome.trim(), autor: f.autor.trim(), audio: f.audio ? 1 : 0, prio: +f.prio || 0, ordem: l.length}); fila(el); };
  M.catalogo?.monta($('[data-cat]', el), 'livro', x => { if (l.some(y => M.estante.sem(y.nome) === M.estante.sem(x.n))) return M.avisa('Já está nos teus livros.'); M.poeItem({tipo: 'livro', nome: x.n, autor: x.s, prio: 0, ordem: M.itens('livro').length, ...(x.capa ? {capa: x.capa} : {})}); M.avisa(`«${x.n}» está na fila.`, 'Ver', () => fila(el)); });
  $('[data-sem]', el)?.addEventListener('toggle', e => { semAberto = e.target.open; });
  el.onchange = e => { const s = e.target.closest('[data-p]'); if (s) { M.poeItem({id: s.dataset.p, tipo: 'livro', prio: +s.value}); fila(el); } };
  el.onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.l) { l.forEach(x => x.lendo && M.poeItem({id: x.id, tipo: 'livro', lendo: 0})); M.poeItem({id: b.dataset.l, tipo: 'livro', lendo: 1}); M.ir('leitura-agora'); } else if (b.dataset.x) { M.tiraItem(b.dataset.x); fila(el); } };
}
function audio(el) {
  const l = M.itens('livro').filter(x => x.audio || x.ouvindo), a = l.find(x => x.ouvindo) || l[0];
  el.innerHTML = `<div class="cartao cor"><h2>Audiolivro</h2>${a ? `<p class="grande" style="margin:0"><b>${esc(a.nome)}</b>${a.min ? `<br>ficaste em ${M.duracao(a.min)}` : ''}</p>` : '<p>Marca um livro como audiolivro na fila.</p>'}
  ${a ? `<form class="par" style="max-width:380px;margin-top:12px"><label style="font-weight:600">Minuto<input name="min" type="number" min="0" value="${esc(a.min || '')}" inputmode="numeric"></label><button class="bt cheio">Guardar</button></form>` : ''}</div>
  <div class="cartao"><h2>Ficheiro no computador</h2><p>Escolhe o ficheiro de áudio e ele toca aqui, a começar onde ficaste. O ficheiro não sai do teu computador e tens de o escolher outra vez de cada vez que abres a página.</p><input type="file" accept="audio/*" data-f><audio controls style="width:100%;margin-top:12px" data-a hidden></audio></div>
  <div class="cartao"><h2>Onde ouvir</h2>${M.barraLigacoes('leitura')}</div>`;
  const au = $('[data-a]', el);
  $('[data-f]', el).onchange = e => { const f = e.target.files[0]; if (!f) return; const u = URL.createObjectURL(f); au.src = u; au.hidden = false; au.currentTime = (a?.min || 0) * 60; au.play().catch(() => {}); M.aoSair(() => { au.pause(); URL.revokeObjectURL(u); }); };
  au.ontimeupdate = () => { if (!a || au.currentTime % 30 > .5) return; M.poeItem({id: a.id, tipo: 'livro', min: Math.round(au.currentTime / 60), ouvindo: 1}); M.marca('leitura', `${a.nome}, ${M.duracao(au.currentTime / 60)}`, '#leitura-ouvir'); };
  const fm = $('form', el); if (fm) fm.onsubmit = e => { e.preventDefault(); M.poeItem({id: a.id, tipo: 'livro', min: +M.campos(fm).min || 0, ouvindo: 1}); M.avisa('Guardado.'); };
}
function tabela(el) {
  const u = M.ligacoes('leitura').find(x => /docs\.google|claude\.ai\/.*artifact/.test(x.u));
  el.innerHTML = `<div class="cartao"><h2>A tua biblioteca</h2>${u ? `<p>Abre a folha onde tens os livros, as prioridades e os temas.</p><div class="embute" data-e></div>` : `<p>Se tens a biblioteca numa folha do Google ou num artefacto do Claude, junta aqui a ligação: fica embebida nesta página.</p>${M.barraLigacoes('leitura')}`}</div>`;
  if (u) M.embute($('[data-e]', el), u.u, u.n, '70vh');
}

/* ---------- noite ---------- */
M.vistas.noite = (el, v) => {
  if (v === 'som') return sons(el);
  if (v === 'respirar') return respira(el);
  const am = M.iso(M.mais(new Date(), 1)), bl = M.agenda.doDia(am).filter(b => !b.cal || b.i < 900), d = M.dia(am), mundos = [...new Set(bl.map(b => b.m).filter(Boolean))];
  const leva = [['marmita', 'Marmita feita e no frigorífico' + (M.marmitaDe(M.mais(new Date(), 1)) ? ': ' + M.marmitaDe(M.mais(new Date(), 1)).nome : ''), mundos.includes('cozinha') || true], ['saco', 'Saco pronto' + (mundos.includes('jiujitsu') ? ': quimono' : mundos.includes('tenis') ? ': raquete e ténis' : ''), mundos.some(m => ['jiujitsu', 'tenis', 'danca'].includes(m))], ['part', 'Partituras ou tablet', mundos.includes('coro') || mundos.includes('instrumentos')], ['escola', 'Portátil e material das aulas', mundos.includes('ensino')], ['agua', 'Garrafa de água cheia', true]].filter(x => x[2]);
  M.marca('noite', 'Preparar amanhã', '#noite-amanha');
  el.innerHTML = `<div class="cartao cor"><h2>Amanhã, ${M.DIAS[M.mais(new Date(), 1).getDay()]}</h2>${bl.length ? `<ol class="linhas">${bl.slice(0, 7).map(b => `<li><span><b>${esc(b.t)}</b><small>${M.hora(b.i)} · ${esc(M.mundo(b.m)?.nome || b.cal || '')}</small></span></li>`).join('')}</ol>` : '<p>Nada marcado. Dorme descansado.</p>'}</div>
  <div class="duas"><div class="cartao"><h2>Mochila de amanhã</h2><ul class="linhas">${leva.map(([k, t]) => `<li><label class="int"><input type="checkbox" data-k="${k}" ${d.mochila?.[k] ? 'checked' : ''}><i></i>${esc(t)}</label></li>`).join('')}</ul></div>
  <div class="cartao"><h2>Antes de deitar</h2><ul class="linhas"><li><a href="#rosto-noite"><b>Rotina da noite</b><small>pescoço, cara, couro cabeludo, dentes</small></a></li><li><a href="#leitura-agora"><b>Ler</b><small>${esc(M.pos('leitura')?.t || 'onde ficaste')}</small></a></li><li><a href="#noite-respirar"><b>Respirar</b><small>três minutos deitado</small></a></li><li><a href="#noite-som"><b>Som para dormir</b><small>ondas, chuva, vento</small></a></li></ul></div></div>
  <div class="cartao"><h2>A horas de dormir</h2><p>Se te levantas às ${M.hora(M.cfg('acordar', 420))}, para dormires ${M.cfg('sono', 8)} horas tens de estar na cama às <b>${M.hora(M.cfg('acordar', 420) - M.cfg('sono', 8) * 60 - 15)}</b>.</p><div class="par" style="max-width:420px"><label style="font-weight:600">Acordas às<input type="time" value="${M.hora(M.cfg('acordar', 420))}" data-ac></label><label style="font-weight:600">Horas de sono<input type="number" min="5" max="10" step="0.5" value="${M.cfg('sono', 8)}" data-so></label></div></div>`;
  el.onchange = e => { const t = e.target; if (t.dataset.k) M.mudaDia(x => { (x.mochila = x.mochila || {})[t.dataset.k] = t.checked; }, am); else if ('ac' in t.dataset) { M.poeCfg('acordar', M.min(t.value)); M.rota(); } else if ('so' in t.dataset) { M.poeCfg('sono', +t.value); M.rota(); } };
};
function sons(el) {
  let f = null, tipo = null, t0 = null;
  el.innerHTML = `<div class="cartao cor"><h2>Som para dormir</h2><p>Gerado aqui, sem ficheiros e sem internet. Deixa o telemóvel a carregar e o ecrã ligado, ou usa uma coluna.</p></div>
  <div class="tres">${M.sonsNoite.map(([k, n, s]) => `<button class="cartao atalho-g" data-s="${k}">${ic('som')}<b>${esc(n)}</b><small>${esc(s)}</small></button>`).join('')}</div>
  <div class="cartao"><h2>Desligar sozinho</h2><div class="seg" data-m>${[20, 45, 90, 0].map(n => `<button data-n="${n}" aria-pressed="${n === 45}">${n ? n + ' min' : 'Nunca'}</button>`).join('')}</div><label style="display:block;margin-top:14px;font-weight:600">Volume<input type="range" min="5" max="100" value="45" data-v></label><p class="nota" data-e>Nada a tocar.</p></div>`;
  let mins = 45, vol = .45, tmr;
  const para = () => { f?.para(); f = null; tipo = null; clearTimeout(tmr); $('[data-e]', el).textContent = 'Nada a tocar.'; $$('[data-s]', el).forEach(b => b.classList.remove('on')); };
  el.onclick = e => { const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.s) { const k = b.dataset.s; if (tipo === k) return para(); para(); tipo = k; f = M.som.fundo(k, vol); t0 = Date.now(); b.classList.add('on'); $('[data-e]', el).textContent = mins ? `A tocar. Desliga-se daqui a ${mins} minutos.` : 'A tocar.'; if (mins) tmr = setTimeout(() => { f?.para(8); setTimeout(para, 8200); }, mins * 6e4); }
    else if (b.dataset.n) { mins = +b.dataset.n; $$('[data-m] button', el).forEach(x => x.setAttribute('aria-pressed', x === b)); if (f) { clearTimeout(tmr); if (mins) tmr = setTimeout(() => { f?.para(8); setTimeout(para, 8200); }, mins * 6e4 - (Date.now() - t0)); $('[data-e]', el).textContent = mins ? `A tocar. Desliga-se daqui a ${mins} minutos.` : 'A tocar.'; } } };
  $('[data-v]', el).oninput = e => { vol = e.target.value / 100; f?.volume(vol); };
  M.aoSair(para);
}
function respira(el) {
  const R = M.respirar; let k = R[0], correr = false, pr = null;
  el.innerHTML = `<div class="chips">${R.map(([id, n]) => `<button data-k="${id}" aria-pressed="${id === k[0]}">${esc(n)}</button>`).join('')}</div>
  <div class="jog"><div class="palco" style="background:var(--c);display:grid;place-items:center"><svg viewBox="0 0 200 200" role="img" aria-label="Guia de respiração"><circle cx="100" cy="100" r="78" fill="none" stroke="rgba(255,255,255,.25)" stroke-width="2"/><circle cx="100" cy="100" r="30" fill="#fff" opacity=".9" data-b style="transition:r .9s linear"/><text x="100" y="178" text-anchor="middle" fill="#fff" font-size="19" font-weight="600" data-t></text></svg></div>
  <section><h2 data-n>${esc(k[1])}</h2><p class="grande" data-s>${esc(k[2])}</p><div class="acoes"><button class="bt cheio" data-go>${ic('tocar')} Começar</button></div><p class="nota">Deitado de costas, uma mão na barriga. Pelo nariz, se puder ser. Se te sentires tonto, volta ao normal.</p></section></div>`;
  const bo = $('[data-b]', el), tx = $('[data-t]', el), go = $('[data-go]', el), nomes = ['Inspira', 'Segura', 'Expira', 'Segura'];
  const para = () => { correr = false; clearTimeout(pr); bo.setAttribute('r', 30); bo.style.transitionDuration = '.9s'; tx.textContent = ''; go.innerHTML = `${ic('tocar')} Começar`; };
  const ciclo = (i = 0) => { if (!correr) return; const d = k[3][i % 4]; if (!d) return ciclo(i + 1); const f = i % 4; tx.textContent = `${nomes[f]} ${d}`; bo.style.transitionDuration = d + 's'; bo.setAttribute('r', f === 0 ? 78 : f === 2 ? 30 : bo.getAttribute('r')); if (M.cfg('sons', true)) M.som.tom(f === 0 ? 420 : f === 2 ? 320 : 370, .12, {v: .12}); pr = setTimeout(() => ciclo(i + 1), d * 1000); };
  go.onclick = () => { M.som.ctx(); if (correr) return para(); correr = true; go.innerHTML = `${ic('parar')} Parar`; ciclo(0); };
  $('.chips', el).onclick = e => { const b = e.target.closest('button'); if (!b) return; para(); k = R.find(x => x[0] === b.dataset.k); $$('.chips button', el).forEach(x => x.setAttribute('aria-pressed', x === b)); $('[data-n]', el).textContent = k[1]; $('[data-s]', el).textContent = k[2]; };
  M.aoSair(para); M.teclas = e => { if (e.key === ' ') { go.click(); return true; } return false; };
}
})();
