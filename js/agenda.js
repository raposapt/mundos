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

/* ---------- calendários Google ---------- */
const CAL = 'Google Calendar'; let ev = [];
try { ev = JSON.parse(localStorage.getItem('mundos1cal')) || []; } catch {}
A.eventos = () => ev;
/* repõe os compromissos vindos de uma cópia de segurança: é assim que a cópia local vê a tua agenda */
A.repoe = l => { if (!Array.isArray(l)) return 0; ev = l; try { localStorage.setItem('mundos1cal', JSON.stringify(ev)); } catch {} A.lido = Date.now(); A.pinta(); return ev.length; };
A.cfg = () => M.le('estado/agenda') || {calendarios: [{id: 'primary', n: 'O meu calendário', on: true, agenda: true}], series: {}};
const REGRAS = [[/jiu|bjj|bbj/i, 'jiujitsu'], [/fut|t[ée]nis|ping/i, 'tenis'], [/ensaio|coro|concerto/i, 'coro'], [/guitarr|piano|violin|violoncel|flauta|acorde[ãa]o/i, 'instrumentos'], [/lindy|swing|dan[çc]a|salsa|forr[oó]|flamenc/i, 'danca'], [/\baula|escola|turma|reuni[ãa]o de/i, 'ensino'], [/jantar|almo[çc]o/i, 'conversa']];
const mundoDe = (e, c) => A.cfg().series?.[e.t]?.m || c?.m || REGRAS.find(r => r[0].test(e.t))?.[1] || '';
A.carrega = async () => {
  const hoje = new Date(); hoje.setHours(0, 0, 0, 0); const de = M.iso(hoje), cals = A.cfg().calendarios.filter(c => c.on), out = []; let erro = null, bons = 0;
  await Promise.all(cals.map(async c => {
    try {
      const r = await M.liga.chama(CAL, 'list_events', {...(c.id === 'primary' ? {} : {calendarId: c.id}), startTime: de + 'T00:00:00', endTime: M.iso(M.mais(hoje, c.dias || 9)) + 'T00:00:00', orderBy: 'startTime', pageSize: 150}, {cache: {staleTime: 60000, gcTime: 6e5}});
      bons++; for (const x of r?.events || []) {
        if (x.status === 'cancelled' || /\[mundos\]/.test(x.description || '')) continue;
        const dt = x.start?.dateTime, a = dt ? new Date(dt) : null, b = dt ? new Date(x.end.dateTime) : null, e = {id: x.id, t: String(x.summary || 'Sem título').trim(), l: x.location || '', u: x.htmlLink || '', c: c.id, cn: c.n, ag: c.agenda !== false};
        if (a) { e.d = M.iso(a); e.i = a.getHours() * 60 + a.getMinutes(); e.f = Math.max(e.i + 10, e.i + Math.round((b - a) / 6e4)); } else { e.d = x.start?.date; e.todo = true; }
        e.m = mundoDe(e, c); if (e.d) out.push(e);
      }
    } catch (x) { erro = x; }
  }));
  if (bons) { M.liga.pode(CAL); ev = out.sort((x, y) => (x.d + String(x.i ?? 0).padStart(4, 0)).localeCompare(y.d + String(y.i ?? 0).padStart(4, 0))); try { localStorage.setItem('mundos1cal', JSON.stringify(ev)); } catch {} A.lido = Date.now(); A.pinta(); }
  if (erro && !bons) throw erro; return ev.length;
};
A.ligado = () => M.liga.jaPode(CAL);
A.arranca = () => { if (A.ligado()) { A.carrega().catch(e => { A.falha = e.pt; }); setInterval(() => document.visibilityState === 'visible' && A.carrega().catch(() => {}), 6e5); } };

