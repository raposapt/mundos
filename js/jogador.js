/* jogador.js — conduz uma sequência: boneco, instruções, cronómetro, descanso, troca de lado. Retoma onde paraste. */
(() => {
const M = window.M, {$, $$, esc, ic} = M;
M.ex = {}; M.sessoes = {};
const segs = p => (p.s ? p.s * (p.lados ? 2 : 1) : (parseInt(p.r) || 10) * 3.4 * (p.lados ? 2 : 1)) * (p.series || 1) + ((p.series || 1) - 1) * (p.desc ?? 60) + 8;
M.minutos = S => Math.round(S.passos.reduce((a, p) => a + segs({...M.ex[p.ex], ...p}), 0) / 60);
M.dose = p => `${p.series > 1 ? p.series + ' × ' : ''}${p.s ? (p.s >= 60 ? M.duracao(p.s / 60) : p.s + ' s') : p.r + ' repetições'}${p.lados ? ' de cada lado' : ''}`;
M.miniEx = (svg, x) => x.rosto ? M.rosto.mini(svg, M.rostos[x.rosto]) : x.anim ? M.boneco.mini(svg, M.anim[x.anim]) : null;
M.palcoEx = (cx, x) => x.rosto ? M.rosto.palco(cx, M.rostos[x.rosto], {nome: x.nome}) : M.boneco.palco(cx, M.anim[x.anim], {nome: x.nome});
M.sessaoFeita = (id, d = M.iso()) => !!M.dia(d).sess?.[id];

M.jogador = (el, S) => {
  const P = S.passos.map(p => ({...M.ex[p.ex], ...p, id: p.ex})), G = 'estado/sessoes', g = M.le(G, {})[S.id];
  let i = g && Date.now() - g.ts < 6e7 && g.i < P.length ? g.i : 0, serie = i && g?.i === i ? g.serie || 1 : 1, lado = 0, fase = 'parado', resta = 0, T = 0, fimEm = 0, tm = null, palco = null, noFim = null;
  el.innerHTML = `<div class="jog"><div data-palco></div><section aria-live="polite"><p class="nota" data-onde></p><h2 data-nome></h2><p class="dose" data-dose></p><ul class="como" data-como></ul><div data-cx><div class="cron"><span data-t></span><small data-l></small></div><div class="barra"><i></i></div></div><div class="acoes"><button class="bt cheio" data-go></button><button class="bt" data-ant aria-label="Exercício anterior">${ic('esq')}</button><button class="bt" data-seg>Saltar</button></div><p class="nota" data-nota style="margin-top:10px"></p></section></div><section><h3 style="margin:6px 0 10px">${esc(S.nome)}: ${P.length} passos, cerca de ${M.minutos(S)} min</h3><div class="fila"></div></section>`;
  const q = n => $(`[data-${n}]`, el), fila = $('.fila', el);
  fila.innerHTML = P.map((p, j) => `<button data-j="${j}"><svg aria-hidden="true"></svg><b>${esc(p.nome)}</b><small>${M.dose(p)}</small></button>`).join('');
  $$('.fila button', el).forEach((b, j) => { M.miniEx($('svg', b), P[j]); b.onclick = () => vai(j); });
  const guarda = () => { M.poe(G, {...M.le(G, {}), [S.id]: {i, serie, ts: Date.now()}}); M.marca(S.mundo, `${S.nome}: ${P[i].nome}${P[i].series > 1 ? `, série ${serie}` : ''}`, S.hash); };
  const pinta = () => {
    const p = P[i], d = fase === 'descanso', a = P[i + 1];
    q('onde').textContent = `${i + 1} de ${P.length}${p.series > 1 ? ` · série ${serie} de ${p.series}` : ''}${p.lados ? ` · ${lado ? 'lado esquerdo' : 'lado direito'}` : ''}`;
    q('nome').textContent = p.nome; q('dose').textContent = M.dose(p); q('como').innerHTML = (p.como || []).map(c => `<li>${esc(c)}</li>`).join('');
    q('nota').textContent = d ? `A seguir: ${noFim === 'mesmo' ? `${p.nome}, série ${serie}` : a?.nome || 'fim'}` : p.erro ? `Atenção: ${p.erro}` : '';
    q('cx').className = d ? 'descanso' : ''; q('go').textContent = fase === 'parado' ? (p.s ? (T && resta < T ? 'Continuar' : 'Começar') : 'Série feita') : d ? 'Saltar descanso' : 'Pausa';
    q('ant').disabled = !i; if (fase === 'parado' && !(T && resta < T)) { q('t').textContent = p.s ? M.relogio(p.s) : p.r; q('l').textContent = p.s ? '' : 'repetições'; $('.barra i', el).style.width = 0; }
    $$('.fila button', el).forEach((b, j) => { b.setAttribute('aria-current', j === i); b.classList.toggle('ok', j < i); });
  };
  const mostra = () => { palco?.fim(); q('palco').innerHTML = ''; palco = M.palcoEx(q('palco'), P[i]); $('.palco svg', el).style.transform = lado ? 'scaleX(-1)' : ''; };
  const tique = () => { resta = Math.max(0, (fimEm - performance.now()) / 1000); q('t').textContent = M.relogio(Math.ceil(resta)); q('l').textContent = fase === 'descanso' ? (noFim === 'lado' ? 'trocar de lado' : 'descanso') : ''; $('.barra i', el).style.width = (1 - resta / T) * 100 + '%'; if (resta <= 0) { para(); const f = noFim; fase === 'descanso' ? depois(f) : acabou(); } };
  const para = () => { clearInterval(tm); tm = null; };
  const conta = (s, f) => { para(); fase = f; T = s; resta = s; fimEm = performance.now() + s * 1000; tm = setInterval(tique, 200); pinta(); tique(); };
  /* depois do descanso: outro lado, outra série ou exercício seguinte */
  const depois = f => { const p = P[i]; if (f === 'prox') { i++; serie = 1; lado = 0; T = 0; if (i >= P.length) return fim(); mostra(); guarda(); } else if (f === 'lado') { lado = 1; mostra(); } T = 0; fase = 'parado'; pinta(); const n = P[i]; M.som.bip(1); if (M.cfg('voz', false)) M.voz.diz(f === 'lado' ? 'Outro lado' : n.nome); if (n.s) conta(n.s, 'trabalho'); };
  const acabou = () => {
    const p = P[i]; M.som.bip(2); T = 0;
    if (p.lados && !lado) { noFim = 'lado'; return conta(6, 'descanso'); }
    lado = 0; if (serie < (p.series || 1)) { serie++; noFim = 'mesmo'; guarda(); mostra(); return conta(p.desc ?? 60, 'descanso'); }
    noFim = 'prox'; if (i + 1 >= P.length) return fim(); conta(p.desc && p.series > 1 ? p.desc : 8, 'descanso');
  };
  const fim = () => { para(); M.som.bip(3); const h = {...M.le(G, {})}; delete h[S.id]; M.poe(G, h); M.mudaDia(x => { (x.sess = x.sess || {})[S.id] = Date.now(); }); M.marca(S.mundo, `${S.nome}: feito`, `#${S.mundo}`); palco?.fim();
    el.innerHTML = `<div class="cartao cor"><h2>${esc(S.nome)}: feito</h2><p>${esc(S.fim || 'Bebe água e segue.')}</p><div class="acoes"><button class="bt cheio" data-s>Seguir na agenda ${ic('seta')}</button><button class="bt" data-r>Repetir</button></div></div>`; $('[data-s]', el).onclick = M.agenda.seguir; $('[data-r]', el).onclick = () => M.jogador(el, S); };
  const vai = j => { para(); i = Math.min(Math.max(j, 0), P.length - 1); serie = 1; lado = 0; T = 0; fase = 'parado'; mostra(); pinta(); guarda(); };
  const go = () => { M.som.ctx(); const p = P[i]; if (fase === 'descanso') { para(); return depois(noFim); } if (fase === 'trabalho') { para(); fase = 'parado'; return pinta(); } if (p.s) { const r = T && resta < T && resta > 0 ? resta : p.s, t0 = p.s; conta(r, 'trabalho'); T = t0; } else acabou(); };
  q('go').onclick = go; q('ant').onclick = () => vai(i - 1); q('seg').onclick = () => { if (i + 1 >= P.length) fim(); else vai(i + 1); };
  M.teclas = e => { if (!$('.jog', el)) return false; if (e.key === ' ' && !e.target.closest('button,a')) { go(); return true; } if (e.key === 'ArrowRight') { q('seg').click(); return true; } if (e.key === 'ArrowLeft') { if (i) vai(i - 1); return true; } return false; };
  M.aoSair(() => { para(); palco?.fim(); });
  mostra(); pinta(); if (i) guarda();
};
/* cartões das sequências de um mundo */
M.cartoesSessao = (el, ids) => { el.innerHTML = `<div class="sessoes">${ids.map(id => { const S = M.sessoes[id], g = M.le('estado/sessoes', {})[id]; return `<a href="${S.hash}"><svg aria-hidden="true" data-s="${id}"></svg><div><b>${esc(S.nome)}</b><small>${M.minutos(S)} min · ${S.passos.length} passos${M.sessaoFeita(id) ? ' · feito hoje' : g && Date.now() - g.ts < 6e7 ? ` · continuar no ${g.i + 1}` : ''}</small><p class="nota" style="margin:5px 0 0">${esc(S.sub || '')}</p></div></a>`; }).join('')}</div>`; $$('svg[data-s]', el).forEach(s => { const S = M.sessoes[s.dataset.s]; M.miniEx(s, M.ex[S.capa || S.passos[Math.min(3, S.passos.length - 1)].ex]); }); };
/* ficha de um exercício ou técnica */
M.fichaEx = (el, x, extra = '') => { el.innerHTML = `<div class="jog"><div data-p></div><section><h2>${esc(x.nome)}</h2>${x.dose ? `<p class="dose">${esc(x.dose)}</p>` : ''}<ul class="como">${(x.como || []).map(c => `<li>${esc(c)}</li>`).join('')}</ul>${x.erro ? `<p><b>Erro comum:</b> ${esc(x.erro)}</p>` : ''}${x.facil ? `<p><b>Mais fácil:</b> ${esc(x.facil)}</p>` : ''}${x.dificil ? `<p><b>Mais difícil:</b> ${esc(x.dificil)}</p>` : ''}${extra}</section></div>`; const p = (x.anim || x.rosto) ? M.palcoEx($('[data-p]', el), x) : null; if (p) M.aoSair(() => p.fim()); return p; };
})();
