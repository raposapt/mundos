/* calendario.js — a agenda aberta por semana, por mês e por ano.
   Endereços: #calendario-semana-AAAA-MM-DD, #calendario-mes-AAAA-MM, #calendario-ano-AAAA. Sem data, é hoje; sem vista, é a última usada. */
(() => {
const M = window.M, A = M.agenda, {$, $$, esc, ic} = M;
const VISTAS = [['semana', 'Semana'], ['mes', 'Mês'], ['ano', 'Ano']], KV = 'mundos1calvista', NM = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'];
const seg = d => M.mais(d, 1 - M.diaSem(d)), mes1 = d => new Date(d.getFullYear(), d.getMonth(), 1), dois = n => String(n).padStart(2, '0');
const maiuscula = s => s[0].toUpperCase() + s.slice(1);
/* o intervalo que cada vista mostra: [primeiro dia, dia a seguir ao último]. O mês leva as semanas inteiras */
const limites = (v, d) => v === 'semana' ? [seg(d), M.mais(seg(d), 7)] : v === 'mes' ? [seg(mes1(d)), M.mais(seg(new Date(d.getFullYear(), d.getMonth() + 1, 0)), 7)] : [new Date(d.getFullYear(), 0, 1), new Date(d.getFullYear() + 1, 0, 1)];
const anda = (v, d, n) => v === 'semana' ? M.mais(d, 7 * n) : v === 'mes' ? new Date(d.getFullYear(), d.getMonth() + n, 1) : new Date(d.getFullYear() + n, 0, 1);
const ende = (v, d) => `#calendario-${v}-${v === 'ano' ? d.getFullYear() : v === 'mes' ? M.iso(d).slice(0, 7) : M.iso(d)}`;
const lerData = t => { const m = /^(\d{4})(?:-(\d\d))?(?:-(\d\d))?$/.exec(t || ''); if (!m) return null; const d = new Date(+m[1], (m[2] || 1) - 1, +(m[3] || 1)); return isNaN(d) ? null : d; };
const titulo = (v, d) => {
  if (v === 'ano') return String(d.getFullYear()); if (v === 'mes') return `${M.MESES[d.getMonth()]} de ${d.getFullYear()}`;
  const a = seg(d), b = M.mais(a, 6), ma = M.MESES[a.getMonth()], mb = M.MESES[b.getMonth()];
  return a.getFullYear() !== b.getFullYear() ? `${a.getDate()} ${ma.slice(0, 3)} ${a.getFullYear()} a ${b.getDate()} ${mb.slice(0, 3)} ${b.getFullYear()}` : `${a.getDate()}${ma === mb ? '' : ' de ' + ma} a ${b.getDate()} de ${mb} de ${b.getFullYear()}`;
};
const cor = A.cor;
/* blocos à mesma hora ficam lado a lado: cada um recebe a sua faixa e quantas há no grupo */
const faixas = l => {
  let grupo = [], fim = -1; const fecha = () => { const n = Math.max(0, ...grupo.map(b => b.fx1)) + 1; grupo.forEach(b => { b.fxn = n; }); grupo = []; };
  for (const b of l) { if (b.i >= fim) { fecha(); fim = -1; } const oc = new Set(grupo.filter(x => x.f > b.i).map(x => x.fx1)); let k = 0; while (oc.has(k)) k++; b.fx1 = k; grupo.push(b); fim = Math.max(fim, b.f); }
  fecha(); return l;
};
let vista = '', dia = null;

M.vistaCalendario = el => {
  const p = M.parte(), pedida = VISTAS.some(x => x[0] === p.v) ? p.v : '', lida = lerData(p.id);
  try { vista = pedida || vista || localStorage.getItem(KV) || 'semana'; } catch { vista = pedida || vista || 'semana'; } if (!VISTAS.some(x => x[0] === vista)) vista = 'semana';
  dia = lida || new Date(); dia.setHours(0, 0, 0, 0);
  let evs = [], vez = 0, aLer = false, falha = '', chave = '';
  el.innerHTML = `<section class="pagina kal"><header class="pg-t"><h1 aria-live="polite"></h1><div class="seg" role="group" aria-label="Ver por">${VISTAS.map(([k, n]) => `<button data-vista="${k}">${n}</button>`).join('')}</div></header>
  <div class="k-nav"><button class="ic" data-anda="-1">${ic('esq')}</button><button class="bt" data-hoje>Hoje</button><button class="ic" data-anda="1">${ic('dir')}</button><label class="int k-rot"><input type="checkbox" data-rot><i></i>Mostrar a rotina</label><a class="lig" href="#semana">${ic('lapis')} Plano da semana</a></div>
  <div class="k-est" role="status"></div><div class="k-corpo"></div></section>`;
  const raiz = el.firstElementChild, corpo = $('.k-corpo', raiz);
  const rotina = () => vista === 'semana' ? M.cfg('rotSemana', true) : vista === 'mes' && M.cfg('rotMes', false);
  const doDia = d => A.doDia(d, evs).filter(b => rotina() || b.cal || b.extra);
  /* o mês e o ano: tudo o que há num dia, o de dia inteiro primeiro. so: o tipo escolhido na legenda */
  let so = '', nomeSo = ''; const tudoDe = d => [...A.todoDia(d, evs).map(e => ({...e, inteiro: 1})), ...doDia(d)], escolhe = l => so ? l.filter(b => A.tipo(b).k === so) : l;
  const tiposDe = l => { const m = new Map(); for (const b of l) { const x = A.tipo(b), y = m.get(x.k); if (y) y.q++; else m.set(x.k, {...x, q: 1}); } return [...m.values()].sort((a, b) => b.q - a.q); };
  const pontos = l => `<span class="k-pts" aria-hidden="true">${l.slice(0, 4).map(x => `<i style="--c:${x.c}"></i>`).join('')}</span>`, falado = l => l.length ? `${l.length} ${l.length > 1 ? 'coisas marcadas' : 'coisa marcada'}: ${tiposDe(l).map(x => x.n).join(', ')}` : 'nada marcado';
  const dias0 = () => { const [a, z] = limites(vista, dia), l = []; for (let x = a; x < z; x = M.mais(x, 1)) l.push(...tudoDe(M.iso(x))); return l; };
  const legenda = (l, ferias) => { const ts = tiposDe(l); if (so && !ts.some(x => x.k === so)) ts.push({...nomeSo, q: 0}); return ts.length || ferias ? `<div class="k-leg" role="group" aria-label="Legenda: o que cada cor quer dizer">${ts.map(x => `<button data-tipo="${esc(x.k)}" aria-pressed="${x.k === so}" style="--c:${x.c}" title="${x.k === so ? 'Mostrar tudo' : `Mostrar só ${esc(x.n)}`}"><i></i>${esc(x.n)}<small>${x.q}</small></button>`).join('')}${ferias ? '<span><i class="ferias"></i>Férias</span>' : ''}${so ? '<button class="k-tudo" data-tipo="">Mostrar tudo</button>' : ''}</div>` : ''; };

  /* ---------- as três vistas ---------- */
  const bloco = (b, d, estilo = '', cl = '') => `<button class="k-b${cl}${b.feito ? ' feito' : ''}${b.cal || b.extra ? '' : ' rot'}" data-dia="${d}" data-k="${esc(b.k)}" data-i="${b.i}" style="${cor(b)};${estilo}" title="${esc(b.t)}, ${M.hora(b.i)}–${M.hora(b.f)}"><small>${M.hora(b.i)}</small><b>${esc(b.t)}</b></button>`;
  const inteiro = (e, d) => `<button class="k-b k-td" data-dia="${d}" style="${cor(e)}" title="${esc(e.t)}, todo o dia"><b>${esc(e.t)}</b></button>`;
  const semana = () => {
    const a = seg(dia), hoje = M.iso(), ds = Array.from({length: 7}, (_, i) => M.iso(M.mais(a, i))).map(d => ({d, l: faixas(doDia(d)), td: A.todoDia(d, evs)}));
    const tudo = ds.flatMap(x => x.l), I = Math.floor(Math.min(480, ...tudo.map(b => b.i)) / 60) * 60, F = Math.min(1560, Math.ceil(Math.max(1320, ...tudo.map(b => b.f)) / 60) * 60), H = F - I, t = M.agoraMin(), y = m => (m - I) / H * 100;
    return `<div class="k-sem" style="--n:${H / 60}"><div class="k-hs" aria-hidden="true">${Array.from({length: H / 60}, (_, i) => `<span style="top:${i * 6000 / H}%">${M.hora(I + i * 60)}</span>`).join('')}</div>
    ${ds.map(({d, l, td}, i) => { const n = M.deIso(d); return `<section data-z="${d}" class="k-col${d === hoje ? ' hoje' : ''}" aria-label="${M.porExtenso(n)}"><button class="k-cab" data-abre="${d}"><span>${NM[i]}</span><b>${n.getDate()}</b></button><div class="k-tds">${td.map(e => inteiro(e, d)).join('')}</div><div class="k-dia">${l.map(b => { const f = Math.min(b.f, F), h = f - b.i; return bloco(b, d, `--y:${y(b.i)}%;--h:${h / H * 100}%;--x:${b.fx1 / b.fxn * 100}%;--w:${100 / b.fxn}%`, h < 32 ? ' fino' : h < 58 ? ' curto' : ''); }).join('')}${d === hoje && t > I && t < F ? `<i class="k-ag" style="top:${y(t)}%"></i>` : ''}${l.length || td.length ? '' : '<p class="nota k-nada">Nada marcado</p>'}</div></section>`; }).join('')}</div>`;
  };
  const mes = () => {
    const [a, z] = limites('mes', dia), hoje = M.iso(), m = dia.getMonth(), n = Math.round((z - a) / 864e5), ds = Array.from({length: n}, (_, i) => { const x = M.mais(a, i), d = M.iso(x); return {x, d, t: tudoDe(d), fora: x.getMonth() !== m, f: A.modo(d) === 'ferias'}; });
    return `${legenda(ds.flatMap(o => o.fora ? [] : o.t), ds.some(o => o.f && !o.fora))}<div class="k-mes" style="--r:${n / 7}"><div class="k-nm" aria-hidden="true">${NM.map(x => `<span>${x}</span>`).join('')}</div><div class="k-g">${ds.map(({x, d, t, fora, f}) => { const l = escolhe(t);
      return `<div data-z="${d}" class="k-c${fora ? ' fora' : ''}${d === hoje ? ' hoje' : ''}${f ? ' ferias' : ''}"><button class="k-n" data-abre="${d}" aria-label="${M.porExtenso(x)}, ${esc(falado(l))}"><b>${x.getDate()}</b><small aria-hidden="true">${l.length}</small></button><div class="k-l">${l.map(b => b.inteiro ? inteiro(b, d) : bloco(b, d)).join('')}</div></div>`; }).join('')}</div></div>`;
  };
  const ano = () => {
    const A0 = dia.getFullYear(), hoje = M.iso(), todos = []; let temF = false;
    const um = m => { const p = new Date(A0, m, 1), n = new Date(A0, m + 1, 0).getDate(); let tot = 0;
      const ds = Array.from({length: n}, (_, i) => { const d = `${A0}-${dois(m + 1)}-${dois(i + 1)}`, t = tudoDe(d), l = escolhe(t), ts = tiposDe(l), f = A.modo(d) === 'ferias'; tot += l.length; temF ||= f; todos.push(...t);
        return `<button data-abre="${d}" data-z="${d}" class="${ts.length ? 'tem' : ''}${d === hoje ? ' hoje' : ''}${f ? ' ferias' : ''}" style="${i ? '' : `grid-column:${M.diaSem(p)};`}${ts.length ? `--c:${ts[0].c}` : ''}" aria-label="${i + 1} de ${M.MESES[m]}, ${esc(falado(l))}">${i + 1}${pontos(ts)}</button>`; }).join('');
      return `<section class="k-m"><button class="k-mt" data-mes="${A0}-${dois(m + 1)}"><b>${M.MESES[m]}</b><small>${tot || ''}</small></button><div class="k-md"><span aria-hidden="true">S</span><span aria-hidden="true">T</span><span aria-hidden="true">Q</span><span aria-hidden="true">Q</span><span aria-hidden="true">S</span><span aria-hidden="true">S</span><span aria-hidden="true">D</span>${ds}</div></section>`; };
    const h = Array.from({length: 12}, (_, m) => um(m)).join('');
    return `${legenda(todos, temF)}<div class="k-ano">${h}</div>`;
  };

  /* ---------- pintar e ler ---------- */
  /* cada vista traz os dias marcados com data-z, para o zoom saber de onde sai e para onde vai */
  const passa = (tipo, dias) => (M.magia?.troca || ((c, f) => f()))(corpo, pinta, tipo, dias), grau = v => VISTAS.findIndex(x => x[0] === v);
  const pinta = () => {
    $('.seg', raiz).style.setProperty('--n', grau(vista)); $('h1', raiz).textContent = titulo(vista, dia); $$('[data-vista]', raiz).forEach(b => b.setAttribute('aria-pressed', b.dataset.vista === vista));
    const nome = {semana: 'Semana', mes: 'Mês', ano: 'Ano'}[vista]; $('[data-anda="-1"]', raiz).setAttribute('aria-label', nome + ' anterior'); $('[data-anda="1"]', raiz).setAttribute('aria-label', nome + ' seguinte');
    $('.k-rot', raiz).hidden = vista === 'ano'; $('[data-rot]', raiz).checked = !!rotina();
    $('.k-est', raiz).innerHTML = aLer ? '<p class="nota">A ler os calendários…</p>' : M.avisoCal() || (falha ? `<p class="nota">${esc(falha)} O que falta pode não estar aqui.</p>` : '');
    corpo.dataset.vista = vista; const foco = document.activeElement, onde = corpo.contains(foco) ? ['abre', 'mes', 'k', 'tipo'].map(k => foco.dataset[k] && `[data-${k}="${CSS.escape(foco.dataset[k])}"]${foco.dataset.dia ? `[data-dia="${foco.dataset.dia}"]` : ''}`).find(Boolean) : '';
    const rolou = $$('.k-c', corpo).map(c => [c.dataset.z, c.lastElementChild.scrollTop]).filter(x => x[1]), lx = $('.k-leg', corpo)?.scrollLeft || 0;
    corpo.innerHTML = `<div class="k-v">${vista === 'semana' ? semana() : vista === 'mes' ? mes() : ano()}</div>`; if (lx && $('.k-leg', corpo)) $('.k-leg', corpo).scrollLeft = lx; rolou.forEach(([d, y]) => { const c = $(`.k-c[data-z="${d}"] .k-l`, corpo); if (c) c.scrollTop = y; }); cabem(); if (onde) $(onde, corpo)?.focus({preventScroll: true});
  };
  /* no mês, os dias com mais coisas do que cabem deslizam por dentro: dizem quantas são e esbatem-se em baixo até ao fim */
  const cabe = l => { const c = l.parentElement; c.classList.toggle('rola', l.scrollHeight > l.clientHeight + 2); c.classList.toggle('fim', l.scrollTop + l.clientHeight >= l.scrollHeight - 3); }, cabem = () => $$('.k-l', corpo).forEach(cabe);
  corpo.addEventListener('scroll', e => { if (e.target.classList?.contains('k-l')) cabe(e.target); }, {capture: true, passive: true}); const mede = new ResizeObserver(cabem); mede.observe(corpo);
  const nucleo = (v, d) => (v === 'mes' ? [mes1(d), new Date(d.getFullYear(), d.getMonth() + 1, 1)] : limites(v, d)).map(x => M.iso(x));
  const le = async mudou => {
    const [a, z] = limites(vista, dia).map(d => M.iso(d)), v = ++vez, k = a + z; if (k !== chave) { evs = A.sabidos(a, z); falha = ''; chave = k; }
    if (!A.activos().length || !A.ligado()) { evs = A.sabidos(a, z); aLer = false; mudou ? mudou() : pinta(); return; }
    aLer = true; mudou ? mudou() : pinta(); const r = await A.entre(a, z); if (v !== vez || !raiz.isConnected) return; aLer = false; evs = r.l; falha = r.falha; const p = () => v === vez && raiz.isConnected && pinta(); $('.mg-sai', corpo) ? setTimeout(p, 450) : p();
  };
  /* o painel ocupa um só passo na história: o «voltar» do browser fecha-o. junta: mudou-se de vista, começa-se do cimo */
  const vai = (v, d, junta) => { if (v === 'semana') so = ''; const n = grau(v) - grau(vista), igual = !n && M.iso(d) === M.iso(dia), tipo = igual ? '' : n ? (n < 0 ? 'dentro' : 'fora') : d > dia ? 'frente' : 'tras', dias = n < 0 ? nucleo(v, d) : nucleo(vista, dia); vista = v; dia = d; try { localStorage.setItem(KV, v); } catch {} try { history.replaceState(null, '', ende(v, d)); } catch {} if (junta) raiz.parentElement.scrollTop = 0; le(() => passa(tipo, dias)); };
  const passo = n => vai(vista, anda(vista, dia, n)), muda = v => v !== vista && vai(v, mesmoPeriodo() ? hoje0() : dia, true);
  const hoje0 = () => { const h = new Date(); h.setHours(0, 0, 0, 0); return h; };
  const mesmoPeriodo = () => { const [a, z] = limites(vista, dia), h = hoje0(); return h >= a && h < z && (vista !== 'mes' || h.getMonth() === dia.getMonth()); };

  /* ---------- abrir um dia ou uma coisa ---------- */
  const abreDia = d => {
    const x = M.deIso(d), l = A.doDia(d, evs), td = A.todoDia(d, evs), li = b => `<li style="${cor(b)}"><button data-k="${esc(b.k)}"><time>${M.hora(b.i)}</time><span><b>${esc(b.t)}</b><small>${esc([...new Set([M.duracao(b.f - b.i), M.mundo(b.m)?.nome, b.cal || (b.extra ? 'Só neste dia' : 'Rotina'), b.n])].filter(Boolean).join(' · '))}</small></span></button></li>`;
    M.folha(maiuscula(M.porExtenso(x)), `<div class="k-f">${td.length ? `<p class="k-ftd">${td.map((e, i) => `<button data-td="${i}" style="${cor(e)}">${esc(e.t)}</button>`).join('')}</p>` : ''}${l.length ? `<ul>${l.map(li).join('')}</ul>` : td.length ? '' : '<p class="nota">Nada marcado neste dia.</p>'}<div class="acoes"><button class="bt cheio" data-novo>${ic('mais')} Só neste dia</button>${vista === 'semana' ? '' : '<button class="bt" data-sem>Ver a semana</button>'}</div></div>`, (f, fecha) => {
      f.onclick = e => { const b = e.target.closest('button'); if (!b) return; if ('novo' in b.dataset) { fecha(); A.edita(null, {hoje: true, d, m: ''}); } else if ('sem' in b.dataset) { fecha(); vai('semana', x, true); } else if (b.dataset.td) { fecha(); abre(td[b.dataset.td], d); } else if (b.dataset.k) { const y = l.find(z => z.k === b.dataset.k); fecha(); abre(y, d); } };
    });
  };
  const abre = (b, d) => {
    if (!b) return; if (b.todo) b = {...b, cal: b.cn}; const r = A.rota(b), m = M.mundo(b.m), u = t => /^https:\/\//.test(t || '') ? t : '', fora = (h, t) => h ? `<a href="${esc(h)}" target="_blank" rel="noopener">${t}</a>` : '';
    M.folha(b.t, `<p class="nota">${maiuscula(M.porExtenso(M.deIso(d)))}, ${b.todo ? 'todo o dia' : `${M.hora(b.i)}–${M.hora(b.f)}`}${b.cal ? ' · do calendário ' + esc(b.cal) : b.extra ? ' · só neste dia' : ' · rotina'}</p>${b.n ? `<p>${esc(b.n)}</p>` : ''}${b.cal ? `<label class="k-tp" style="${cor(b)}"><i></i>Tipo<select data-tp><option value="">Automático${A.cfg().series?.[b.t]?.m ? '' : ` (${esc(A.tipo(b).n)})`}</option>${M.todos().map(x => `<option value="${x.id}"${A.cfg().series?.[b.t]?.m === x.id ? ' selected' : ''}>${esc(x.nome)}</option>`).join('')}</select></label>` : ''}<div class="menu">${fora(u(b.r), 'Entrar na reunião')}${b.l && !/^https?:|zoom|teams|meet\.google|webex|online|remoto/i.test(b.l) ? fora(M.mapa(b.l), 'Como chegar') : ''}${m && r.startsWith('#') ? `<a href="${esc(r)}">Entrar em ${esc(m.nome)}</a>` : ''}${b.cal ? fora(u(b.u), M.lig ? 'Abrir no calendário' : 'Abrir na Google Agenda') : `<button data-muda>${b.extra ? 'Mudar ou apagar' : 'Mudar no plano da semana'}</button>`}</div>`, (f, fecha) => {
      f.onchange = e => { if (!e.target.matches('[data-tp]')) return; const v = e.target.value; A.poeTipo(b.t, v); fecha(); M.avisa(v ? `«${b.t}» passa a ser ${M.mundo(v).nome}, em todos os dias.` : `O tipo de «${b.t}» volta a ser automático.`); };
      f.onclick = e => { if (!e.target.closest('[data-muda]')) return; fecha(); const modo = A.modo(d), o = (b.extra ? M.dia(d).extra : A.plano()[modo] || []).find(y => y.id === b.k); if (o) A.edita({...o}, b.extra ? {hoje: true, d} : {modo}); };
    });
  };
  raiz.onclick = e => {
    const b = e.target.closest('button'), q = e.target.closest('.k-c'); if (q && (!b || innerWidth <= 760)) return abreDia(q.dataset.z); if (!b) return; const x = b.dataset;
    if ('tipo' in x) { const i = x.tipo === so ? '' : x.tipo; nomeSo = i ? tiposDe(dias0()).find(t => t.k === i) || nomeSo : ''; so = i; pinta(); } else if (x.vista) muda(x.vista); else if (x.anda) passo(+x.anda); else if ('hoje' in x) { vai(vista, hoje0()); aoDia(); } else if (x.mes) vai('mes', lerData(x.mes), true); else if (x.abre) abreDia(x.abre);
    else if (x.k) abre(A.doDia(x.dia, evs).find(y => y.k === x.k), x.dia); else if (x.dia) abreDia(x.dia); else M.trataCal(b, le);
  };
  $('[data-rot]', raiz).onchange = e => M.poeCfg(vista === 'mes' ? 'rotMes' : 'rotSemana', e.target.checked);   /* a mudança em estado/ repinta */
  /* com o dedo: deslizar para o lado passa ao período seguinte */
  M.magia?.gestos(corpo, {zoom: (n, onde) => { const i = grau(vista) - n; if (i < 0 || i > 2) return; const z = n > 0 && onde.closest?.('.k-m') ? onde.closest('.k-m').querySelector('[data-z]') : n > 0 && onde.closest?.('[data-z]'); vai(VISTAS[i][0], z ? M.deIso(z.dataset.z) : mesmoPeriodo() ? hoje0() : dia, true); }});
  let g = null; corpo.addEventListener('touchstart', e => { g = e.touches.length === 1 && !e.target.closest('.k-leg') ? [e.touches[0].clientX, e.touches[0].clientY] : null; }, {passive: true});
  corpo.addEventListener('touchend', e => { if (!g) return; const X = e.changedTouches[0].clientX - g[0], Y = e.changedTouches[0].clientY - g[1]; g = null; if (Math.abs(X) > 70 && Math.abs(X) > 2 * Math.abs(Y)) passo(X > 0 ? -1 : 1); }, {passive: true});
  M.teclas = e => { const k = e.key.toLowerCase(), v = {s: 'semana', m: 'mes', a: 'ano'}[k]; if (k === 'arrowleft' || k === 'arrowright') passo(k === 'arrowleft' ? -1 : 1); else if (v) muda(v); else if (k === 'h') vai(vista, hoje0()); else return false; return true; };
  /* no telemóvel a semana é uma lista: começa-se em hoje */
  const aoDia = () => { if (vista === 'semana' && innerWidth <= 760) requestAnimationFrame(() => { const c = $('.k-col.hoje', corpo); if (c && c.previousElementSibling?.classList.contains('k-col')) c.scrollIntoView({block: 'start'}); }); };
  A.ouve = [() => le()]; const rel = setInterval(() => { if (vista === 'semana' && !aLer && mesmoPeriodo()) pinta(); }, 60000); M.aoSair(() => { clearInterval(rel); mede.disconnect(); A.ouve = []; vez++; });
  M.quando('dias/', pinta); M.quando('estado/', pinta);
  let mexeu = false; aoDia(); le().then(() => { if (raiz.isConnected && !mexeu) aoDia(); }); for (const t of ['touchstart', 'wheel', 'keydown']) raiz.addEventListener(t, () => { mexeu = true; }, {passive: true, once: true});
};

/* ---------- o painel largo, por cima da página ---------- */
let aberto = null; const REDUZ = matchMedia('(prefers-reduced-motion: reduce)');
const quadro = () => { const r = $('.porta')?.getBoundingClientRect(); return r && r.width && r.bottom > 0 && r.top < innerHeight ? r : null; };
/* cresce a partir da agenda da página inicial, e encolhe de volta para ela */
const cresce = (c, volta) => { if (REDUZ.matches || !c.animate) return null; const a = quadro(), b = c.getBoundingClientRect();
  const k = [{transform: a ? `translate(${a.left - b.left}px,${a.top - b.top}px) scale(${a.width / b.width},${a.height / b.height})` : 'translateY(40px) scale(.96)', opacity: 0}, {opacity: 1, offset: .5}, {transform: 'none', opacity: 1}];
  return c.animate(k, {duration: volta ? 280 : 380, easing: 'cubic-bezier(.3,.1,.15,1)', direction: volta ? 'reverse' : 'normal', fill: 'both'}); };
M.calendarioAberto = () => !!aberto;
M.calendarioAbre = () => {
  if (!M.$('#folha').hidden) M.fechaFolha?.(); M.$('#busca').hidden = true;
  const novo = !aberto; if (novo) {
    const p = document.createElement('div'); p.id = 'kal-p'; p.innerHTML = `<div class="kp-c" role="dialog" aria-modal="true" aria-label="Calendário"><button class="ic kp-x" aria-label="Minimizar o calendário" title="Minimizar (Esc)">${ic('encolhe')}</button><div class="kp-r"></div></div>`;
    aberto = {p, antes: document.activeElement, ouve: A.ouve || [], teclas: M.teclas, limpar: []}; document.body.append(p); document.body.classList.add('com-kal');
    aberto.inertes = ['.topo', '#vista', '#doca', '#voz', '#foco-p'].map(s => $(s)).filter(x => x && !x.inert); aberto.inertes.forEach(x => { x.inert = true; });
    p.onclick = e => { if (e.target === p || e.target.closest('.kp-x')) M.calendarioSai(); };
    /* com o dedo: puxar a barra do cimo para baixo minimiza */
    let y0 = null; p.addEventListener('touchstart', e => { y0 = e.touches.length === 1 && e.target.closest('.pg-t,.kp-x') ? e.touches[0].clientY : null; }, {passive: true}); p.addEventListener('touchend', e => { if (y0 != null && e.changedTouches[0].clientY - y0 > 70) M.calendarioSai(); y0 = null; }, {passive: true});
  } else aberto.limpar.splice(0).forEach(f => f());
  /* o que a vista liga é dela: a página de baixo continua com o que é seu */
  const sai = M.aoSair, eu = aberto; M.aoSair = f => eu.limpar.push(f);
  try { M.vistaCalendario($('.kp-r', eu.p)); } finally { M.aoSair = sai; }
  A.ouve = [...eu.ouve, ...A.ouve]; if (novo) { cresce($('.kp-c', eu.p))?.finished.then(a => a.cancel(), () => {}); $('.kp-x', eu.p).focus({preventScroll: true}); }
};
/* fecha o painel, sem mexer no endereço; diz se estava aberto */
M.calendarioFecha = () => {
  if (!aberto) return false; const eu = aberto; aberto = null; eu.limpar.forEach(f => f()); A.ouve = eu.ouve; M.teclas = eu.teclas; eu.inertes.forEach(x => { x.inert = false; }); document.body.classList.remove('com-kal'); eu.antes?.isConnected && eu.antes.focus?.({preventScroll: true});
  eu.p.classList.add('sai'); const a = cresce($('.kp-c', eu.p), true), fim = () => eu.p.remove(); if (a) setTimeout(fim, 290); else fim(); return true;
};
/* o botão, o Esc e o toque fora: volta-se ao passo anterior, que é a página de baixo */
M.calendarioSai = () => { history.back(); setTimeout(() => { if (aberto && /^#calendario\b/.test(location.hash)) M.ir('painel'); }, 400); };
})();
