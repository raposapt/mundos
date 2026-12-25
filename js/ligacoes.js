/* ligacoes.js — no site, os serviços que cada pessoa liga e para que serve cada um.
   Uma ligação é {id, f: fornecedor, nome, …chaves}. Vive só neste aparelho, em «mundos-ligacoes»: fora do prefixo «mundos1:»,
   para não ir na cópia de segurança nem para a casa dos dados. Cada fornecedor é uma peça com as mesmas funções, por uso:
     agenda    {lista(l), eventos(l, cal, de, ate), cria(l, cal, e), apaga(l, cal, id)}
     dados     {lista(l), le(l, f), escreve(l, nome, texto, f)}            as fatias da casa dos dados (casa.js)
     ficheiros {sobe(l, blob, nome, tipo, passo), baixa(l, ref, passo), apaga(l, ref)}
     ia        {modelos(l), pede(l, pedido)}
     artigos   {colecoes(l), itens(l, colecao)}
     correio   {procura(l, remetentes, dias) → [{id}], le(l, {id})}          só ler (vendas.js)
     listas    {cria(l, nome, texto) → r, le(l, r, v), escreve(l, r, texto, v) → v, cartao(r), …}   uma lista num ficheiro só dela (partilha.js)
     arruma    {arquiva(l, x), repoe(l, x)}                                 tirar da caixa de entrada; nunca apagar
   Dentro do Claude este ficheiro não faz nada: lá mandam os conectores. */
(() => {
const M = window.M; if (window.claude?.use) return;
const KL = 'mundos-ligacoes', KP = 'mundos-pedido', KV = 'mundos-volta', KU = 'mundos-usos', F = {};
const le = (k, d = null) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const grava = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } };
let lista = le(KL, []); const ouvem = new Set(), toca = () => { for (const f of [...ouvem]) f(); L.sempre?.(); };
addEventListener('storage', e => { if (e.key === KL) { lista = le(KL, []); toca(); } });   /* o outro separador renovou ou ligou qualquer coisa */