/* ---------- o dia ---------- */
A.doDia = (d = M.iso()) => {
  const p = A.plano(), dia = M.dia(d), ds = M.diaSem(M.deIso(d)), s = A.cfg().series || {};
  const cal = ev.filter(e => e.d === d && !e.todo && e.ag && !s[e.t]?.x), tem = new Set(cal.map(e => e.m).filter(Boolean));
  let l = (p[A.modo(d)] || []).filter(b => b.d.includes(ds) && !(b.fx && tem.has(b.m))).map(b => ({...b, k: b.id, i: M.min(b.i), f: M.min(b.f)}));
  l.push(...(dia.extra || []).map(b => ({...b, k: b.id, i: M.min(b.i), f: M.min(b.f), extra: true})));
  l.push(...cal.map(e => ({k: 'c' + e.id.replace(/[^\w]/g, ''), i: e.i, f: e.f, m: e.m, t: e.t, n: e.l, u: e.u, cal: e.cn, ...(e.m === 'instrumentos' && M.ins?.qual(e.t) ? {v: 'hoje-' + M.ins.qual(e.t)} : {})})));
  l = l.filter(b => !dia.saltado?.[b.k]).map(b => { const h = dia.hora?.[b.k]; if (h) { b.i = h[0]; b.f = h[1]; } if (b.f <= b.i) b.f += 1440; b.feito = dia.feito?.[b.k]; const x = M.dossiers?.doBloco(b, d); if (x) b.dos = x; else delete b.dos; return b; });
  return l.sort((a, b) => a.i - b.i || a.f - b.f);
};
A.todoDia = (d = M.iso()) => ev.filter(e => e.d === d && e.todo && e.ag && !A.cfg().series?.[e.t]?.x);
A.agora = () => {
  const l = A.doDia(), t = M.agoraMin(); let actual = l.filter(b => b.i <= t && b.f > t && !b.feito).sort((a, b) => b.i - a.i)[0];
  const seguinte = l.find(b => b.i > (actual ? actual.i : t) - (actual ? 0 : .01) && !b.feito && b !== actual) || null; return {l, t, actual: actual || null, seguinte};
};
A.rota = b => { if (b.dos && M.dossiers.le(b.dos)) return M.dossiers.rota(b.dos); if (!b.m) return b.u || ''; const p = M.pos(b.m); return '#' + (b.v ? `${b.m}-${b.v}` : p?.h && Date.now() - p.ts < 14 * 864e5 ? p.h.replace(/^#/, '') : b.m); };
A.faz = (k, v = true) => M.mudaDia(x => { x.feito = x.feito || {}; if (v) x.feito[k] = Date.now(); else delete x.feito[k]; });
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
  const novo = !b, modo = o.modo || A.modo(o.d || M.iso()), x = b || {t: '', m: 'corpo', i: o.i ?? 9 * 60, f: o.f ?? 10 * 60, d: [o.ds || M.diaSem()]};
  const soHoje = o.hoje, num = v => typeof v === 'number' ? M.hora(v) : v;
  M.folha(novo ? 'Novo bloco' : 'Mudar bloco', `<form class="form"><label>O que é<input name="t" required maxlength="80" value="${M.esc(x.t)}" autofocus></label>
   <label>Mundo<select name="m">${M.todos().map(m => `<option value="${m.id}" ${m.id === x.m ? 'selected' : ''}>${M.esc(m.nome)}</option>`).join('')}<option value="" ${x.m ? '' : 'selected'}>Nenhum</option></select></label>
   <div class="par"><label>Início<input name="i" type="time" required value="${num(x.i)}"></label><label>Fim<input name="f" type="time" required value="${num(x.f)}"></label></div>
   ${soHoje ? '' : `<fieldset><legend>Dias</legend><div class="dias7">${DS.map((n, i) => `<label title="${DN[i]}"><input type="checkbox" name="d${i + 1}" ${x.d?.includes(i + 1) ? 'checked' : ''}><span>${n}</span></label>`).join('')}</div></fieldset>`}
   <label>Nota<input name="n" maxlength="140" value="${M.esc(x.n || '')}"></label>
   <div class="acoes"><button class="bt cheio">Guardar</button>${novo ? '' : `<button type="button" class="bt" data-apaga>${M.ic('lixo')} Apagar</button>`}</div></form>`, (el, fecha) => {
    el.querySelector('form').onsubmit = e => {
      e.preventDefault(); const f = M.campos(e.target), d = TODOS.filter(n => f['d' + n]); if (!soHoje && !d.length) return M.avisa('Escolhe pelo menos um dia.');
      const y = {id: x.id || 'n' + Date.now().toString(36), t: f.t.trim(), m: f.m, i: f.i, f: f.f, n: f.n.trim(), ...(x.v && f.m === x.m ? {v: x.v} : {}), ...(x.fx ? {fx: 1} : {}), ...(x.dos ? {dos: x.dos} : {})};
      if (soHoje) M.mudaDia(q => { q.extra = [...(q.extra || []).filter(z => z.id !== y.id), y]; }, o.d);
      else { const p = JSON.parse(JSON.stringify(A.plano())); y.d = d; p[modo] = [...(p[modo] || []).filter(z => z.id !== y.id), y]; M.poe('estado/plano', p); }
      fecha(); };
    el.querySelector('[data-apaga]')?.addEventListener('click', () => { const antes = JSON.stringify(A.plano()); if (soHoje) M.mudaDia(q => { q.extra = (q.extra || []).filter(z => z.id !== x.id); }, o.d); else { const p = JSON.parse(antes); p[modo] = p[modo].filter(z => z.id !== x.id); M.poe('estado/plano', p); M.avisa('Bloco apagado.', 'Desfazer', () => M.poe('estado/plano', JSON.parse(antes))); } fecha(); });
  });
};

/* ---------- mandar o plano para a Google Agenda, com ligação directa a cada mundo ---------- */
A.exporta = async (modo, blocos, diz) => {
  const base = M.cfg('link', ''), p = A.plano(), hoje = new Date(); hoje.setHours(0, 0, 0, 0); const BY = ['', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA', 'SU'];
  /* começa no primeiro dia em que este modo se aplica e pára na véspera da pausa seguinte */
  let ini = null, fim = null; for (let n = 0; n < 260; n++) { const d = M.iso(M.mais(hoje, n)), m = A.modo(d); if (!ini && m === modo) ini = d; if (ini && m !== modo && m !== 'leve') { fim = M.iso(M.mais(hoje, n - 1)); break; } }
  if (!ini) throw {pt: 'Este plano não se aplica a nenhum dia próximo.'}; fim = fim || M.iso(M.mais(M.deIso(ini), 120));
  let n = 0; const feitos = [];
  for (const b of blocos) {
    let d = M.deIso(ini); while (!b.d.includes(M.diaSem(d))) d = M.mais(d, 1); const dia = M.iso(d); if (dia > fim) continue;
    const vira = M.min(b.f) <= M.min(b.i), link = base && b.m ? `${base}#${b.m}${b.v ? '-' + b.v : ''}` : '';
    const r = await M.liga.chama(CAL, 'create_event', {summary: b.t, startTime: `${dia}T${b.i}:00`, endTime: `${vira ? M.iso(M.mais(d, 1)) : dia}T${b.f}:00`, description: `${link ? `<a href="${link}">Abrir no painel</a><br>${link}<br>` : ''}${b.n || ''}<br>[mundos]`, recurrenceData: [`RRULE:FREQ=WEEKLY;BYDAY=${b.d.map(x => BY[x]).join(',')};UNTIL=${fim.replace(/-/g, '')}T235959Z`], overrideReminders: [{method: 'popup', minutes: 5}]});
    n++; if (r?.id) feitos.push(r.id); diz(n, blocos.length); await new Promise(k => setTimeout(k, 250));
  }
  M.liga.pode(CAL); M.junta('estado/agenda', {...A.cfg(), exportado: {...(A.cfg().exportado || {}), [modo]: {quando: Date.now(), ids: feitos, ini, fim}}}); return {n, ini, fim};
};
A.desexporta = async (modo, diz) => { const x = A.cfg().exportado?.[modo]; if (!x) return 0; let n = 0; for (const id of x.ids) { try { await M.liga.chama(CAL, 'delete_event', {eventId: id}); } catch (e) { if (e.code !== 'tool_error') throw e; } n++; diz(n, x.ids.length); } const c = A.cfg(); delete c.exportado[modo]; M.poe('estado/agenda', {...c}); return n; };
})();
