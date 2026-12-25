/* brief.js — no site, o brief da manhã vem de um repositório privado da própria pessoa no GitHub (brief.json).
   A chave só lê esse repositório e fica neste aparelho, fora do prefixo «mundos1:», para não ir na cópia de segurança.
   Dentro do Claude não faz nada: lá o brief chega por estado/brief. */
(() => {
const M = window.M, {$, esc, ic} = M; if (window.claude?.use) return;
const KL = 'mundos-brief-liga', KB = 'mundos-brief', FICH = 'brief.json';
const le = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, poe = (k, v) => { try { v ? localStorage.setItem(k, JSON.stringify(v)) : localStorage.removeItem(k); } catch {} };
let b = le(KB), erro = '', aLer = null, ultima = 0;
const bom = x => x && typeof x === 'object' && /^\d{4}-\d\d-\d\d$/.test(x.dia) && typeof x.titulo === 'string' && ['actos', 'atencao', 'resolvido', 'seccoes'].every(k => !x[k] || Array.isArray(x[k]));
const pede = async (l, fich = FICH) => {
  let r; try { r = await fetch(`https://api.github.com/repos/${l.r}/contents/${fich}`, {headers: {Authorization: 'Bearer ' + l.t, Accept: 'application/vnd.github.raw+json', 'X-GitHub-Api-Version': '2022-11-28'}, cache: 'no-store'}); } catch { throw 'Sem ligação ao GitHub.'; }
  if (r.status === 401) throw 'O GitHub não aceitou a chave. Pode ter caducado.';
  if (r.status === 404) { /* tanto pode faltar o ficheiro como o acesso ao repositório */ const q = await fetch(`https://api.github.com/repos/${l.r}`, {headers: {Authorization: 'Bearer ' + l.t}}).catch(() => null); if (q?.ok) return null; throw 'A chave não chega a esse repositório. Confirma o nome e que a chave o inclui.'; }
  if (!r.ok) throw `O GitHub respondeu com o erro ${r.status}.`;
  let x; try { x = JSON.parse(await r.text()); } catch { throw 'O brief chegou estragado.'; } if (Array.isArray(x)) return x; if (!bom(x)) throw 'O brief chegou com outra forma.'; return x;
};
/* o arquivo: um ficheiro por dia, em briefs/. Os que já se leram ficam no aparelho, para folhear e procurar sem rede. */
const KD = 'mundos-brief-dias', CX = 'arquivo-briefs', mem = new Map(), sem = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const nome = d => M.porExtenso(M.deIso(d)) + (d.slice(0, 4) !== M.iso().slice(0, 4) ? ' de ' + d.slice(0, 4) : '');
const dias = async l => { try { const d = (await pede(l, 'briefs') || []).map(f => (f.name || '').match(/^(\d{4}-\d\d-\d\d)\.json$/)?.[1]).filter(Boolean).sort(); poe(KD, d); return d; } catch (e) { const d = le(KD); if (d?.length) return d; throw e; } };
const um = async (l, dia) => {
  if (mem.has(dia)) return mem.get(dia); const k = `https://arquivo.invalid/${l.r}/${dia}`, cx = await window.caches?.open(CX).catch(() => null), g = dia < M.iso() && await cx?.match(k).catch(() => null); let z = g ? await g.json().catch(() => null) : null;
  if (!bom(z)) { z = await pede(l, `briefs/${dia}.json`); if (!z) throw 'Esse brief já não está lá.'; if (dia < M.iso()) cx?.put(k, new Response(JSON.stringify(z))).catch(() => {}); } if (dia < M.iso()) mem.set(dia, z); return z;
};
const B = M.briefFora = {
  le: () => b, ligado: () => !!le(KL),
  /* a janela do brief: de dia em dia (setas, dedo ou teclado), pelo calendário, ou por palavras em todos */
  abre(ini) {
    const l = le(KL); M.folha('Brief da manhã', `<div class="br"><div class="br-nav"><button class="ic" data-v="-1" aria-label="Brief anterior">${ic('esq')}</button><button class="br-dia" data-cal aria-label="Escolher no calendário"><b></b>${ic('agenda')}</button><input type="date" tabindex="-1" aria-hidden="true" max="${M.iso()}"><button class="ic" data-v="1" aria-label="Brief seguinte">${ic('dir')}</button></div><label class="e-q">${ic('lupa')}<input type="search" placeholder="Procurar em todos os briefs" aria-label="Procurar em todos os briefs" autocomplete="off"></label><div data-c aria-live="polite"></div></div>`, x => {
      const c = $('[data-c]', x), cal = $('[type=date]', x), q = $('[type=search]', x), [ant, seg] = ['-1', '1'].map(v => $(`[data-v="${v}"]`, x)); let ds = le(KD) || [], act = null, vez = 0, t;
      const pinta = (z, acha) => { act = z.dia; cal.value = act; $('.br-dia b', x).textContent = nome(act); const i = ds.indexOf(act); ant.disabled = i <= 0; seg.disabled = i < 0 || i >= ds.length - 1; c.innerHTML = M.briefHtml(z); x.scrollTop = 0; (x.closest('.folha-c') || x).scrollTop = 0;
        if (acha) { const y = [...c.querySelectorAll('li')].find(k => k.querySelector('b')?.textContent === acha); if (y) { y.classList.add('br-acha'); y.scrollIntoView({block: 'center'}); } } };
      const mostra = async (dia, acha) => { const v = ++vez; try { const z = await um(l, dia); if (v !== vez || !x.isConnected) return; q.value = ''; pinta(z, acha); } catch (m) { if (v === vez && x.isConnected) M.avisa(String(m)); } };
      const passo = n => { const i = ds.indexOf(act) + n; if (act && !q.value && i >= 0 && i < ds.length) mostra(ds[i]); };
      const procura = async () => { const w = q.value.trim(), v = ++vez; if (w.length < 2) { if (act) mostra(act); return; } c.innerHTML = '<p class="nota">A procurar…</p>'; const ps = sem(w).split(/\s+/), tudo = [], fila = [...ds].reverse(); let mau = 0;
        await Promise.all(Array.from({length: 6}, async () => { for (let d; (d = fila.shift()) && v === vez;) try { tudo.push(await um(l, d)); } catch { mau++; } })); if (v !== vez || !x.isConnected) return;
        const r = tudo.sort((a, b) => b.dia.localeCompare(a.dia)).flatMap(z => [['Pede atenção', z.atencao], ['Resolvido', z.resolvido], ...(z.seccoes || []).map(s => [s.nome, s.itens])].flatMap(([n, k]) => (k || []).filter(y => { const s = sem(`${y.t} ${y.s} ${n}`); return ps.every(p => s.includes(p)); }).map(y => ({d: z.dia, n, y})))), max = 80;
        c.innerHTML = `<p class="nota">${r.length ? `${r.length} ${r.length === 1 ? 'resultado' : 'resultados'}${r.length > max ? `, aqui os ${max} mais recentes` : ''}` : 'Nada com essas palavras'}, em ${tudo.length} ${tudo.length === 1 ? 'brief' : 'briefs'}.${mau ? ` Não consegui ler ${mau}.` : ''}</p><ul class="br-r">${r.slice(0, max).map(k => `<li><button data-d="${esc(k.d)}" data-t="${esc(k.y.t)}"><small>${esc(nome(k.d))} · ${esc(k.n)}</small><b>${esc(k.y.t)}</b><span>${esc(k.y.s)}</span></button></li>`).join('')}</ul>`; };
      if (ini) pinta(ini); else c.innerHTML = '<p class="nota">A abrir…</p>';
      dias(l).then(d => { if (!x.isConnected) return; ds = d; if (ini && !ds.includes(ini.dia)) ds = [...ds, ini.dia].sort(); if (act) { const i = ds.indexOf(act); ant.disabled = i <= 0; seg.disabled = i >= ds.length - 1; } else if (ds.length) mostra(ds[ds.length - 1]); else c.innerHTML = '<p class="nota">Ainda não há nenhum brief guardado.</p>'; }, m => { if (!act && x.isConnected) c.innerHTML = `<p class="nota">${esc(String(m))}</p>`; });
      x.onclick = e => { const y = e.target.closest('button'); if (!y) return; if (y.dataset.v) passo(+y.dataset.v); else if ('cal' in y.dataset) { try { cal.showPicker(); } catch { cal.classList.add('vis'); cal.focus(); } } else if (y.dataset.d) mostra(y.dataset.d, y.dataset.t); };
      cal.onchange = () => { const d = cal.value; if (!d || !ds.length) return; const p = ds.filter(y => y <= d).pop() || ds[0]; if (p !== d) M.avisa(`Não há brief de ${M.porExtenso(M.deIso(d))}. Este é o mais próximo.`); mostra(p); };
      q.oninput = () => { clearTimeout(t); t = setTimeout(procura, 250); };
      let a = null; c.addEventListener('touchstart', e => { a = e.touches.length === 1 ? [e.touches[0].clientX, e.touches[0].clientY] : null; }, {passive: true}); c.addEventListener('touchend', e => { if (!a) return; const X = e.changedTouches[0].clientX - a[0], Y = e.changedTouches[0].clientY - a[1]; a = null; if (Math.abs(X) > 60 && Math.abs(X) > 2 * Math.abs(Y)) passo(X > 0 ? -1 : 1); }, {passive: true});
      x.onkeydown = e => { if (e.target.matches('input') || !['ArrowLeft', 'ArrowRight'].includes(e.key)) return; e.preventDefault(); e.stopPropagation(); passo(e.key === 'ArrowLeft' ? -1 : 1); };
    }); },
  vai: () => aLer = aLer || (async () => { const l = le(KL); if (!l) return; ultima = Date.now(); try { const x = await pede(l); erro = ''; if (x && x.gerado !== b?.gerado) { b = x; poe(KB, b); M.agenda.pinta(); } } catch (e) { erro = String(e); } })().finally(() => { aLer = null; }),
  /* o cartão das Definições */
  monta(el) {
    if (!el) return; const l = le(KL);
    el.innerHTML = l ? `<h2>Brief da manhã</h2><p>${erro ? esc(erro) : b ? `Ligado. O último é de ${esc(M.porExtenso(M.deIso(b.dia)))}.` : 'Ligado. Ainda não chegou nenhum brief.'} Vem de <b>${esc(l.r)}</b>.</p><div class="acoes"><button class="bt" data-b="ler">${ic('repetir')} Ler agora</button><button class="bt" data-b="ant">Briefs anteriores</button><button class="bt" data-b="tira">Desligar neste aparelho</button></div>`
      : `<h2>Brief da manhã</h2><p>Aparece na agenda, como na app. Traz coisas tuas, por isso vem de um repositório <b>privado</b> do teu GitHub, e não deste site.</p><ol class="resp"><li><a href="https://github.com/new?name=mundos-dados&visibility=private" target="_blank" rel="noopener">Cria o repositório</a> «mundos-dados», privado.</li><li><a href="https://github.com/settings/personal-access-tokens/new" target="_blank" rel="noopener">Cria uma chave</a>. Em «Repository access» escolhe só esse repositório. Em «Permissions» dá-lhe «Contents», só de leitura.</li><li>Cola-a aqui, em cada aparelho.</li></ol><form class="form"><label>Repositório<input name="r" required value="raposapt/mundos-dados" autocapitalize="none" spellcheck="false" pattern="[\\w.\\-]+/[\\w.\\-]+"></label><label>Chave<input name="t" type="password" required autocomplete="off" placeholder="github_pat_…"></label><button class="bt cheio" style="justify-self:start">Ligar</button><p class="nota" data-er role="status">A chave fica só neste aparelho e não vai na cópia de segurança.</p></form>`;
    const f = $('form', el); if (f) { if (!/^raposapt\./.test(location.hostname)) f.r.value = ''; f.onsubmit = async e => { e.preventDefault(); const v = M.campos(f), n = {r: v.r.trim(), t: v.t.trim()}, bt = $('button', f); bt.disabled = true; try { const x = await pede(n); poe(KL, n); erro = ''; if (x) { b = x; poe(KB, b); } M.avisa(x ? 'Brief ligado.' : 'Ligado. O brief aparece quando o próximo for escrito.'); B.monta(el); M.agenda.pinta(); } catch (y) { $('[data-er]', f).textContent = String(y); bt.disabled = false; } }; }
    el.onchange = e => e.stopPropagation();   /* as Definições tratam qualquer mudança como sendo de um calendário */
    el.onclick = async e => { const x = e.target.closest('[data-b]')?.dataset.b; if (x === 'ant') B.abre(); else if (x === 'ler') { await B.vai(); B.monta(el); } else if (x === 'tira') { poe(KL); poe(KB); poe(KD); mem.clear(); window.caches?.delete(CX).catch(() => {}); b = null; erro = ''; B.monta(el); M.agenda.pinta(); } };
  }
};
/* lê ao abrir, ao voltar à página, e de quarto em quarto de hora enquanto faltar o de hoje */
const talvez = min => { if (document.visibilityState === 'visible' && b?.dia !== M.iso() && Date.now() - ultima > min * 6e4) B.vai(); };
B.vai(); document.addEventListener('visibilitychange', () => talvez(2)); setInterval(() => talvez(15), 6e4);
})();
