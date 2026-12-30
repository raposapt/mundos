/* foco.js — o modo foco, o tempo dado a cada mundo ao lado do planeado, e a revisão da semana.
   Uma sessão a decorrer é deste aparelho (localStorage); ao acabar fica em dias/….foco = {<início>: {m, t, n (minutos), i (minuto do dia), k (bloco), ref (tarefa)}}.
   As prioridades ficam em estado/semanas = {'AAAA-Snn': {prio: [{t, ref, m, fim}], feita}}. */
(() => {
const M = window.M, A = M.agenda, T = M.tarefas, {$, $$, esc, ic} = M;
const KF = 'mundos1:~foco', nd = T.nd, hoje = () => M.iso(), item = r => M.le('itens/' + r);
let s = null, tocou = false; try { s = JSON.parse(localStorage.getItem(KF)); } catch {} if (!s?.ini) s = null;
const guarda = () => { try { s ? localStorage.setItem(KF, JSON.stringify(s)) : localStorage.removeItem(KF); } catch {} };
const passou = () => !s ? 0 : (s.acum + (s.pausa ? 0 : Date.now() - s.desde)) / 1000;   /* segundos */

/* ---------- a sessão ---------- */
const comeca = o => {
  const ja = () => { s = {t: o.t || 'Foco', m: o.m || '', ref: o.ref || '', k: o.k || '', alvo: o.alvo || 25, ini: Date.now(), desde: Date.now(), acum: 0, pausa: false}; tocou = false; guarda(); M.som.ctx(); M.ir('foco'); pilula(); };
  if (s && passou() >= 60) acaba(false, ja); else ja();
};
const pausa = () => { if (!s) return; if (s.pausa) { s.desde = Date.now(); s.pausa = false; } else { s.acum += Date.now() - s.desde; s.pausa = true; } guarda(); pinta(); };
const regista = min => { const d = M.iso(new Date(s.ini)), i = new Date(s.ini), x = {m: s.m, t: s.t, n: Math.round(min), i: i.getHours() * 60 + i.getMinutes(), ...(s.k ? {k: s.k} : {}), ...(s.ref ? {ref: s.ref} : {})}; if (x.n >= 1) M.mudaDia(y => { (y.foco = y.foco || {})[s.ini] = x; }, d); return x.n; };
/* acabar: com «feita», a tarefa ou o bloco ficam riscados. Se o relógio ficou esquecido, pergunta-se quanto foi mesmo */
function acaba(feita, depois) {
  if (!s) return; const min = passou() / 60, fim = n => {
    const q = {...s}, g = regista(n), hojeMesmo = M.iso(new Date(q.ini)) === hoje(); s = null; guarda(); pilula();
    const b = hojeMesmo && (q.k ? A.doDia().find(x => x.k === q.k) : q.ref && A.doDia().find(x => x.ref === q.ref));
    if (feita) { if (b) A.faz(b.k); else if (q.ref) T.feito(q.ref); }
    M.avisa(g ? `${M.duracao(g)} ${q.m ? 'em ' + (M.mundo(q.m)?.nome || '') : 'de foco'}.` : 'Foi menos de um minuto, não ficou registado.'); if (depois) depois(); else if (M.parte().m === 'foco') M.rota();
  };
  if (min <= s.alvo * 2 + 30) return fim(min);
  M.folha('Quanto tempo foi mesmo?', `<p>O temporizador esteve ligado ${M.duracao(min)}, muito mais do que os ${M.duracao(s.alvo)} que tinhas marcado.</p><div class="menu"><button data-n="${s.alvo}">Contar só ${M.duracao(s.alvo)}</button><button data-n="${min}">Foram mesmo ${M.duracao(min)}</button><button data-n="0">Não contar</button></div>`, (el, fecha) => { el.onclick = e => { const n = e.target.closest('[data-n]')?.dataset.n; if (n != null) { fecha(); fim(+n); } }; });
}
const texto = () => { const p = passou(), r = s.alvo * 60 - p; return r >= 0 ? M.relogio(Math.ceil(r)) : '+' + M.relogio(-r); };

/* a pílula, à vista em todas as outras páginas */
const pil = document.createElement('div'); pil.id = 'foco-p'; pil.hidden = true; document.body.append(pil);
function pilula() {
  const la = document.body.dataset.onde === 'foco'; pil.hidden = !s || la; if (!s) return; const m = M.mundo(s.m);
  if (pil.dataset.s !== s.ini + '|' + s.pausa) { pil.dataset.s = s.ini + '|' + s.pausa; pil.style.cssText = `--c:${m?.c || '#8a8577'}`; pil.innerHTML = `<a href="#foco"><b></b><span>${esc(s.t)}</span></a><button data-p aria-label="${s.pausa ? 'Continuar' : 'Pausa'}">${ic(s.pausa ? 'tocar' : 'pausa')}</button><button data-f aria-label="Terminar">${ic('certo')}</button>`; }
  $('b', pil).textContent = texto(); pil.classList.toggle('pausa', s.pausa);
}
pil.onclick = e => { const b = e.target.closest('button'); if (!b) return; 'p' in b.dataset ? pausa() : acaba(false); };
let pinta = () => pilula();
setInterval(() => { if (!s) return; if (!s.pausa && !tocou && passou() >= s.alvo * 60) { tocou = true; if (passou() < s.alvo * 60 + 90) { M.som.bip(3); M.desktop?.notifica(`Acabaram os ${M.duracao(s.alvo)}: ${s.t}`); M.avisa(`Acabaram os ${M.duracao(s.alvo)}. Podes continuar, que o tempo conta na mesma.`); } } pinta(); }, 1000);
addEventListener('storage', e => { if (e.key === KF) { try { s = JSON.parse(e.newValue); } catch { s = null; } M.parte().m === 'foco' ? M.rota() : pilula(); } });

/* ---------- o tempo de facto, ao lado do planeado ---------- */
/* por mundo: plano (blocos da semana), foco (medido) e feito (blocos dados por feitos sem temporizador: conta-se a duração marcada) */
async function semanaReal(seg) {
  const fim = nd(seg, 7); let evs = A.sabidos(seg, fim), falha = ''; if (A.ligado() && A.activos().length) try { const r = await A.entre(seg, fim); evs = r.l; falha = r.falha; } catch {}
  const r = {}, de = m => r[m || '-'] = r[m || '-'] || {plano: 0, foco: 0, feito: 0}; let blocos = 0;
  for (let n = 0; n < 7; n++) { const d = nd(seg, n), x = M.dia(d), fo = Object.values(x.foco || {}), ks = new Set(fo.map(f => f.k).filter(Boolean)), rs = new Set(fo.map(f => f.ref).filter(Boolean));
    for (const f of fo) de(f.m).foco += f.n; for (const b of A.doDia(d, evs)) { de(b.m).plano += b.f - b.i; if (b.feito) { blocos++; if (!ks.has(b.k) && !rs.has(b.ref)) de(b.m).feito += b.f - b.i; } } }
  return {l: Object.entries(r).filter(([m]) => m !== '-' && M.mundo(m)).map(([m, v]) => ({m, ...v, real: v.foco + v.feito})).sort((a, b) => b.real - a.real || b.plano - a.plano), blocos, falha};
}
const barras = (r, so) => {
  const l = so ? r.l.filter(x => x.real) : r.l, mx = Math.max(...l.map(x => Math.max(x.plano, x.real)), 1), p = v => v / mx * 100;
  return l.length ? `<ul class="barras fo-b">${l.map(x => { const m = M.mundo(x.m); return `<li style="--c:${m.c}"><span>${esc(m.nome)}</span><div class="bb" role="img" aria-label="${esc(m.nome)}: ${M.duracao(x.real)} de facto, ${M.duracao(x.plano)} planeadas"><i class="pl" style="width:${p(x.plano)}%"></i><i class="fe" style="width:${p(x.real)}%"></i><i style="width:${p(x.foco)}%"></i></div><b>${x.real ? M.duracao(x.real) : '0'}<small> ${x.plano ? 'de ' + M.duracao(x.plano) : 'sem plano'}</small></b></li>`; }).join('')}</ul><p class="nota fo-leg"><span><i class="t"></i>medido com o temporizador</span><span><i class="fe"></i>blocos dados por feitos</span><span><i class="pl"></i>planeado</span></p>${r.falha ? `<p class="nota">${esc(r.falha)}</p>` : ''}` : '<p class="nota">Ainda não há tempo registado nesta semana. Usa o temporizador, ou marca os blocos da agenda como feitos.</p>';
};
const segDe = (d = new Date()) => M.iso(M.mais(d, 1 - M.diaSem(d)));
M.tempoReal = async (el, seg = segDe(), so) => { if (!el) return; const r = await semanaReal(seg); if (el.isConnected) el.innerHTML = barras(r, so); return r; };

/* ---------- a página do foco ---------- */
M.paginas = M.paginas || {};
M.paginas.foco = el => {
  const m = s && M.mundo(s.m); let alvo = M.cfg('focoMin', 25);
  if (!s) {
    const b = A.agora().actual, t = M.porFazer().filter(x => !x.auto && x.dia && x.dia <= hoje() || x.marcado?.d === hoje()), l = [...(b ? [{t: b.t, m: b.m, k: b.k, ref: b.ref, sub: `na agenda até às ${M.hora(b.f)}`, dur: Math.max(5, Math.round(b.f - M.agoraMin()))}] : []), ...t.filter(x => x.ref !== b?.ref), ...T.proximos()].slice(0, 8);
    el.innerHTML = `<section class="pagina fo"><header class="pg-t"><h1>Modo foco</h1></header><div class="duas l"><div class="cartao"><h2>Em que vais pegar?</h2><div class="chips" data-alvo role="group" aria-label="Quanto tempo"></div><ul class="tf-l fo-e">${l.map((x, i) => `<li style="--c:${M.mundo(x.m)?.c || '#8a8577'}"><button class="tf-t" data-i="${i}"><b>${esc(x.t)}</b><small>${esc([M.mundo(x.m)?.nome, x.sub].filter(Boolean).join(' · '))}</small></button><button class="bt" data-i="${i}" tabindex="-1" aria-hidden="true">${ic('tocar')}</button></li>`).join('')}</ul><form class="form"><label>Outra coisa<input name="t" maxlength="120" placeholder="ler o capítulo 3" required></label><div class="acoes"><select name="m" aria-label="Mundo"><option value="">Nenhum mundo</option>${M.todos().map(y => `<option value="${esc(y.id)}">${esc(y.nome)}</option>`).join('')}</select><button class="bt cheio">${ic('tocar')} Começar</button></div></form></div><div class="cartao"><h2>Esta semana, de facto e planeado</h2><div data-real><p class="nota">A somar…</p></div></div></div></section>`;
    const pA = () => { $('[data-alvo]', el).innerHTML = [15, 25, 45, 60, 90].map(n => `<button data-n="${n}" aria-pressed="${n === alvo}">${M.duracao(n)}</button>`).join(''); }; pA(); M.tempoReal($('[data-real]', el));
    const f = $('form', el); let mexeu = false; f.m.onchange = () => { mexeu = true; }; f.t.oninput = () => { if (!mexeu) f.m.value = M.captura.percebe(f.t.value).m; };
    f.onsubmit = e => { e.preventDefault(); const v = M.campos(f); if (v.t.trim()) comeca({t: v.t.trim(), m: v.m, alvo}); };
    el.firstElementChild.onclick = e => { const y = e.target.closest('button')?.dataset; if (y?.n) { alvo = +y.n; M.poeCfg('focoMin', alvo); pA(); } else if (y?.i) { const x = l[+y.i]; comeca({t: x.t, m: x.m, k: x.k, ref: x.ref, alvo}); } };
    return;
  }
  const tarefa = s.ref || s.k;
  el.innerHTML = `<section class="fo-g" style="${m ? M.cores(m) : '--c:#1d1b18;--t:#fff'}"><p>${esc(m?.nome || 'Foco')}</p><h1>${esc(s.t)}</h1><div class="fo-r" role="timer"></div><div class="fo-bar"><i></i></div><p data-q></p><div class="acoes"><button class="bt" data-p></button><button class="bt" data-m>Mais 10 min</button>${tarefa ? `<button class="bt cheio" data-ok>${ic('certo')} Está feito</button>` : ''}<button class="bt${tarefa ? '' : ' cheio'}" data-f>${tarefa ? 'Parar por agora' : 'Terminar'}</button></div>${m ? `<a class="lig" href="#${esc(m.id)}">Entrar em ${esc(m.nome)}, com o tempo a contar</a>` : ''}</section>`;
  const cx = el.firstElementChild; pinta = () => { if (!s || !cx.isConnected) return; $('.fo-r', cx).textContent = texto(); $('.fo-bar i', cx).style.width = Math.min(100, passou() / s.alvo / .6) + '%'; $('[data-q]', cx).textContent = s.pausa ? 'Em pausa' : `${M.duracao(s.alvo)}, desde as ${M.hora(new Date(s.ini).getHours() * 60 + new Date(s.ini).getMinutes())}`; const h = `${ic(s.pausa ? 'tocar' : 'pausa')} ${s.pausa ? 'Continuar' : 'Pausa'}`, b = $('[data-p]', cx); if (b.dataset.v !== String(s.pausa)) { b.dataset.v = s.pausa; b.innerHTML = h; } };
  pinta(); pil.hidden = true; M.aoSair(() => { pinta = () => pilula(); setTimeout(pilula, 0); });
  cx.onclick = e => { const b = e.target.closest('button')?.dataset; if (!b) return; if ('p' in b) pausa(); else if ('m' in b) { s.alvo += 10; tocou = false; guarda(); pinta(); } else if ('ok' in b) acaba(true); else if ('f' in b) acaba(false); };
  M.teclas = e => { if (e.key !== ' ' || e.target.closest?.('button,a')) return false; pausa(); return true; };
};
M.foco = {comeca, pausa, acaba, activo: () => s && {...s, seg: passou()}};

/* ---------- a revisão da semana ---------- */
const semanas = () => M.le('estado/semanas', {}), chave = seg => M.semana(M.deIso(seg));
const poeSem = (k, v) => M.junta('estado/semanas', {[k]: {...(semanas()[k] || {}), ...v}});
/* de quinta a domingo revê-se a semana que está a acabar; de segunda a quarta, a que acabou */
const qual = () => { const a = segDe(), r = M.diaSem() >= 4 ? a : nd(a, -7); return {rev: r, prox: nd(r, 7)}; };
const feitaPrio = p => !!p.fim || !!(p.ref && !p.ref.startsWith('proj-') && item(p.ref)?.fim);
const vivas = () => (semanas()[chave(segDe())]?.prio || []).filter(p => p?.t);
M.revisao = {
  prioridades: vivas,
  linhas: l => l.map((p, i) => { const f = feitaPrio(p); return `<li class="${f ? 'feito' : ''}" style="--c:${M.mundo(p.m)?.c || '#e0a526'}"><button class="tf-ok" data-pr="${i}" aria-pressed="${f}" aria-label="Marcar «${esc(p.t)}» como feito">${ic('certo')}</button><span class="tf-t"><b>${esc(p.t)}</b></span></li>`; }).join(''),
  marca(i) { const k = chave(segDe()), l = vivas(), p = l[i]; if (!p) return; const f = feitaPrio(p), antes = JSON.parse(JSON.stringify(semanas())); let des = null;
    if (!f && p.ref && T.acha(p.ref)?.t === p.t) des = T.feito(p.ref, true); else if (f && p.ref && item(p.ref)?.fim) M.junta('itens/' + p.ref, {fim: ''});
    poeSem(k, {prio: l.map((x, j) => j === i ? {...x, fim: f ? '' : hoje()} : x)}); if (!f) M.avisa('Uma prioridade feita.', 'Desfazer', () => { M.poe('estado/semanas', antes); des?.(); }); },
  /* aos domingos e às segundas, enquanto não estiver feita */
  convite() { const d = M.diaSem(), {rev} = qual(); return (d === 7 || d === 1) && !semanas()[chave(rev)]?.feita ? `<a class="tf-rev" href="#revisao"><b>Revisão da semana</b><span>Cinco minutos: o que ficou feito, o que passa e até três prioridades.</span>${ic('seta')}</a>` : ''; }
};
M.paginas.revisao = el => {
  const {rev, prox} = qual(), fim = nd(rev, 6), ini = prox > hoje() ? prox : hoje(), kp = chave(prox), dm = d => { const x = M.deIso(d); return `${x.getDate()} de ${M.MESES[x.getMonth()]}`; };
  el.innerHTML = `<section class="pagina rv"><header class="pg-t"><h1>Revisão da semana</h1><p class="nota" style="margin:0">${dm(rev)} a ${dm(fim)}</p></header>
   <div class="cartao"><h2>1. O que ficou feito</h2><div data-f></div><div data-real><p class="nota">A somar as horas…</p></div></div>
   <div class="cartao"><h2>2. O que passa para a semana seguinte</h2><div data-p></div></div>
   <div class="cartao"><h2>3. Até três prioridades, de ${dm(prox)} a ${dm(nd(prox, 6))}</h2><form class="form" data-pr>${[0, 1, 2].map(i => `<label class="rv-p"><span>${i + 1}</span><input name="p${i}" maxlength="140" autocomplete="off" aria-label="Prioridade ${i + 1}"></label>`).join('')}</form><div data-sug></div></div>
   <div class="acoes"><button class="bt cheio" data-fecha-sem>${ic('certo')} Fechar a semana</button><a class="lig" href="#calendario-semana-${ini}">Ver o calendário da semana seguinte</a></div></section>`;
  const raiz = el.firstElementChild, f = $('[data-pr]', raiz), H = hoje(); let ps = [0, 1, 2].map(i => semanas()[kp]?.prio?.[i] || {t: ''}); [0, 1, 2].forEach(i => { f['p' + i].value = ps[i].t || ''; });
  const dentro = d => !!d && d >= rev && d <= fim;
  const feitos = () => {
    const l = [...M.itens('afazer').filter(x => dentro(x.fim) || dentro(x.feita)).map(x => [x.texto, x.m]), ...M.itens('tarefa').filter(x => dentro(x.fim)).map(x => [x.texto, 'investigacao']), ...M.itens('lar').filter(x => dentro(x.feita) || dentro(x.paga) || dentro(x.fim)).map(x => [(x.lista === 'conta' ? 'Pagar ' : '') + x.nome, 'casa'])], pr = (semanas()[chave(rev)]?.prio || []).filter(p => p?.t);
    $('[data-f]', raiz).innerHTML = `${pr.length ? `<p class="tf-r">As prioridades desta semana</p><ul class="rv-f">${pr.map(p => `<li class="${feitaPrio(p) ? 'sim' : ''}">${ic(feitaPrio(p) ? 'certo' : 'relogio')}<span>${esc(p.t)}${feitaPrio(p) ? '' : ' (por fazer)'}</span></li>`).join('')}</ul>` : ''}${l.length ? `<p class="tf-r">${l.length === 1 ? 'Uma tarefa feita' : l.length + ' tarefas feitas'}</p><ul class="rv-f">${l.map(([t, m]) => `<li class="sim" style="--c:${M.mundo(m)?.c || '#8a8577'}">${ic('certo')}<span>${esc(t)}</span></li>`).join('')}</ul>` : '<p>Nenhuma tarefa marcada como feita nesta semana.</p>'}`;
  };
  const pend = () => M.porFazer().filter(x => !x.auto && !x.marcado && x.dia && x.dia <= fim && x.dia < prox);
  const passa = () => {
    const l = pend(); $('[data-p]', raiz).innerHTML = l.length ? `${l.length > 1 ? `<button class="bt" data-todas>${ic('agenda')} Repartir as ${l.length} pelos dias da semana seguinte</button>` : ''}<ul class="linhas">${l.map(x => `<li><span><b>${esc(x.t)}</b><small>${esc([M.mundo(x.m)?.nome, T.prazo(x.dia)].filter(Boolean).join(' · '))}</small></span><button class="bt" data-a="ok" data-r="${esc(x.ref)}">Já está</button><button class="bt cheio" data-a="passa" data-r="${esc(x.ref)}">Passar</button>${x.tipo === 'lar' || x.tipo === 'conta' ? '' : `<button class="bt" data-a="sem" data-r="${esc(x.ref)}">Sem dia</button>`}<button class="ic" data-a="tira" data-r="${esc(x.ref)}" aria-label="Deixar cair «${esc(x.t)}»" title="Deixar cair">${ic('lixo')}</button></li>`).join('')}</ul>` : '<p>Não ficou nada para trás.</p>';
  };
  const sugere = () => { const tem = new Set(ps.map(p => p.t)), l = [...T.proximos(), ...M.porFazer().filter(x => !x.auto && !x.cada)].filter(x => !tem.has(x.t)).slice(0, 8); $('[data-sug]', raiz).innerHTML = l.length && ps.some(p => !p.t) ? `<p class="tf-r">Ideias, do que já tens apontado</p><div class="chips">${l.map(x => `<button data-s="${esc(x.ref)}">${ic('mais')} ${esc(x.t)}</button>`).join('')}</div>` : ''; };
  const guardaP = () => { if (ps.some(p => p.t) || semanas()[kp]?.prio) poeSem(kp, {prio: ps.map(p => ({...p}))}); };
  let t; f.oninput = e => { const i = +e.target.name.slice(1), v = e.target.value; ps[i] = {t: v.trim(), m: M.captura.percebe(v).m}; clearTimeout(t); t = setTimeout(() => { guardaP(); sugere(); }, 500); }; f.onsubmit = e => e.preventDefault(); M.aoSair(() => { clearTimeout(t); if (ps.some((p, i) => p.t !== (semanas()[kp]?.prio?.[i]?.t || ''))) guardaP(); });
  raiz.onclick = e => { const b = e.target.closest('button'); if (!b) return; const x = b.dataset;
    if (x.a) { const y = T.acha(x.r); if (!y) return; if (x.a === 'ok') T.feito(x.r); else if (x.a === 'passa') M.avisa(`Passou ${T.paraQuando(ini)}.`, 'Desfazer', T.muda(x.r, ini)); else if (x.a === 'sem') M.avisa('Fica sem dia marcado.', 'Desfazer', T.muda(x.r, '')); else M.avisa('Tirado da lista.', 'Desfazer', T.comVolta(['itens/' + x.r], () => M.tira('itens/' + x.r))); }
    else if ('todas' in x) { const l = pend(), n = Math.max(1, Math.min(5, Math.round((M.deIso(nd(prox, 5)) - M.deIso(ini)) / 864e5))), des = l.map((y, i) => T.muda(y.ref, nd(ini, i % n))); M.avisa(`${l.length} tarefas repartidas pela semana.`, 'Desfazer', () => des.forEach(d => d())); }
    else if (x.s) { const y = T.acha(x.s), i = ps.findIndex(p => !p.t); if (y && i >= 0) { ps[i] = {t: y.t, m: y.m, ref: y.ref}; f['p' + i].value = y.t; guardaP(); sugere(); } }
    else if ('fechaSem' in x) { clearTimeout(t); guardaP(); poeSem(chave(rev), {feita: hoje()}); const n = ps.filter(p => p.t).length; M.ir('painel'); M.avisa(n ? `Semana fechada, com ${n} ${n > 1 ? 'prioridades' : 'prioridade'} para a seguinte.` : 'Semana fechada.'); } };
  const tudo = () => { feitos(); passa(); sugere(); }; tudo(); M.tempoReal($('[data-real]', raiz), rev); M.quando('itens/', tudo); M.quando('dias/', tudo);
};
const rota = M.rota; M.rota = () => { rota(); pilula(); };
})();
