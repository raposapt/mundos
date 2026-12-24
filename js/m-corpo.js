/* m-corpo.js — Corpo e Rosto. */
(() => {
const M = window.M, {$, $$, esc, ic} = M;
const AVISO = '<p class="nota">Esforço sim, dor não. Se a dor descer para um braço ou uma perna, ou se houver formigueiro ou tonturas, pára.</p>';
M.vistas.corpo = (el, v, id) => {
  if (v === 'seq') { if (M.sessoes[id]?.mundo === 'corpo') { el.innerHTML = '<div data-j></div>'; M.jogador(el.firstChild, M.sessoes[id]); el.insertAdjacentHTML('beforeend', AVISO); return; }
    el.innerHTML = `<div data-c></div>${AVISO}`; M.cartoesSessao($('[data-c]', el), ['manha', 'forcaa', 'forcab', 'ioga', 'pilates', 'flex', 'aquecer', 'pausa']); return; }
  if (v === 'bib') { if (M.ex[id]) { el.innerHTML = `<div data-f></div><a class="lig" href="#corpo-bib">${ic('esq')} Todos os exercícios</a>`; M.fichaEx($('[data-f]', el), M.ex[id]); return; } return biblioteca(el, x => !x.rosto, 'corpo-bib', ['força', 'centro', 'ioga', 'pilates', 'alongar', 'mobilidade', 'aquecer']); }
  registo(el);
};
function biblioteca(el, f, base, tipos) {
  const l = Object.entries(M.ex).filter(([, x]) => f(x)); let t = '';
  el.innerHTML = `<div class="chips" role="group" aria-label="Tipo"><button aria-pressed="true" data-t="">Todos</button>${tipos.map(x => `<button aria-pressed="false" data-t="${x}">${x[0].toUpperCase() + x.slice(1)}</button>`).join('')}</div><div class="fila"></div>`;
  const pinta = () => { const d = l.filter(([, x]) => !t || x.tipo === t); $('.fila', el).innerHTML = d.map(([id, x]) => `<a href="#${base}-${id}"><svg aria-hidden="true"></svg><b>${esc(x.nome)}</b><small>${x.tipo}</small></a>`).join(''); $$('.fila svg', el).forEach((s, i) => M.miniEx(s, d[i][1])); };
  $('.chips', el).onclick = e => { const b = e.target.closest('button'); if (!b) return; t = b.dataset.t; $$('.chips button', el).forEach(x => x.setAttribute('aria-pressed', x === b)); pinta(); }; pinta();
}
function registo(el) {
  const hoje = new Date(), seg = M.mais(hoje, 1 - M.diaSem(hoje)); let forca = 0, aer = 0; const dias = [];
  for (let n = 0; n < 7; n++) { const d = M.iso(M.mais(seg, n)); if (d > M.iso()) break; const x = M.dia(d); if (x.sess?.forcaa) forca++; if (x.sess?.forcab) forca++; for (const b of M.agenda.doDia(d)) if (b.feito && ['tenis', 'jiujitsu', 'danca'].includes(b.m)) aer += b.f - b.i; }
  for (let n = 0; n < 21; n++) { const d = M.mais(hoje, -n), x = M.dia(M.iso(d)), s = Object.keys(x.sess || {}).map(k => M.sessoes[k]).filter(s => s?.mundo === 'corpo').map(s => s.nome); if (s.length) dias.push([d, s]); }
  el.innerHTML = `<div class="duas"><div class="cartao"><h2>Força esta semana</h2><p class="grande"><b>${forca} de 2</b> sessões</p><div class="barra" style="background:var(--line)"><i style="width:${Math.min(forca / 2, 1) * 100}%"></i></div></div><div class="cartao"><h2>Aeróbio esta semana</h2><p class="grande"><b>${aer} min</b> de ténis, bola, jiu-jitsu e dança</p><div class="barra" style="background:var(--line)"><i style="width:${Math.min(aer / 150, 1) * 100}%"></i></div></div></div><p class="nota">As metas são as da OMS para adultos: 150 a 300 minutos de actividade moderada e força em pelo menos dois dias por semana. Contam os blocos que marcares como feitos.</p><div class="cartao"><h2>Últimas três semanas</h2>${dias.length ? `<ul class="linhas">${dias.map(([d, s]) => `<li><span><b>${s.map(esc).join(', ')}</b><small>${M.porExtenso(d)}</small></span></li>`).join('')}</ul>` : '<p>Ainda não há sequências registadas. A primeira que acabares aparece aqui.</p>'}</div>`;
}
M.vistas.rosto = (el, v, id) => {
  const s = {manha: 'rmanha', noite: 'rnoite'}[v];
  if (s) { el.innerHTML = '<div data-j></div>'; M.jogador(el.firstChild, M.sessoes[s]); return; }
  if (id === 'rcara') { el.innerHTML = '<div data-j></div>'; M.jogador(el.firstChild, M.sessoes.rcara); return; }
  if (M.ex[id]) { el.innerHTML = `<div data-f></div><a class="lig" href="#rosto-ex">${ic('esq')} Todos os exercícios</a>`; M.fichaEx($('[data-f]', el), M.ex[id]); return; }
  el.innerHTML = `<a class="bt cheio" style="justify-self:start" href="#rosto-ex-rcara">${ic('tocar')} Os oito exercícios da cara, seguidos</a><div data-b class="pilha"></div><details class="cartao"><summary>Isto funciona? O que dizem os estudos</summary><p>Exercícios faciais: um ensaio-piloto de 2018 (Alam e colegas, <a href="https://pmc.ncbi.nlm.nih.gov/articles/PMC5885810/" target="_blank" rel="noopener">JAMA Dermatology</a>) viu bochechas um pouco mais cheias após 20 semanas a 30 minutos por dia. Só 16 mulheres acabaram e não havia grupo de controlo.</p><p>Massagem do couro cabeludo: um estudo de 2016 (Koyama e colegas, <a href="https://pubmed.ncbi.nlm.nih.gov/26904154/" target="_blank" rel="noopener">Eplasty</a>) mediu fios cerca de 8% mais grossos com 4 minutos por dia durante 24 semanas, em nove homens. Não mostrou mais cabelo.</p><p>Resumindo: faz-se porque sabe bem e relaxa a mandíbula. Protector solar, sono e não fumar têm provas muito mais fortes.</p></details>`;
  biblioteca($('[data-b]', el), x => x.rosto, 'rosto-ex', ['cara', 'massagem', 'higiene']);
};
M.biblioteca = biblioteca;
})();
