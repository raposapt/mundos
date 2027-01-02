/* fotos-roupa.js — só no site: manda fotografias de roupa para o programa que corre no NAS de casa, que lhes dá o nome e as arruma.
   O endereço do NAS fica só neste aparelho. As fotografias vão directas do telemóvel para o NAS, sem passar por mais lado nenhum.
   O site é https e o NAS é http: o Chrome deixa, a partir da versão 142, depois de a pessoa dizer que sim uma vez. Nos outros browsers fica a ligação para a página do NAS. */
(() => {
const M = window.M, L = M.lig; if (!L) return;
const {$, esc, ic} = M, KF = 'mundos-fotos-roupa', onde = () => L.le(KF, '') || '', plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;
const DENTRO = /^(localhost|.*\.local|127\..*|10\..*|192\.168\..*|172\.(1[6-9]|2\d|3[01])\..*|100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\..*|.*\.ts\.net|[^.:]+)$/i;
/* aceita «192.168.1.50», «truenas.local:30815» ou o endereço inteiro; só serve um endereço da rede de casa ou do Tailscale */
function endereco(t) {
  let u; try { u = new URL(/^https?:\/\//i.test(t = t.trim()) ? t : 'http://' + t); } catch { return ''; }
  return t && DENTRO.test(u.hostname) ? `http://${u.hostname}:${u.port || 30815}` : '';
}
let fila = [], falta = [], aEnviar = false, aviso = '', mal = false, perg = [], espera = 0, nota = '';
const espaco = () => /^http:\/\/(localhost|127\.)/.test(onde()) ? 'loopback' : 'local';
/* perguntas, respostas e notas: o NAS é que fala com o Gemini e corrige a ficha */
async function fala(c, d) {
  let r; try { r = await fetch(onde() + c, d ? {method: 'POST', headers: {'X-Mundos': '1', 'Content-Type': 'application/json'}, body: JSON.stringify(d), targetAddressSpace: espaco()} : {targetAddressSpace: espaco()}); } catch { throw {pt: 'Não cheguei ao NAS. Confirma que estás na rede de casa ou com o Tailscale ligado.'}; }
  const j = await r.json().catch(() => ({})); if (!r.ok) throw {pt: String(j.erro || 'O NAS não conseguiu. Tenta outra vez.')}; return j;
}
async function ve() {
  if (!onde()) return; const e = await fala('/estado'), antes = new Set(perg.map(p => p.id)), era = JSON.stringify([perg, espera]);
  perg = (Array.isArray(e.perguntas) ? e.perguntas : []).filter(p => p?.id && p.pergunta).map(p => ({id: String(p.id), nome: String(p.nome || ''), pergunta: String(p.pergunta), opcoes: (Array.isArray(p.opcoes) ? p.opcoes : []).map(String).slice(0, 4), mini: p.miniatura})); espera = +e.entrada || 0;
  if (JSON.stringify([perg, espera]) !== era) pinta(); const novas = perg.filter(p => !antes.has(p.id)); if (novas.length) M.directo?.sopra?.(`Há ${plural(novas.length, 'pergunta nova', 'perguntas novas')} sobre a roupa: ${JSON.stringify(novas.map(p => ({id: p.id, peca: p.nome, pergunta: p.pergunta})))}. Pergunta à pessoa.`);
  return e;
}
const responde = async (o, texto) => { const r = await fala('/resposta', {id: '', nome: '', ...o, texto}); perg = perg.filter(p => p.id !== o.id); pinta(); return r; };
const mudou = r => Object.entries(r.mudou || {}).map(([k, v]) => `${k}: ${v || 'vazio'}`).join(', ');
const sitios = new Set(), pinta = () => sitios.forEach(f => f());
async function manda(ficheiros) {
  if (ficheiros.length) { for (const f of ficheiros) f.nota = nota.trim(); nota = ''; } fila.push(...falta, ...ficheiros); falta = []; if (aEnviar || !fila.length) return; aEnviar = true; mal = false; let ok = 0; const nao = [];
  const base = onde();
  for (let f; f = fila.shift();) {
    aviso = `A enviar…${fila.length ? ` Faltam ${fila.length + 1}.` : ''}`; pinta();
    try { const r = await fetch(`${base}/foto?nome=${encodeURIComponent(f.name)}&nota=${encodeURIComponent(f.nota || '')}`, {method: 'POST', headers: {'X-Mundos': '1'}, body: f, targetAddressSpace: espaco()}); r.ok ? ok++ : [413, 415].includes(r.status) ? nao.push(f.name) : falta.push(f); }
    catch { falta.push(f); }
  }
  aEnviar = false; mal = !!(falta.length || nao.length);
  aviso = [ok && `${plural(ok, 'fotografia enviada', 'fotografias enviadas')}. Ficam arrumadas no NAS daqui a uns minutos.`, falta.length && `${plural(falta.length, 'fotografia não seguiu', 'fotografias não seguiram')}. Confirma que estás na rede de casa ou com o Tailscale ligado, e que o browser pode usar a rede local.`, nao.length && `Não serve: ${nao.join(', ')}. Tem de ser JPG, PNG ou WebP.`].filter(Boolean).join(' ');
  pinta(); ve().catch(() => {});
}
function pergunta(depois) {
  M.folha('Fotografias para o NAS', `<form class="form"><p>Escreve o endereço do teu NAS, o mesmo que usas para abrir a página dele. Se usas o Tailscale, põe o endereço de lá, e funciona também fora de casa. Fica guardado só neste aparelho.</p><label>Endereço<input name="u" value="${esc(onde())}" placeholder="192.168.1.50" autocapitalize="off" autocomplete="off" spellcheck="false" autofocus></label><p role="alert" hidden>Não parece um endereço da rede de casa nem do Tailscale. Experimenta com os números, como 192.168.1.50.</p><div class="acoes"><button class="bt cheio">Guardar</button>${onde() ? '<button type="button" class="lig" data-tira>Esquecer o endereço</button>' : ''}</div></form>`, (el, fecha) => {
    $('form', el).onsubmit = e => { e.preventDefault(); const u = endereco(M.campos(e.target).u); if (!u) { $('[role=alert]', el).hidden = false; return; } L.grava(KF, u); aviso = ''; fecha(); pinta(); depois?.(); };
    if ($('[data-tira]', el)) $('[data-tira]', el).onclick = () => { L.grava(KF, ''); aviso = ''; falta = []; fecha(); pinta(); };
  });
}
/* o quadrado grande do + */
function monta(el) {
  const f = () => {
    if (!el.isConnected) { sitios.delete(f); return; }
    const u = onde(), cruz = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v16M4 12h16"/></svg>', maq = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8h3l2-3h6l2 3h3v11H4zM12 9.5a3.5 3.5 0 1 0 0 7a3.5 3.5 0 0 0 0-7z"/></svg>';
    const q = el.querySelector(':focus')?.dataset.q, txt = {}; el.querySelectorAll('.r-perg textarea').forEach(t => txt[t.dataset.q] = t.value);   /* o que se está a escrever não se perde */
    el.innerHTML = u ? `${perg.map(p => `<section class="r-perg" data-id="${esc(p.id)}"><div>${M.inventario.mini(p)}<span><b>${esc(p.pergunta)}</b><small>${esc(p.nome)}</small></span></div>${p.opcoes.length ? `<div class="acoes">${p.opcoes.map(o => `<button class="bt" data-op="${esc(o)}">${esc(o)}</button>`).join('')}</div>` : ''}<textarea rows="2" maxlength="500" data-q="${esc(p.id)}" aria-label="${esc(p.pergunta)}" placeholder="Escreve, ou fala pelo microfone do teclado">${esc(txt[p.id] || '')}</textarea><div class="acoes"><button class="bt cheio" data-resp>Responder</button><button class="lig" data-naosei>Não sei</button>${M.directo ? '<button class="lig" data-voz>Responder a falar</button>' : ''}</div></section>`).join('')}
      <div class="r-mais"><label tabindex="0">${cruz}<span>Juntar fotografias</span><input type="file" accept="image/*" multiple hidden></label><label tabindex="0">${maq}<span>Tirar fotografia</span><input type="file" accept="image/*" capture="environment" hidden></label></div>
      <label>Nota sobre a peça, antes de mandar<input data-nota data-q="nota" maxlength="500" value="${esc(nota)}" placeholder="pijama, 42, 10 € na Vinted" autocomplete="off"></label>
      <p role="status" class="nota">${esc(aviso || 'Vão para o NAS, que lhes dá o nome e as arruma.')}</p>
      <div class="acoes">${espera && !aEnviar ? '<button class="bt" data-ja>Já mandei tudo desta peça</button>' : ''}${falta.length && !aEnviar ? `<button class="bt" data-outra>${ic('repetir')} Tentar outra vez</button>` : ''}${mal ? `<a class="bt" href="${esc(u)}" target="_blank" rel="noopener">Abrir a página do NAS ${ic('fora')}</a>` : ''}<button class="lig" data-muda>Mudar o endereço</button></div>`
      : `<div class="r-mais"><button data-muda>${cruz}<span>Mandar fotografias para o NAS</span></button></div>`;
    if (q) { const t = [...el.querySelectorAll('[data-q]')].find(x => x.dataset.q === q); if (t) { t.focus({preventScroll: true}); t.setSelectionRange(t.value.length, t.value.length); } }
  };
  sitios.add(f); requestAnimationFrame(f);
  /* enquanto a página está aberta, vai vendo se há perguntas novas */
  const volta = () => { if (!el.isConnected) return; if (!document.hidden && onde()) ve().catch(() => {}); setTimeout(volta, 15000); }; setTimeout(volta, 0);
  const diz = (t, m) => { aviso = t; mal = !!m; pinta(); };
  const da = async (id, t) => { const s = el.querySelectorAll('.r-perg button'); s.forEach(b => b.disabled = true); aviso = t ? 'A corrigir a ficha…' : ''; $('[role=status]', el).textContent = aviso; try { const r = await responde({id}, t); diz(t ? `${r.nome}: ${mudou(r) || 'ficou como estava'}.` : ''); } catch (x) { diz(x.pt || 'Não consegui. Tenta outra vez.', 1); } };
  el.oninput = e => { if ('nota' in e.target.dataset) nota = e.target.value; };
  el.onclick = e => { const b = e.target.closest('button'), id = b?.closest('.r-perg')?.dataset.id;
    if (id) { if (b.dataset.op) da(id, b.dataset.op); else if ('resp' in b.dataset) { const t = $('textarea', b.closest('.r-perg')).value.trim(); if (t) da(id, t); } else if ('naosei' in b.dataset) da(id, ''); else if ('voz' in b.dataset) M.directo.fala('Faz-me as perguntas que há sobre a minha roupa.'); return; }
    if (b && 'ja' in b.dataset) { b.disabled = true; fala('/ja', {}).then(() => diz('O NAS está a ver as fotografias. Demora cerca de um minuto.'), x => diz(x.pt, 1)); return; }
    if (e.target.closest('[data-muda]')) pergunta(); else if (e.target.closest('[data-outra]')) manda([]); };
  el.onchange = e => { if (e.target.type !== 'file') return; const l = [...e.target.files]; e.target.value = ''; e.stopPropagation(); manda(l); };
  el.onkeydown = e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('label')) { e.preventDefault(); $('input', e.target).click(); } };
}
/* o que veio do «Partilhar» do telemóvel: se forem só imagens, pergunta para onde vão. Devolve true se ficou a tratar delas */
async function chegou(el, E, estante) {
  if (!onde()) return false; const l = await E.porChegar(); if (!l.length || !l.every(x => /^image\//.test(x.b?.type))) return false;
  el.innerHTML = `<div class="cartao"><h2>${plural(l.length, 'fotografia', 'fotografias')}</h2><p>Para onde ${l.length === 1 ? 'vai' : 'vão'}?</p><div class="acoes"><button class="bt cheio" data-p="roupa">Guarda-roupa</button><button class="bt" data-p="estante">Estante das partituras</button></div></div>`;
  el.onclick = async e => { const p = e.target.closest('[data-p]')?.dataset.p; if (!p) return; el.onclick = null; if (p === 'estante') return estante(); await E.esquece(); M.ir('roupa-armario'); manda(l.map(x => new File([x.b], x.nome, {type: x.b.type}))); };
  return true;
}
/* ---------- o que o ponto sabe fazer com a roupa, por voz ---------- */
const S = (description, mais) => ({type: 'STRING', description, ...mais}), semNas = () => { if (!onde()) throw 'O endereço do NAS ainda não está posto. Põe-se em Roupa, Guarda-roupa.'; };
M.directo?.ferramentas.push(
  {n: 'ver_perguntas_da_roupa', d: 'Lê as dúvidas que há sobre as peças de roupa fotografadas, quantas fotografias estão por arrumar e as últimas peças. Faz as perguntas à pessoa uma de cada vez.', p: {}, o: [],
    async f() { semNas(); const e = await ve(); return {perguntas: perg.map(({id, nome, pergunta, opcoes}) => ({id, peca: nome, pergunta, opcoes})), fotografias_por_arrumar: espera, ultimas_pecas: (e.ultimas || []).map(x => x.nome)}; }},
  {n: 'corrigir_roupa', d: 'Guarda o que a pessoa disse sobre uma peça de roupa já arrumada: a resposta a uma pergunta ou uma correcção (tipo, tamanho, marca, preço, estado). Demora uns segundos.', p: {id: S('O id da pergunta, se for resposta a uma'), peca: S('O nome da peça, tal como veio, se não houver pergunta'), disse: S('O que a pessoa disse, por palavras dela')}, o: ['disse'],
    async f({id, peca, disse}) { semNas(); if (!String(disse || '').trim() || !(id || peca)) throw 'Falta o que a pessoa disse, ou de que peça fala.'; const r = await responde({id: String(id || ''), nome: String(peca || '')}, String(disse)); return {peca: r.nome, mudou: r.mudou}; }},
  {n: 'nota_das_fotografias', d: 'Guarda o que a pessoa diz sobre a peça que acabou de fotografar e que ainda está por arrumar. Se não houver nenhuma por arrumar, usa corrigir_roupa.', p: {nota: S('O que a pessoa disse da peça')}, o: ['nota'],
    async f({nota: t}) { semNas(); const r = await fala('/nota', {texto: String(t || '')}); if (!r.quantas) throw 'Não há fotografias por arrumar sem nota. Se a peça já está arrumada, usa corrigir_roupa.'; return {fotografias_com_a_nota: r.quantas}; }}
);
M.fotosRoupa = {monta, chegou, endereco, ve};
})();
