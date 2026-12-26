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
/* repõe de um ficheiro, sem apagar o que lá está: junta e deixa desfazer */
M.repoeCopia = () => {
  const i = document.createElement('input'); i.type = 'file'; i.accept = '.json,application/json';
  i.onchange = () => { const f = i.files[0]; if (!f) return; const l = new FileReader();
    l.onload = () => {
      let o; try { o = JSON.parse(l.result); } catch { return M.avisa('Esse ficheiro não é uma cópia do Mundos.'); }
      const d = o && o.dados && typeof o.dados === 'object' ? o.dados : o;
      /* as ligações estão todas num registo só: juntam-se às que já cá estão, em vez de as substituir */
      const lk = 'estado/ligacoes', meu = M.le(lk, {}); if (d?.[lk]) d[lk] = {...meu, ...Object.fromEntries(Object.entries(d[lk]).filter(([, v]) => Array.isArray(v)).map(([k, v]) => [k, [...(meu[k] || []), ...v.filter(x => !(meu[k] || []).some(y => (y?.u ?? y) === (x?.u ?? x)))]]))};
      const chaves = Object.keys(d || {}).filter(p => /^(estado|itens|dias)\//.test(p));
      if (!chaves.length) return M.avisa('Esse ficheiro não tem nada do Mundos lá dentro.');
      const ag = Array.isArray(o.agenda) ? o.agenda : [];
      M.folha('Repor cópia', `<p>A cópia tem <b>${chaves.length}</b> registos${ag.length ? ` e <b>${ag.length}</b> compromissos dos calendários` : ''}${o.feita ? `, de ${esc(new Date(o.feita).toLocaleString('pt-PT'))}` : ''}.</p><p class="nota">O que estiver com o mesmo nome é substituído pelo da cópia; as ligações juntam-se às que já tens, e o resto fica como está.</p><div class="acoes"><button class="bt cheio" data-sim>Repor</button></div>`, (el, fecha) => {
        el.querySelector('[data-sim]').onclick = () => { const antes = M.tudo(), antesAg = M.agenda.eventos(); const n = M.poeTudo(d); if (ag.length) M.agenda.repoe(ag); fecha();
          M.avisa(`${n} registos repostos${ag.length ? ` e ${ag.length} compromissos` : ''}.`, 'Desfazer', () => { for (const p of chaves) M.poe(p, antes[p] ?? null); M.agenda.repoe(antesAg); M.rota(); }); M.rota(); };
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
