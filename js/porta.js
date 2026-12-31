/* porta.js — a agenda da página inicial: o mesmo quadro mostra o dia, a semana, o mês ou o ano, e passa de um ao outro com um zoom.
   O dia de hoje é desenhado por painel.js, que traz os botões; os outros dias e as outras vistas são daqui. */
(() => {
const M = window.M, A = M.agenda, {$, $$, esc, ic} = M;
const VS = [['dia', 'Dia'], ['semana', 'Semana'], ['mes', 'Mês'], ['ano', 'Ano']], NM = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'], ordem = v => VS.findIndex(x => x[0] === v);
const seg = d => M.mais(d, 1 - M.diaSem(d)), hoje0 = () => { const h = new Date(); h.setHours(0, 0, 0, 0); return h; }, maiuscula = s => s[0].toUpperCase() + s.slice(1);
/* [primeiro dia, dia a seguir ao último] do que a vista é, sem os dias vizinhos do mês */
const vao = (v, d) => (v === 'dia' ? [d, M.mais(d, 1)] : v === 'semana' ? [seg(d), M.mais(seg(d), 7)] : v === 'mes' ? [new Date(d.getFullYear(), d.getMonth(), 1), new Date(d.getFullYear(), d.getMonth() + 1, 1)] : [new Date(d.getFullYear(), 0, 1), new Date(d.getFullYear() + 1, 0, 1)]).map(x => M.iso(x));
const anda = (v, d, n) => v === 'dia' ? M.mais(d, n) : v === 'semana' ? M.mais(d, 7 * n) : v === 'mes' ? new Date(d.getFullYear(), d.getMonth() + n, 1) : new Date(d.getFullYear() + n, 0, 1);
const cor = b => M.mundo(b.m)?.c || (/^#[0-9a-f]{6}$/i.test(b.cor || '') ? b.cor : '#b9a08f'), coisas = n => n ? `${n} ${n > 1 ? 'coisas marcadas' : 'coisa marcada'}` : 'nada marcado';
/* fica enquanto a página está aberta: volta-se de um mundo e a agenda está como se deixou. dia vazio é hoje */
let vista = 'dia', dia = null;

/* o: {hoje: () => html do dia de hoje, depois: () => {} a seguir a pintar} */
M.portaAgenda = (cab, cx, o) => {
  let evs = [], vez = 0, falha = '';
  cab.innerHTML = `<div class="p-vs"><div class="p-seg" role="group" aria-label="Ver a agenda por">${VS.map(([k, n]) => `<button data-pv="${k}">${n}</button>`).join('')}</div></div>
  <div class="p-nav"><button class="ic" data-pa="-1">${ic('esq')}</button><h2 aria-live="polite"></h2><button class="ic" data-pa="1">${ic('dir')}</button></div>`;
  const D = () => dia || hoje0(), eHoje = d => M.iso(d) === M.iso(), marcado = d => [...A.todoDia(d, evs), ...A.doDia(d, evs).filter(b => b.cal || b.extra)];
  const titulo = () => { const d = D(), a = seg(d), b = M.mais(a, 6), n = M.MESES; return vista === 'dia' ? (eHoje(d) ? 'Hoje' : `${maiuscula(M.porExtenso(d)).split(/[-,]/)[0]}, ${d.getDate()} ${n[d.getMonth()].slice(0, 3)}`) : vista === 'semana' ? `${a.getDate()}${a.getMonth() === b.getMonth() ? '' : ' ' + n[a.getMonth()].slice(0, 3)} a ${b.getDate()} ${a.getMonth() === b.getMonth() ? 'de ' + n[b.getMonth()] : n[b.getMonth()].slice(0, 3)}` : vista === 'mes' ? `${n[d.getMonth()]} ${d.getFullYear()}` : String(d.getFullYear()); };

  /* ---------- as vistas ---------- */
  const outroDia = () => { const d = M.iso(D()), l = A.doDia(d, evs), td = A.todoDia(d, evs);
    return `${td.length ? `<div class="todo-dia"><p>${td.map(e => esc(e.t)).join(' · ')}</p></div>` : ''}<ol class="p-lista">${l.map(b => { const r = A.rota(b); return `<li style="--c:${cor(b)}"><time>${M.hora(b.i)}</time><a ${r ? `href="${esc(r)}"` : ''} ${r.startsWith('http') ? 'target="_blank" rel="noopener"' : ''}><b>${esc(b.t)}</b><small>${M.duracao(b.f - b.i)}${b.n ? ' · ' + esc(b.n) : ''}</small></a></li>`; }).join('') || '<li class="vazio">Nada marcado neste dia.</li>'}</ol><div class="p-pe"><button class="lig" data-pnovo="${d}">${ic('mais')} Só neste dia</button></div>`; };
  /* cada dia numa linha: o que sai da rotina por escrito, e o dia inteiro, das 6 à meia-noite, num traço */
  const semana = () => `<ol class="p-sem">${Array.from({length: 7}, (_, i) => { const x = M.mais(seg(D()), i), d = M.iso(x), m = marcado(d), l = A.doDia(d, evs), pc = t => Math.max(0, Math.min(100, (t - 360) / 10.8));
    return `<li><button data-pd="${d}" data-z="${d}" class="${eHoje(x) ? 'hoje' : ''}" aria-label="${M.porExtenso(x)}, ${coisas(m.length)}"><span>${NM[i]}</span><b>${x.getDate()}</b><em>${m.length ? esc(m.map(e => (e.i == null ? '' : M.hora(e.i) + ' ') + e.t).join(', ')) : l.length ? 'Só a rotina' : 'Livre'}</em><i class="p-tr">${l.map(b => `<i style="left:${pc(b.i)}%;width:${Math.max(1.5, pc(b.f) - pc(b.i))}%;--c:${cor(b)}"${b.cal || b.extra ? '' : ' class="rot"'}></i>`).join('')}</i></button></li>`; }).join('')}</ol>`;
  const mes = () => { const d0 = D(), m = d0.getMonth(), a = seg(new Date(d0.getFullYear(), m, 1)), n = Math.ceil((M.diaSem(new Date(d0.getFullYear(), m, 1)) - 1 + new Date(d0.getFullYear(), m + 1, 0).getDate()) / 7) * 7;
    return `<div class="p-mes">${NM.map(x => `<span aria-hidden="true">${x[0]}</span>`).join('')}${Array.from({length: n}, (_, i) => { const x = M.mais(a, i), d = M.iso(x), l = marcado(d); return `<button data-pd="${d}" data-z="${d}" class="${eHoje(x) ? 'hoje' : ''}${x.getMonth() === m ? '' : ' fora'}" aria-label="${M.porExtenso(x)}, ${coisas(l.length)}"><b>${x.getDate()}</b><span>${l.slice(0, 3).map(e => `<i style="--c:${cor(e)}"></i>`).join('')}</span></button>`; }).join('')}</div>`; };
  const ano = () => { const Y = D().getFullYear(), H = M.iso(); return `<div class="p-ano">${M.MESES.map((nome, m) => { const p = new Date(Y, m, 1), n = new Date(Y, m + 1, 0).getDate(); let tot = 0;
    const ds = Array.from({length: n}, (_, i) => { const d = M.iso(new Date(Y, m, i + 1)), q = marcado(d).length; tot += q; return `<i data-z="${d}" class="q${Math.min(3, q)}${d === H ? ' hoje' : ''}"${i ? '' : ` style="grid-column:${M.diaSem(p)}"`}></i>`; }).join('');
    return `<button data-pm="${M.iso(p)}" aria-label="${nome}, ${coisas(tot)}" class="${H.slice(0, 7) === M.iso(p).slice(0, 7) ? 'hoje' : ''}"><b>${nome.slice(0, 3)}</b><span>${ds}</span></button>`; }).join('')}</div>`; };

  /* ---------- pintar, ler e mudar ---------- */
  const eDeHoje = () => vista === 'dia' && eHoje(D());
  const cabeca = () => { $('.p-seg', cab).style.setProperty('--n', ordem(vista)); $$('[data-pv]', cab).forEach(b => b.setAttribute('aria-pressed', b.dataset.pv === vista)); const [a, z] = vao(vista, D()), h = M.iso(), la = h >= a && h < z, t = titulo(), h2 = $('h2', cab), k = t + la;
    if (h2.dataset.k !== k) { h2.dataset.k = k; h2.innerHTML = `${esc(t)}${la ? '' : ' <button data-ph>Hoje</button>'}`; }
    const n = {dia: ['Dia anterior', 'Dia seguinte'], semana: ['Semana anterior', 'Semana seguinte'], mes: ['Mês anterior', 'Mês seguinte'], ano: ['Ano anterior', 'Ano seguinte']}[vista]; $$('[data-pa]', cab).forEach((b, i) => { b.setAttribute('aria-label', n[i]); b.title = n[i]; }); };
  const inteiro = () => `<a class="lig p-int" href="#calendario-${vista === 'dia' ? 'semana' : vista}-${vista === 'ano' ? D().getFullYear() : vista === 'mes' ? M.iso(D()).slice(0, 7) : M.iso(D())}">${ic('agenda')} Abrir em grande</a>`;
  const pinta = () => { if (dia && eHoje(dia)) dia = null; cabeca(); const y = $('.p-lista', cx)?.scrollTop || 0;
    cx.innerHTML = eDeHoje() ? `<div class="p-dia">${o.hoje()}</div>` : `<div class="p-outra">${vista === 'dia' ? outroDia() : vista === 'semana' ? semana() : vista === 'mes' ? mes() : ano()}${falha ? `<p class="nota">${esc(falha)}</p>` : ''}${vista === 'dia' ? '' : `<div class="p-pe">${inteiro()}</div>`}</div>`;
    const l = $('.p-lista', cx); if (l) l.scrollTop = y; };
  const le = async () => { const v = ++vez; if (eDeHoje()) { evs = A.eventos(); falha = ''; return; } const [a, z] = vista === 'mes' ? [M.iso(seg(new Date(D().getFullYear(), D().getMonth(), 1))), M.iso(M.mais(D(), 45))] : vao(vista, D()); evs = A.sabidos(a, z); falha = '';
    if (!A.activos().length || !A.ligado()) return; const r = await A.entre(a, z); if (v !== vez || !cx.isConnected) return; evs = r.l; falha = r.falha; if (!$('.mg-sai', cx)) pinta(); else setTimeout(() => v === vez && cx.isConnected && pinta(), 450); };
  const vai = (v, d, tipo) => {
    const antes = vista, D0 = D(), n = ordem(v) - ordem(antes); if (!n && M.iso(d) === M.iso(D0)) return; tipo ||= n ? (n < 0 ? 'dentro' : 'fora') : d > D0 ? 'frente' : 'tras';
    vista = v; dia = eHoje(d) ? null : d; le(); (M.magia?.troca || ((c, f) => f()))(cx, () => { pinta(); if (eDeHoje()) o.depois?.(); }, tipo, n < 0 ? vao(v, d) : vao(antes, D0)); };
  /* ao aproximar sem escolher um dia, vai-se para hoje se hoje estiver à vista */
  const centro = () => { const [a, z] = vao(vista, D()), h = M.iso(); return h >= a && h < z ? hoje0() : D(); };
  const zoom = (n, onde) => { const i = ordem(vista) - n; if (i < 0 || i > 3) return; const q = onde?.closest?.('[data-pd],[data-pm]'), d = n > 0 && q ? M.deIso(q.dataset.pd || q.dataset.pm) : centro(); vai(VS[i][0], d); };
  const passo = n => vai(vista, anda(vista, D(), n));
  const toque = e => { const b = e.target.closest('button'); if (!b) return false; const x = b.dataset;
    if (x.pv) vai(x.pv, ordem(x.pv) < ordem(vista) ? centro() : D()); else if (x.pa) passo(+x.pa); else if ('ph' in x) vai(vista, hoje0()); else if (x.pd) vai('dia', M.deIso(x.pd)); else if (x.pm) vai('mes', x.pm.slice(0, 7) === M.iso().slice(0, 7) ? hoje0() : M.deIso(x.pm));
    else if (x.pnovo) A.edita(null, {hoje: true, d: x.pnovo, m: ''}); else return false; return true; };
  cab.addEventListener('click', toque); M.magia?.gestos(cx, {zoom, passo});
  le().catch(() => {});
  return {pinta: () => { if (eDeHoje()) evs = A.eventos(); pinta(); }, le: () => le().then(pinta), toque, hoje: eDeHoje};
};
})();
