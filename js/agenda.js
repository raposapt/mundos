/* agenda.js — o plano semanal, os calendários e o que fazer agora. */
(() => {
const M = window.M, A = M.agenda = {};
/* plano neutro para quem abre pela primeira vez; o teu fica em estado/plano */
const TODOS = [1, 2, 3, 4, 5, 6, 7];
const BASE = {aulas: [
  {id: 'b1', d: TODOS, i: '07:45', f: '08:05', m: 'corpo', v: 'seq-manha', t: 'Acordar o corpo'}, {id: 'b2', d: TODOS, i: '08:05', f: '08:20', m: 'rosto', v: 'manha', t: 'Higiene da manhã'},
  {id: 'b3', d: TODOS, i: '19:30', f: '20:15', m: 'cozinha', v: 'hoje', t: 'Jantar e marmita'}, {id: 'b4', d: TODOS, i: '22:45', f: '23:10', m: 'rosto', v: 'noite', t: 'Rotina da noite'}, {id: 'b5', d: TODOS, i: '23:10', f: '23:45', m: 'leitura', t: 'Ler'}], ferias: [], leve: [], pausas: [], leves: []};
A.plano = () => M.le('estado/plano') || BASE;
const dentro = (d, l) => (l || []).some(x => Array.isArray(x) ? d >= x[0] && d <= x[1] : x === d);
A.modo = d => { const p = A.plano(); return dentro(d, p.leves) && p.leve?.length ? 'leve' : dentro(d, p.pausas) && p.ferias?.length ? 'ferias' : 'aulas'; };
A.nomeModo = {aulas: 'Semana de aulas', ferias: 'Férias', leve: 'Dia leve'};

/* ---------- calendários ----------
   Dentro do Claude lêem-se pelo conector da Google Agenda. No site, cada calendário traz a sua ligação (lig), e podem ser de várias contas e de vários serviços. */
const CAL = 'Google Calendar', CLAUDE = !!window.claude?.use, L = M.lig; let ev = [];
try { ev = JSON.parse(localStorage.getItem('mundos1cal')) || []; } catch {}
A.eventos = () => ev;
/* repõe os compromissos vindos de uma cópia de segurança: é assim que a cópia local vê a tua agenda */
A.repoe = l => { if (!Array.isArray(l)) return 0; ev = l; try { localStorage.setItem('mundos1cal', JSON.stringify(ev)); } catch {} A.lido = Date.now(); A.pinta(); return ev.length; };
A.cfg = () => M.le('estado/agenda') || {calendarios: CLAUDE ? [{id: 'primary', n: 'O meu calendário', on: true, agenda: true}] : [], series: {}};
const REGRAS = [[/jiu|bjj|bbj/i, 'jiujitsu'], [/fut|t[ée]nis|ping/i, 'tenis'], [/ensaio|coro|concerto/i, 'coro'], [/guitarr|piano|violin|violoncel|flauta|acorde[ãa]o/i, 'instrumentos'], [/lindy|swing|dan[çc]a|salsa|forr[oó]|flamenc/i, 'danca'], [/\baula|escola|turma|reuni[ãa]o de/i, 'ensino'], [/jantar|almo[çc]o/i, 'conversa']];
const mundoDe = (e, c) => c?.m || REGRAS.find(r => r[0].test(e.t))?.[1] || '';
/* os que este aparelho consegue ler agora */
A.activos = () => A.cfg().calendarios.filter(c => c.on && (CLAUDE ? !c.lig : c.lig && L?.uma(c.lig)));
/* os de outro aparelho, ou de uma conta que caducou */
A.porLigar = () => CLAUDE ? [] : [...new Set(A.cfg().calendarios.filter(c => c.on && c.lig && !L?.uma(c.lig)).map(c => c.lig))];
const doClaude = async (c, de, ate) => {
  const l = []; let pag = '';
  do {
    const r = await M.liga.chama(CAL, 'list_events', {...(c.id === 'primary' ? {} : {calendarId: c.id}), startTime: de + 'T00:00:00', endTime: ate + 'T00:00:00', orderBy: 'startTime', pageSize: 150, ...(pag ? {pageToken: pag} : {})}, {cache: {staleTime: 60000, gcTime: 6e5}});
    l.push(...(r?.events || [])); pag = r?.nextPageToken;
  } while (pag && l.length < 2000);
  return l.filter(x => x.status !== 'cancelled' && x.start).map(x => { const h = x.start.dateTime; return {id: x.id, uid: x.iCalUID, t: x.summary, l: x.location, u: x.htmlLink, desc: x.description, reuniao: x.hangoutLink, todo: !h, ini: h ? new Date(h) : x.start.date, fim: h ? new Date(x.end?.dateTime || h) : x.end?.date}; });
};
/* um compromisso que passa por vários dias dá uma linha por dia; os de dia inteiro acabam na véspera do fim */
const dias = (x, de, ate) => {
  if (x.todo) { const s = [], f = x.fim && x.fim > x.ini ? x.fim : M.iso(M.mais(M.deIso(x.ini), 1)); for (let d = x.ini > de ? x.ini : de; d < f && d < ate; d = M.iso(M.mais(M.deIso(d), 1))) s.push({d, todo: true}); return s; }
  const d = M.iso(x.ini), i = x.ini.getHours() * 60 + x.ini.getMinutes(); return d >= de && d < ate ? [{d, i, f: Math.max(i + 10, i + Math.round((x.fim - x.ini) / 6e4))}] : [];
};
const sala = t => (String(t || '').match(/https:\/\/(?:[\w-]+\.)*(?:zoom\.us|teams\.microsoft\.com|teams\.live\.com|meet\.google\.com|webex\.com|whereby\.com)\/[^\s<>"')]+/i) || [])[0] || '';
const ordena = l => l.sort((x, y) => (x.d + String(x.i ?? 0).padStart(4, 0)).localeCompare(y.d + String(y.i ?? 0).padStart(4, 0)));
/* lê vários calendários entre duas datas; ate(c) diz até quando se lê cada um */
const leTodos = async (cals, de, ate) => {
  const out = [], maus = new Set(), falhas = new Map(); let erro = null, bons = 0;
  await Promise.all(cals.map(async (c, n) => {
    try {
      const fim = ate(c), l = c.lig ? L.uma(c.lig) : null, r = c.lig ? await L.f(l).agenda.eventos(l, c.id, de, fim) : await doClaude(c, de, fim);
      bons++; for (const x of r) { if (/\[mundos\]/.test(x.desc || '')) continue;
        for (const q of dias(x, de, fim)) { const e = {id: x.id, t: String(x.t || 'Sem título').trim(), l: x.l || '', u: x.u || '', c: c.id, cn: c.n, ag: c.agenda !== false, ...q}, r2 = x.reuniao || sala(x.l) || sala(x.desc); if (c.lig) e.lg = c.lig; if (c.cor) e.cor = c.cor; if (r2) e.r = r2; e.m = mundoDe(e, c); out.push({e, n, k: `${x.uid || e.t.toLowerCase()}|${e.d}|${e.i ?? ''}`}); } }
    } catch (x) { erro = x; maus.add(`${c.lig || ''}|${c.id}`); if (c.lig) falhas.set(c.lig, x); console.warn('calendário', c.n, x); }
  }));
  /* o mesmo compromisso em dois calendários aparece uma vez: fica o que está na agenda e, entre iguais, o do primeiro calendário da lista */
  const um = new Map(); for (const o of out.sort((a, b) => b.e.ag - a.e.ag || a.n - b.n)) { const v = um.get(o.k); if (!v) um.set(o.k, o); else { if (!v.e.m && o.e.m) v.e.m = o.e.m; if (!v.e.l && o.e.l) v.e.l = o.e.l; } }
  return {l: [...um.values()].map(o => o.e), maus, falhas, erro, bons};
};
A.carrega = async () => {
  const hoje = new Date(); hoje.setHours(0, 0, 0, 0); const de = M.iso(hoje), cals = A.activos(), {l, maus, falhas, erro, bons} = await leTodos(cals, de, c => M.iso(M.mais(hoje, c.dias || 9)));
  A.falhas = falhas; if (bons || !cals.length) {
    if (CLAUDE) M.liga.pode(CAL); const antes = ev.filter(e => maus.has(`${e.lg || ''}|${e.c}`) && e.d >= de);   /* de um calendário que hoje não respondeu, fica o que já se sabia */
    ev = ordena([...l, ...antes]); try { localStorage.setItem('mundos1cal', JSON.stringify(ev)); } catch {} A.lido = Date.now(); }
  A.falha = erro?.pt || ''; A.pinta(); if (erro && !bons) throw erro; return ev.length;
};
/* os compromissos da agenda entre duas datas (a segunda fica de fora), para as vistas de semana, mês e ano.
   Ficam em memória 5 minutos; o que um calendário não disse completa-se com o que já se sabia dos próximos dias. */
const lidos = new Map();
A.entre = (de, ate) => {
  const cals = A.activos().filter(c => c.agenda !== false), k = JSON.stringify([de, ate, cals.map(c => [c.lig, c.id])]), v = lidos.get(k); if (v && Date.now() - v.q < 3e5) return v.p;
  const p = leTodos(cals, de, () => ate).then(({l, maus, erro}) => { if (erro) lidos.delete(k); return {l: ordena([...l, ...A.sabidos(de, ate).filter(e => maus.has(`${e.lg || ''}|${e.c}`))]), falha: erro ? erro.pt || 'Um dos calendários não respondeu.' : ''}; });
  if (lidos.size > 30) lidos.clear(); lidos.set(k, {q: Date.now(), p}); return p;
};
A.sabidos = (de, ate) => ev.filter(e => e.d >= de && e.d < ate);
A.ligado = () => CLAUDE ? M.liga.jaPode(CAL) : A.activos().length > 0;
A.arranca = () => { const vai = () => A.ligado() && A.carrega().catch(e => { A.falha = e.pt; }); vai(); setInterval(() => document.visibilityState === 'visible' && vai(), 6e5); if (!CLAUDE) document.addEventListener('visibilitychange', () => { if (!document.hidden && Date.now() - (A.lido || 0) > 3e5) vai(); }); };
/* no site, onde se escrevem os compromissos novos: um calendário só, escolhido pela pessoa */
A.escreveEm = () => { const e = A.cfg().escreve; return e && L?.uma(e.lig) ? e : null; };
const cria = async e => { if (CLAUDE) { const r = await M.liga.chama(CAL, 'create_event', {summary: e.t, startTime: e.ini, endTime: e.fim, description: e.desc, ...(e.regra ? {recurrenceData: ['RRULE:' + e.regra]} : {}), overrideReminders: [{method: 'popup', minutes: e.aviso || 5}]}); return r?.id; }
  const x = A.escreveEm(); if (!x) throw {code: 'sem', pt: 'Escolhe primeiro em que calendário se escreve, em Definições, Ligações.'}; const l = L.uma(x.lig); return L.f(l).agenda.cria(l, x.id, {fuso: L.fuso(), ...e}); };
const apaga = async (id, onde) => { if (CLAUDE) { try { await M.liga.chama(CAL, 'delete_event', {eventId: id}); } catch (e) { if (e.code !== 'tool_error') throw e; } return; } const x = onde || A.escreveEm(), l = L.uma(x?.lig); if (!l) throw {code: 'sem', pt: 'O calendário onde estas séries foram escritas não está ligado neste aparelho.'}; await L.f(l).agenda.apaga(l, x.id, id); };

/* ---------- o dia ---------- */
A.doDia = (d = M.iso(), evs = ev) => {
  const p = A.plano(), dia = M.dia(d), ds = M.diaSem(M.deIso(d)), s = A.cfg().series || {};
  const cal = evs.filter(e => e.d === d && !e.todo && e.ag && !s[e.t]?.x), mu = e => s[e.t]?.m || e.m, tem = new Set(cal.map(mu).filter(Boolean));
  let l = (p[A.modo(d)] || []).filter(b => b.d.includes(ds) && !(b.fx && tem.has(b.m))).map(b => ({...b, k: b.id, i: M.min(b.i), f: M.min(b.f)}));
  l.push(...(dia.extra || []).map(b => ({...b, k: b.id, i: M.min(b.i), f: M.min(b.f), extra: true})));
  l.push(...cal.map(e => ({k: 'c' + e.id.replace(/[^\w]/g, ''), i: e.i, f: e.f, m: mu(e), t: e.t, n: e.l, u: e.u, cal: e.cn, ...(e.l ? {l: e.l} : {}), ...(e.r ? {r: e.r} : {}), ...(e.cor ? {cor: e.cor} : {}), ...(mu(e) === 'instrumentos' && M.ins?.qual(e.t) ? {v: 'hoje-' + M.ins.qual(e.t)} : {})})));
  l = l.filter(b => !dia.saltado?.[b.k]).map(b => { const h = dia.hora?.[b.k]; if (h) { b.i = h[0]; b.f = h[1]; } if (b.f <= b.i) b.f += 1440; b.feito = dia.feito?.[b.k] || (b.ref && A.refFeita?.(b.ref, d)) || undefined; const x = M.dossiers?.doBloco(b, d); if (x) b.dos = x; else delete b.dos; return b; });
  return l.sort((a, b) => a.i - b.i || a.f - b.f);
};
A.todoDia = (d = M.iso(), evs = ev) => { const s = A.cfg().series || {}; return evs.filter(e => e.d === d && e.todo && e.ag && !s[e.t]?.x).map(e => s[e.t]?.m ? {...e, m: s[e.t].m} : e); };
/* o tipo de cada coisa é o mundo dela; sem mundo, é o calendário de onde vem, com a cor dele ou uma destas */
const OUTRAS = ['#2f7499', '#7a5bab', '#47793b', '#8f6118', '#a04d73', '#367c78'], claro = h => { const [r, g, b] = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)); return r * .299 + g * .587 + b * .114 > 150; };
A.tipo = b => { const m = M.mundo(b.m), n = b.cal || b.cn; if (m) return {k: m.id, n: m.nome, c: m.c, t: m.t || '#fff'}; if (!n) return {k: '~', n: 'Sem tipo', c: '#6f6a5e', t: '#fff'};
  const c = /^#[0-9a-f]{6}$/i.test(b.cor || '') ? b.cor : OUTRAS[[...n].reduce((a, x) => (a * 31 + x.codePointAt(0)) % 997, 7) % OUTRAS.length]; return {k: '~' + n, n, c, t: claro(c) ? '#1d1b18' : '#fff'}; };
A.cor = b => { const x = A.tipo(b); return `--c:${x.c};--t:${x.t}`; };
/* muda o tipo de todos os compromissos com este nome; sem mundo, volta a ser escolhido pelo nome e pelo calendário */
A.poeTipo = (t, m) => { const c = JSON.parse(JSON.stringify(A.cfg())); c.series = c.series || {}; const s = c.series[t] = c.series[t] || {}; if (m) s.m = m; else delete s.m; if (!Object.keys(s).length) delete c.series[t]; M.poe('estado/agenda', c); };
A.agora = () => {
  const l = A.doDia(), t = M.agoraMin(); let actual = l.filter(b => b.i <= t && b.f > t && !b.feito).sort((a, b) => b.i - a.i)[0];
  const seguinte = l.find(b => b.i > (actual ? actual.i : t) - (actual ? 0 : .01) && !b.feito && b !== actual) || null; return {l, t, actual: actual || null, seguinte};
};
A.rota = b => { if (b.dos && M.dossiers.le(b.dos)) return M.dossiers.rota(b.dos); if (!b.m) return b.u || ''; const p = M.pos(b.m); return '#' + (b.v ? `${b.m}-${b.v}` : p?.h && Date.now() - p.ts < 14 * 864e5 ? p.h.replace(/^#/, '') : b.m); };
A.faz = (k, v = true) => { M.mudaDia(x => { x.feito = x.feito || {}; if (v) x.feito[k] = Date.now(); else delete x.feito[k]; }); A.aoFazer?.(k, v); };   /* aoFazer (tarefas.js): a tarefa a que o bloco pertence vai atrás */
A.salta = k => { M.mudaDia(x => { (x.saltado = x.saltado || {})[k] = 1; }); M.avisa('Tirado de hoje.', 'Desfazer', () => M.mudaDia(x => { delete x.saltado[k]; })); };
A.move = (b, i, f) => M.mudaDia(x => { (x.hora = x.hora || {})[b.k] = [i, f]; });
/* termina o bloco e passa ao seguinte com um clique */
A.seguir = () => { const {actual, seguinte} = A.agora(); if (actual) A.faz(actual.k); if (seguinte) { const r = A.rota(seguinte); if (r.startsWith('#')) return M.ir(r); if (r) return M.avisa(`A seguir: ${seguinte.t}, às ${M.hora(seguinte.i)}.`); } if (!seguinte) M.avisa('Não há mais nada na agenda de hoje.'); M.ir('painel'); };
A.pinta = () => { for (const f of A.ouve || []) f(); };

/* janela acesa: mundos por onde passaste hoje */
A.acesos = (d = M.iso()) => { const x = M.dia(d), s = new Set(Object.entries(x.min || {}).filter(e => e[1] >= 3).map(e => e[0])); for (const b of A.doDia(d)) if (b.feito && b.m) s.add(b.m); return s; };

/* ---------- editar um bloco ---------- */
const DS = ['S', 'T', 'Q', 'Q', 'S', 'S', 'D'], DN = ['segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado', 'domingo'];
A.edita = (b, o = {}) => {
  const novo = !b, modo = o.modo || A.modo(o.d || M.iso()), x = b || {t: '', m: o.m ?? 'corpo', i: o.i ?? 9 * 60, f: o.f ?? 10 * 60, d: [o.ds || M.diaSem()]};
  const soHoje = o.hoje, num = v => typeof v === 'number' ? M.hora(v) : v;
  M.folha(novo ? 'Novo bloco' : 'Mudar bloco', `<form class="form"><label>O que é<input name="t" required maxlength="80" value="${M.esc(x.t)}" autofocus></label>
   <label>Mundo<select name="m">${M.todos().map(m => `<option value="${m.id}" ${m.id === x.m ? 'selected' : ''}>${M.esc(m.nome)}</option>`).join('')}<option value="" ${x.m ? '' : 'selected'}>Nenhum</option></select></label>
   <div class="par"><label>Início<input name="i" type="time" required value="${num(x.i)}"></label><label>Fim<input name="f" type="time" required value="${num(x.f)}"></label></div>
   ${soHoje ? '' : `<fieldset><legend>Dias</legend><div class="dias7">${DS.map((n, i) => `<label title="${DN[i]}"><input type="checkbox" name="d${i + 1}" ${x.d?.includes(i + 1) ? 'checked' : ''}><span>${n}</span></label>`).join('')}</div></fieldset>`}
   <label>Nota<input name="n" maxlength="140" value="${M.esc(x.n || '')}"></label>
   <div class="acoes"><button class="bt cheio">Guardar</button>${novo ? '' : `<button type="button" class="bt" data-apaga>${M.ic('lixo')} Apagar</button>`}</div></form>`, (el, fecha) => {
    el.querySelector('form').onsubmit = e => {
      e.preventDefault(); const f = M.campos(e.target), d = TODOS.filter(n => f['d' + n]); if (!soHoje && !d.length) return M.avisa('Escolhe pelo menos um dia.');
      const y = {id: x.id || 'n' + Date.now().toString(36), t: f.t.trim(), m: f.m, i: f.i, f: f.f, n: f.n.trim(), ...(x.v && f.m === x.m ? {v: x.v} : {}), ...(x.fx ? {fx: 1} : {}), ...(x.dos ? {dos: x.dos} : {}), ...(x.ref ? {ref: x.ref} : {})};
      if (soHoje) M.mudaDia(q => { q.extra = [...(q.extra || []).filter(z => z.id !== y.id), y]; }, o.d);
      else { const p = JSON.parse(JSON.stringify(A.plano())); y.d = d; p[modo] = [...(p[modo] || []).filter(z => z.id !== y.id), y]; M.poe('estado/plano', p); }
      fecha(); };
    el.querySelector('[data-apaga]')?.addEventListener('click', () => { const antes = JSON.stringify(A.plano()); if (soHoje) M.mudaDia(q => { q.extra = (q.extra || []).filter(z => z.id !== x.id); }, o.d); else { const p = JSON.parse(antes); p[modo] = p[modo].filter(z => z.id !== x.id); M.poe('estado/plano', p); M.avisa('Bloco apagado.', 'Desfazer', () => M.poe('estado/plano', JSON.parse(antes))); } fecha(); });
  });
};

/* ---------- mandar o plano para a Google Agenda, com ligação directa a cada mundo ---------- */
A.exporta = async (modo, blocos, diz) => {
  const base = CLAUDE ? M.cfg('link', '') : location.origin === 'null' ? '' : location.href.split(/[?#]/)[0], p = A.plano(), hoje = new Date(); hoje.setHours(0, 0, 0, 0); const BY = ['', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA', 'SU'];
  /* começa no primeiro dia em que este modo se aplica e pára na véspera da pausa seguinte */
  let ini = null, fim = null; for (let n = 0; n < 260; n++) { const d = M.iso(M.mais(hoje, n)), m = A.modo(d); if (!ini && m === modo) ini = d; if (ini && m !== modo && m !== 'leve') { fim = M.iso(M.mais(hoje, n - 1)); break; } }
  if (!ini) throw {pt: 'Este plano não se aplica a nenhum dia próximo.'}; fim = fim || M.iso(M.mais(M.deIso(ini), 120));
  let n = 0; const feitos = [];
  for (const b of blocos) {
    let d = M.deIso(ini); while (!b.d.includes(M.diaSem(d))) d = M.mais(d, 1); const dia = M.iso(d); if (dia > fim) continue;
    const vira = M.min(b.f) <= M.min(b.i), link = base && b.m ? `${base}#${b.m}${b.v ? '-' + b.v : ''}` : '';
    const id = await cria({t: b.t, ini: `${dia}T${b.i}:00`, fim: `${vira ? M.iso(M.mais(d, 1)) : dia}T${b.f}:00`, desc: `${link ? `<a href="${link}">Abrir no painel</a><br>${link}<br>` : ''}${b.n || ''}<br>[mundos]`, regra: `FREQ=WEEKLY;BYDAY=${b.d.map(x => BY[x]).join(',')};UNTIL=${fim.replace(/-/g, '')}T235959Z`, aviso: 5});
    n++; if (id) feitos.push(id); diz(n, blocos.length); await new Promise(k => setTimeout(k, 250));
  }
  if (CLAUDE) M.liga.pode(CAL); M.junta('estado/agenda', {...A.cfg(), exportado: {...(A.cfg().exportado || {}), [modo]: {quando: Date.now(), ids: feitos, ini, fim, ...(CLAUDE ? {} : {onde: A.escreveEm()})}}}); return {n, ini, fim};
};
A.desexporta = async (modo, diz) => { const x = A.cfg().exportado?.[modo]; if (!x) return 0; let n = 0; for (const id of x.ids) { await apaga(id, x.onde); n++; diz(n, x.ids.length); } const c = A.cfg(); delete c.exportado[modo]; M.poe('estado/agenda', {...c}); return n; };
})();