const L = M.lig = {
  F, le, grava, volta: new URL('volta.html', location.href.split(/[?#]/)[0]).href,
  /* da cópia aberta do disco não se sai para outro serviço: ele não tinha para onde voltar */
  podeSair: location.protocol === 'https:' || location.hostname === 'localhost',
  fornecedor: (id, o) => { F[id] = {id, ...o}; },
  todas: uso => lista.filter(l => F[l.f] && (!uso || F[l.f][uso] && (!l.so || l.so === uso))), uma: id => lista.find(l => l.id === id), f: l => F[l?.f],
  poe(l) { const i = lista.findIndex(x => x.id === l.id); if (i < 0) lista = [...lista, l]; else lista = lista.map((x, j) => j === i ? {...x, ...l} : x); grava(KL, lista); toca(); return L.uma(l.id); },
  tira(id) { const l = L.uma(id); try { F[l?.f]?.larga?.(l); } catch {} lista = lista.filter(x => x.id !== id); grava(KL, lista); if (L.uso('ia') === id) L.poeUso('ia', null); toca(); },
  /* escolhas deste aparelho: que assistente é o principal, por exemplo */
  uso: k => le(KU, {})[k], poeUso: (k, v) => { grava(KU, {...le(KU, {}), [k]: v}); toca(); },
  aoMudar(f) { ouvem.add(f); const sai = () => ouvem.delete(f); M.aoSair?.(sai); return sai; },
  /* como se chama uma ligação: a conta, e o serviço quando faz falta */
  nome: l => l ? `${F[l.f]?.nome || l.f}${l.nome ? ', ' + l.nome : ''}` : ''
};

/* ---------- pedidos ---------- */
/* um erro que a página possa mostrar: {code, pt} */
const falha = L.falha = (code, pt, mais) => ({code, pt, ...mais});
L.busca = async (url, o = {}, quem = 'serviço') => {
  const {prazo = 25000, ...resto} = o; let t, r;
  try { r = await Promise.race([fetch(url, resto), new Promise((_, mal) => { t = setTimeout(() => mal(Object.assign(new Error('demorou'), {demorou: 1})), prazo); })]); }
  catch (e) { if (e?.name === 'AbortError') throw falha('cancelled', ''); throw falha('rede', e.demorou ? `O ${quem} demorou demais a responder.` : navigator.onLine === false ? 'Estás sem Internet.' : `Não cheguei ao ${quem}.`); } finally { clearTimeout(t); }
  return r;
};
/* enviar um ficheiro a mostrar quanto falta: o fetch não sabe contar o que sobe */
L.envia = (url, metodo, cabecas, corpo, passo) => new Promise((ok, mal) => {
  const x = new XMLHttpRequest(); x.open(metodo, url); for (const k in cabecas) x.setRequestHeader(k, cabecas[k]);
  if (passo) x.upload.onprogress = e => e.lengthComputable && passo(e.loaded / e.total);
  x.onload = () => ok({ok: x.status >= 200 && x.status < 300, status: x.status, texto: x.responseText, cabeca: n => x.getResponseHeader(n)}); x.onerror = () => mal(falha('rede', 'O envio parou a meio.')); x.send(corpo);
});
/* ler um ficheiro grande a contar */
L.recebe = async (r, passo) => {
  const t = +r.headers.get('content-length') || 0; if (!passo || !t || !r.body?.getReader) return r.blob();
  const l = r.body.getReader(), p = []; let n = 0; for (;;) { const {done, value} = await l.read(); if (done) break; p.push(value); n += value.length; passo(Math.min(1, n / t)); }
  return new Blob(p, {type: r.headers.get('content-type') || ''});
};
L.b64 = b => new Promise((ok, mal) => { const l = new FileReader(); l.onload = () => ok(l.result.slice(l.result.indexOf(',') + 1)); l.onerror = () => mal(l.error); l.readAsDataURL(b instanceof Blob ? b : new Blob([b])); });

/* ---------- autorizações: sai-se para o serviço e volta-se por volta.html ---------- */
const acaso = n => [...crypto.getRandomValues(new Uint8Array(n))].map(b => b.toString(16).padStart(2, '0')).join('');
const b64u = buf => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
L.pkce = async () => { const v = acaso(32); return {verif: v, desafio: b64u(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(v)))}; };
/* p = {f, uso, …}: o que é preciso para acabar no regresso. monta(estado) devolve o endereço para onde se vai. */
L.sai = (p, monta) => { const estado = acaso(16); grava(KP, {...p, estado, de: location.hash || '#definicoes-ligacoes', em: Date.now()}); location.assign(monta(estado)); return new Promise(() => {}); };
/* sem sair da página, numa moldura escondida: só resulta se a conta ainda estiver aberta neste browser */
L.calado = (monta, ms = 10000) => new Promise((ok, mal) => {
  const estado = acaso(16), q = document.createElement('iframe'); let t;
  const fim = () => { clearTimeout(t); removeEventListener('message', ouve); q.remove(); };
  const ouve = e => { if (e.origin !== location.origin || e.source !== q.contentWindow || e.data?.mundos !== 'volta' || e.data.r?.state !== estado) return; fim(); e.data.r.error ? mal(falha('entrar', '', {erro: e.data.r.error})) : ok(e.data.r); };
  addEventListener('message', ouve); t = setTimeout(() => { fim(); mal(falha('entrar', '', {erro: 'silêncio'})); }, ms);
  q.style.cssText = 'position:fixed;width:0;height:0;border:0;visibility:hidden'; q.setAttribute('aria-hidden', 'true'); q.tabIndex = -1; q.src = monta(estado); document.body.appendChild(q);
});
/* ao abrir: havia uma autorização a meio? */
L.chega = async () => {
  const v = le(KV), p = le(KP); if (!v) return; grava(KV, null); grava(KP, null);
  if (!p || Date.now() - v.em > 6e5 || Date.now() - p.em > 36e5) return;
  if (p.de) history.replaceState(null, '', p.de);
  const f = F[p.f]; if (!f?.chega) return;
  if (v.r.state !== p.estado && !(f.semEstado && p.estado)) return M.avisa('A resposta não era do pedido que fiz. Tenta outra vez.');
  if (v.r.error) return M.avisa(/denied|cancel/i.test(v.r.error) ? 'Não deste a autorização. Nada mudou.' : `O ${f.nome} recusou: ${v.r.error_description || v.r.error}`);
  try { const l = await f.chega(v.r, p); L.ligou(l, p.uso); } catch (e) { console.warn('volta', e); M.avisa(e?.pt || `Não consegui acabar de ligar o ${f.nome}.`); }
};
/* o que se faz a seguir a ligar: cada uso pode registar o seu passo */
const depois = {}; L.quandoLiga = (uso, f) => { depois[uso] = f; };
L.ligou = (l, uso) => { toca(); return depois[uso] ? depois[uso](l) : M.avisa(`${F[l.f].nome} ligado.`); };

/* ---------- juntar um serviço ---------- */
/* mostra os fornecedores que servem para este uso; cada um sabe pedir o que lhe falta */
L.junta = (uso, titulo) => {
  const l = Object.values(F).filter(f => f[uso] && f.liga), ja = L.todas(uso).filter(x => !L.tem(x, uso));
  M.folha(titulo, `<div class="lg-f">${ja.length ? `<h3>Uma conta que já ligaste</h3>${ja.map(x => `<button data-l="${M.esc(x.id)}"><b>${M.esc(L.nome(x))}</b><small>Só falta a autorização para isto.</small></button>`).join('')}<h3>Outra</h3>` : ''}${l.map(f => `<button data-f="${f.id}"><b>${M.esc(f.nome)}</b><small>${M.esc(typeof f.diz === 'string' ? f.diz : f.diz?.[uso] || '')}</small></button>`).join('')}</div>`, (el, fecha) => {
    el.onclick = e => { const b = e.target.closest('[data-f],[data-l]'); if (!b) return; fecha(); const x = L.uma(b.dataset.l); L.liga(x ? x.f : b.dataset.f, uso, x); };
  });
};
L.liga = async (f, uso, l) => { try { const x = await F[f].liga(uso, l); if (x) L.ligou(x, uso); return x; } catch (e) { if (e?.code !== 'cancelled') M.avisa(e?.pt || `Não consegui ligar o ${F[f].nome}.`); console.warn('ligar', f, e); return null; } };
/* uma folha com um pequeno formulário: devolve o que ficou ligado, ou nada se a pessoa fechar */
L.formulario = (titulo, html, tenta) => new Promise(ok => {
  let feito = false;
  M.folha(titulo, `<form class="form lg-form">${html}<p class="nota" data-er role="status"></p></form>`, (el, fecha) => {
    const f = el.querySelector('form'), er = el.querySelector('[data-er]'), fim = x => { feito = true; ok(x); };
    f.onsubmit = async e => { e.preventDefault(); const b = f.querySelector('.bt.cheio'), v = M.campos(f); b.disabled = true; er.textContent = 'A experimentar…'; try { const x = await tenta(v); if (!f.isConnected) return; fim(x); fecha(); } catch (y) { er.textContent = y?.pt || 'Não resultou. Confirma o que escreveste.'; b.disabled = false; console.warn(titulo, y); } };
    const olha = setInterval(() => { if (f.isConnected) return; clearInterval(olha); if (!feito) ok(null); }, 400);
  });
});
/* um botão para copiar, para os passos que se fazem noutro site */
L.copiavel = t => `<span class="lg-cp"><code>${M.esc(t)}</code><button type="button" class="ic" data-cp="${M.esc(t)}" aria-label="Copiar">${M.ic('copia')}</button></span>`;
document.addEventListener('click', e => { const b = e.target.closest?.('[data-cp]'); if (b) M.copia(b.dataset.cp); });

/* ---------- compromissos: todos com a mesma forma ---------- */
/* x = {id, uid, t, l, u, ini, fim, todo, reuniao}; ini e fim são Date, ou 'AAAA-MM-DD' (fim exclusivo) nos de dia inteiro.
   Os que passam por vários dias dão uma linha por dia. */
L.dias = (x, de, ate) => {
  const s = []; if (x.todo) { let d = x.ini > de ? x.ini : de; const f = x.fim && x.fim > x.ini ? x.fim : M.iso(M.mais(M.deIso(x.ini), 1)); for (; d < f && d < ate; d = M.iso(M.mais(M.deIso(d), 1))) s.push({d, todo: true}); return s; }
  const d0 = M.iso(x.ini), m = x.ini.getHours() * 60 + x.ini.getMinutes(), dur = Math.max(10, Math.round((x.fim - x.ini) / 6e4)); return d0 >= de && d0 < ate ? [{d: d0, i: m, f: m + Math.min(dur, 1440)}] : [];
};
/* calendários em formato iCalendar (Nextcloud e ficheiros .ics) */
const desfaz = s => s.replace(/\\n/gi, '\n').replace(/\\([,;\\])/g, '$1');
/* que horas são em UTC quando num fuso são estas */
const emFuso = (a, m, d, h, mi, s, fuso) => { const u = Date.UTC(a, m, d, h, mi, s); try { const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', {timeZone: fuso, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric'}).formatToParts(new Date(u)).map(x => [x.type, +x.value])); return new Date(u - (Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second) - u)); } catch { return new Date(a, m, d, h, mi, s); } };
L.ics = txt => {
  const s = []; let ev = null, dentro = 0;
  for (const li of txt.replace(/\r?\n[ \t]/g, '').split(/\r?\n/)) {
    const m = li.match(/^([\w-]+)((?:;[^:;=]+=(?:"[^"]*"|[^:;]*))*):(.*)$/); if (!m) continue; const [, k, ps, v] = m, K = k.toUpperCase();
    if (K === 'BEGIN') { if (v === 'VEVENT') ev = {}; else if (ev) dentro++; continue; } if (K === 'END') { if (v === 'VEVENT') { if (ev?.ini) s.push(ev); ev = null; } else if (dentro) dentro--; continue; } if (!ev || dentro) continue;
    const par = Object.fromEntries((ps.match(/;[^:;=]+=(?:"[^"]*"|[^:;]*)/g) || []).map(x => { const i = x.indexOf('='); return [x.slice(1, i).toUpperCase(), x.slice(i + 1).replace(/^"|"$/g, '')]; }));
    const data = () => { const q = v.match(/^(\d{4})(\d\d)(\d\d)(?:T(\d\d)(\d\d)(\d\d)?(Z)?)?/); if (!q) return null; const [a, mo, d, h, mi, sg] = [1, 2, 3, 4, 5, 6].map(i => +(q[i] || 0)); if (!q[4]) return `${q[1]}-${q[2]}-${q[3]}`; return q[7] ? new Date(Date.UTC(a, mo - 1, d, h, mi, sg)) : par.TZID ? emFuso(a, mo - 1, d, h, mi, sg, par.TZID) : new Date(a, mo - 1, d, h, mi, sg); };
    if (K === 'UID') ev.uid = v; else if (K === 'SUMMARY') ev.t = desfaz(v); else if (K === 'LOCATION') ev.l = desfaz(v); else if (K === 'DESCRIPTION') ev.desc = desfaz(v); else if (K === 'STATUS') ev.cancelado = v === 'CANCELLED'; else if (K === 'URL') ev.u = v; else if (K === 'RRULE') ev.regra = v; else if (K === 'RECURRENCE-ID') ev.vez = v;
    else if (K === 'DTSTART') { ev.ini = data(); ev.todo = typeof ev.ini === 'string'; } else if (K === 'DTEND') ev.fim = data();
    else if (K === 'DURATION') { const q = v.match(/^P(?:(\d+)W)?(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?)?$/); if (q) ev.dur = ((+q[1] || 0) * 10080 + (+q[2] || 0) * 1440 + (+q[3] || 0) * 60 + (+q[4] || 0)) * 6e4; }
  }
  for (const x of s) if (!x.fim) x.fim = x.todo ? M.iso(M.mais(M.deIso(x.ini), Math.max(1, Math.round((x.dur || 0) / 864e5)))) : new Date(+x.ini + (x.dur || 36e5));
  return s;
};
L.paraIcs = e => { const q = s => String(s || '').replace(/[\\;,]/g, c => '\\' + c).replace(/\n/g, '\\n'), h = s => s.replace(/[-:]/g, '').slice(0, 15); return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Mundos//PT', 'BEGIN:VEVENT', `UID:${e.uid}`, `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, '').slice(0, 15)}Z`, `DTSTART;TZID=${e.fuso}:${h(e.ini)}`, `DTEND;TZID=${e.fuso}:${h(e.fim)}`, ...(e.regra ? ['RRULE:' + e.regra] : []), `SUMMARY:${q(e.t)}`, ...(e.l ? [`LOCATION:${q(e.l)}`] : []), `DESCRIPTION:${q(e.desc)}`, ...(e.aviso ? ['BEGIN:VALARM', `TRIGGER:-PT${e.aviso}M`, 'ACTION:DISPLAY', `DESCRIPTION:${q(e.t)}`, 'END:VALARM'] : []), 'END:VEVENT', 'END:VCALENDAR'].join('\r\n') + '\r\n'; };
L.fuso = () => Intl.DateTimeFormat().resolvedOptions().timeZone || 'Europe/Lisbon';
})();
