/* guardar.js — cópia de segurança, reposição e exportação da semana. Funciona no painel e na cópia local. */
(() => {
const M = window.M, {esc, ic} = M;
const AGORA = () => new Date().toISOString().slice(0, 16).replace(/[-:]/g, '').replace('T', '-');
/* guarda um ficheiro: no painel pela capacidade de descargas, na cópia local pelo próprio browser */
M.guardaFicheiro = async (nome, texto, tipo = 'application/json') => {
  const d = await M.usa('downloads');
  if (d?.save) { try { await d.save({filename: nome, data: texto}); M.avisa('Guardado: ' + nome); return true; } catch (e) { if (['cancelled', 'declined'].includes(e?.code)) return false; } }
  try {
    const u = URL.createObjectURL(new Blob([texto], {type: tipo})), a = document.createElement('a');
    a.href = u; a.download = nome; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000);
    M.avisa('Guardado: ' + nome); return true;
  } catch { M.avisa('Não consegui guardar o ficheiro aqui. Usa o botão de copiar e cola num ficheiro de texto.'); return false; }
};
M.copiaSeg = () => ({versao: 1, feita: new Date().toISOString(), dados: M.tudo(), agenda: M.agenda.eventos()});
M.guardaCopia = () => M.guardaFicheiro(`mundos-${AGORA()}.json`, JSON.stringify(M.copiaSeg(), null, 1));
/* ---------- juntar uma cópia ao que cá está ----------
   Só entra o que falta: onde os dois lados têm a mesma coisa, fica o que já cá estava. Devolve {novo: {caminho: valor}, entram, completam, ja}, sem escrever nada. */
const CLAUDE = !!window.claude?.use, obj = x => x && typeof x === 'object' && !Array.isArray(x), igual = (a, b) => JSON.stringify(a) === JSON.stringify(b), limpo = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
/* o que só serve dentro do Claude: o brief de lá, as respostas da Web e os sítios dos ficheiros que o artefacto guarda */
const DE_LA = /^estado\/(brief|previsao|sugestoes|estante-volumes)$/;
/* campo a campo: manda o de cá, e do outro vem o que cá não existe */
const completa = (meu, deles) => { if (!obj(meu) || !obj(deles)) return meu ?? deles; const r = {...meu}; for (const k in deles) r[k] = completa(meu[k], deles[k]); return r; };
const soma = (meus, deles, k) => { const tem = new Set(meus.map(k)); return [...meus, ...deles.filter(x => !tem.has(k(x)) && tem.add(k(x)))]; };
/* nos calendários o de cá traz a conta que o lê, e não a pode perder; do outro lado vêm os que faltam e o mundo de cada um */
const juntaAgenda = (meu, deles) => {
  const l = meu.calendarios || [], d = deles.calendarios || [], conta = l.some(c => /^google/.test(c.lig || '')), par = c => d.find(x => x.id === c.id);
  return {...completa(meu, deles), calendarios: [...l.map(c => c.m || !par(c)?.m ? c : {...c, m: par(c).m}), ...d.filter(x => !l.some(c => c.id === x.id) && !(x.id === 'primary' && conta))]};
};
/* a lista das partituras parte-se por vários registos: compara-se ficheiro a ficheiro, e não registo a registo */
const EL = /^estado\/estante-l(\d+)$/, juntaEstante = d => {
  const n = p => +p.match(EL)[1], delas = Object.keys(d).filter(p => EL.test(p)).sort((a, b) => n(a) - n(b)).flatMap(p => d[p].l || []); if (!delas.length) return {};
  const id = ([c, s]) => M.estante.id(c.slice(c.lastIndexOf('/') + 1), s), minhas = M.estante.linhas(), l = soma(minhas, delas, id); if (l.length === minhas.length) return {};
  return Object.fromEntries(M.estante.fatias(l.sort((a, b) => a[0].localeCompare(b[0], 'pt', {numeric: true}))).map((x, i) => ['estado/estante-l' + i, {l: x}]));
};
M.juntaCopia = d => {
  const novo = {}, r = {novo, entram: 0, completam: 0, ja: 0}, troca = {}, poe = (p, v) => { const a = M.le(p); if (igual(a, v)) r.ja++; else { novo[p] = v; a == null ? r.entram++ : r.completam++; } };
  /* o mesmo filme, livro ou projecto pode ter cá outro nome de registo, se foi escrito à mão: conta como já cá estar */
  const TIPOS = ['filme', 'livro', 'projecto'], meus = Object.fromEntries(TIPOS.map(t => [t, M.itens(t)])), gemeo = (p, v) => TIPOS.includes(v.tipo) && !v.arq && M.le(p) == null && meus[v.tipo].find(x => limpo(x.nome) === limpo(v.nome) && !d['itens/' + x.id] && (v.tipo !== 'livro' || !x.autor || !v.autor || limpo(x.autor) === limpo(v.autor)));
  for (const p in d) { const g = /^itens\//.test(p) && obj(d[p]) && gemeo(p, d[p]); if (g) troca[p.slice(6)] = g.id; }
  for (const p in d) {
    let v = d[p]; if (!/^(estado|itens|dias)\/./.test(p) || v == null || EL.test(p) || !CLAUDE && DE_LA.test(p)) continue;
    if (p === 'estado/estante-nuvem' && !CLAUDE) { v = Object.fromEntries(Object.entries(v).filter(([, x]) => x.l?.length).map(([k, x]) => [k, {l: x.l}])); if (!Object.keys(v).length) continue; }
    const g = troca[p.slice(6)]; if (g && p.startsWith('itens/')) { const {id, ...meu} = M.itens(v.tipo).find(x => x.id === g); poe('itens/' + g, completa(meu, v)); continue; }
    if (v.tipo === 'dossier' && Array.isArray(v.l)) v = {...v, l: v.l.map(x => troca[x.id] ? {...x, id: troca[x.id]} : x)}; if (troca[v.proj]) v = {...v, proj: troca[v.proj]};
    const a = M.le(p); if (a == null) { poe(p, v); continue; }
    if (p === 'estado/plano') r.ja++;   /* dois planos da semana não se misturam: fica um, e quem repõe escolhe */
    else if (p === 'estado/ligacoes') poe(p, {...a, ...Object.fromEntries(Object.entries(v).filter(([, l]) => Array.isArray(l)).map(([k, l]) => [k, soma(a[k] || [], l, x => x?.u ?? x)]))});
    else if (p === 'estado/agenda') poe(p, juntaAgenda(a, v));
    else if (p === 'estado/compras' && Array.isArray(a) && Array.isArray(v)) poe(p, soma(a, v, x => limpo(x.n)));
    else poe(p, completa(a, v));
  }
  const e = juntaEstante(d); for (const p in e) poe(p, e[p]); return r;
};
const nR = (n, um, varios) => `<b>${n}</b> ${n === 1 ? um : varios}`;
/* repõe de um ficheiro: juntar ao que cá está, que nunca apaga nada, ou pôr a cópia por cima. Dá sempre para desfazer. */
M.repoeCopia = () => {
  const i = document.createElement('input'); i.type = 'file'; i.accept = '.json,application/json';
  i.onchange = () => { const f = i.files[0]; if (!f) return; const l = new FileReader();
    l.onload = () => {
      let o; try { o = JSON.parse(l.result); } catch { return M.avisa('Esse ficheiro não é uma cópia do Mundos.'); }
      const d = obj(o?.dados) ? o.dados : o, chaves = Object.keys(d || {}).filter(p => /^(estado|itens|dias)\/./.test(p) && d[p] != null);
      if (!chaves.length) return M.avisa('Esse ficheiro não tem nada do Mundos lá dentro.');
      const ag = Array.isArray(o.agenda) ? o.agenda : [], j = M.juntaCopia(d), PL = 'estado/plano', planos = d[PL] && M.le(PL) && !igual(d[PL], M.le(PL)), nada = !j.entram && !j.completam;
      M.folha('Repor cópia', `<p>A cópia tem <b>${chaves.length}</b> registos${ag.length ? ` e <b>${ag.length}</b> compromissos dos calendários` : ''}${o.feita ? `, de ${esc(new Date(o.feita).toLocaleString('pt-PT'))}` : ''}.</p>
        <p>${nada ? 'Já cá está tudo o que ela traz.' : `Ao juntar, ${[j.entram && nR(j.entram, 'registo novo entra', 'registos novos entram'), j.completam && nR(j.completam, 'ganha o que lhe faltava', 'ganham o que lhes faltava')].filter(Boolean).join(' e ')}. O que já cá tens não muda nem se repete.`}</p>
        ${planos ? '<label class="int"><input type="checkbox" data-plano><i></i>Usar o plano da semana da cópia, em vez do que está aqui</label>' : ''}
        <div class="acoes"><button class="bt cheio" data-junta>Juntar ao que está aqui</button><button class="bt" data-sim>Pôr a cópia por cima</button></div><p class="nota">«Pôr a cópia por cima» é para voltar a uma cópia antiga: onde os dois lados têm a mesma coisa, fica a da cópia.</p>`, (el, fecha) => {
        const faz = (novo, comAgenda) => { const antes = M.tudo(), antesAg = M.agenda.eventos(), n = M.poeTudo(novo); if (comAgenda) M.agenda.repoe(ag); fecha();
          M.avisa(n || comAgenda ? `${n} ${n === 1 ? 'registo reposto' : 'registos repostos'}${comAgenda ? ` e ${ag.length} compromissos` : ''}.` : 'Já cá estava tudo.', n || comAgenda ? 'Desfazer' : '', () => { for (const p in novo) M.poe(p, antes[p] ?? null); if (comAgenda) M.agenda.repoe(antesAg); M.rota(); }); M.rota(); };
        el.querySelector('[data-junta]').onclick = () => faz({...M.juntaCopia(d).novo, ...(el.querySelector('[data-plano]')?.checked ? {[PL]: d[PL]} : {})}, ag.length > 0 && !M.agenda.eventos().length);
        el.querySelector('[data-sim]').onclick = () => { const x = Object.fromEntries(chaves.map(p => [p, d[p]])), lk = 'estado/ligacoes'; if (x[lk]) x[lk] = M.juntaCopia({[lk]: x[lk]}).novo[lk] || M.le(lk); faz(x, ag.length > 0); };
      });
    };
    l.readAsText(f); };
  i.click();
};
/* a semana num ficheiro .ics: uma série por bloco, para qualquer calendário */
M.ics = (modo = 'aulas') => {
  const p = M.agenda.plano(), bl = p[modo] || [], d0 = new Date(); d0.setHours(0, 0, 0, 0);
  const seg = M.mais(d0, 1 - M.diaSem(d0)), p2 = n => String(n).padStart(2, '0');
  const quando = (dia, hm) => { const x = M.mais(seg, dia - 1), [h, m] = hm.split(':'); return `${x.getFullYear()}${p2(x.getMonth() + 1)}${p2(x.getDate())}T${h}${m}00`; };
  const DS = ['MO', 'TU', 'WE', 'TH', 'FR', 'SA', 'SU'], dobra = s => String(s).replace(/[\\;,]/g, c => '\\' + c).replace(/\n/g, '\\n');
  const l = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Mundos//PT', 'CALSCALE:GREGORIAN', 'X-WR-CALNAME:Mundos · ' + M.agenda.nomeModo[modo]];
  for (const b of bl) for (const dia of b.d) {
    const m = M.mundo(b.m), noite = M.min(b.f) <= M.min(b.i); /* acaba depois da meia-noite */
    l.push('BEGIN:VEVENT', `UID:mundos-${b.id}-${dia}@mundos`, `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, '').slice(0, 15)}Z`, `DTSTART;TZID=Europe/Lisbon:${quando(dia, b.i)}`,
      `DTEND;TZID=Europe/Lisbon:${quando(dia + (noite ? 1 : 0), b.f)}`, `RRULE:FREQ=WEEKLY;BYDAY=${DS[dia - 1]}`,
      `SUMMARY:${dobra(b.t)}`, `DESCRIPTION:${dobra((m ? m.nome + '. ' : '') + (b.n || '') + '\n[mundos]')}`, 'BEGIN:VALARM', 'TRIGGER:-PT5M', 'ACTION:DISPLAY', `DESCRIPTION:${dobra(b.t)}`, 'END:VALARM', 'END:VEVENT');
  }
  l.push('END:VCALENDAR');
  const corta = x => x.length <= 73 ? x : x.match(/.{1,73}/g).join('\r\n ');  /* o formato pede linhas curtas */
  return M.guardaFicheiro(`mundos-semana-${modo}.ics`, l.map(corta).join('\r\n') + '\r\n', 'text/calendar');
};
})();
