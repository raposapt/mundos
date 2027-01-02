/* fotos-roupa.js — só no site: manda fotografias de roupa para o programa que corre no NAS de casa, que lhes dá o nome e as arruma.
   O endereço do NAS fica só neste aparelho. As fotografias vão directas do telemóvel para o NAS, sem passar por mais lado nenhum.
   O site é https e o NAS é http: o Chrome deixa, a partir da versão 142, depois de a pessoa dizer que sim uma vez. Nos outros browsers fica a ligação para a página do NAS. */
(() => {
const M = window.M, L = M.lig; if (!L) return;
const {$, esc, ic} = M, KF = 'mundos-fotos-roupa', onde = () => L.le(KF, '') || '', plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;
const DENTRO = /^(localhost|.*\.local|127\..*|10\..*|192\.168\..*|172\.(1[6-9]|2\d|3[01])\..*|[^.:]+)$/i;
/* aceita «192.168.1.50», «truenas.local:30815» ou o endereço inteiro; só serve um endereço da rede de casa */
function endereco(t) {
  let u; try { u = new URL(/^https?:\/\//i.test(t = t.trim()) ? t : 'http://' + t); } catch { return ''; }
  return t && DENTRO.test(u.hostname) ? `http://${u.hostname}:${u.port || 30815}` : '';
}
let fila = [], falta = [], aEnviar = false, aviso = '', mal = false;
const sitios = new Set(), pinta = () => sitios.forEach(f => f());
async function manda(ficheiros) {
  fila.push(...falta, ...ficheiros); falta = []; if (aEnviar || !fila.length) return; aEnviar = true; mal = false; let ok = 0; const nao = [];
  const base = onde(), espaco = /^http:\/\/(localhost|127\.)/.test(base) ? 'loopback' : 'local';
  for (let f; f = fila.shift();) {
    aviso = `A enviar…${fila.length ? ` Faltam ${fila.length + 1}.` : ''}`; pinta();
    try { const r = await fetch(`${base}/foto?nome=${encodeURIComponent(f.name)}`, {method: 'POST', headers: {'X-Mundos': '1'}, body: f, targetAddressSpace: espaco}); r.ok ? ok++ : [413, 415].includes(r.status) ? nao.push(f.name) : falta.push(f); }
    catch { falta.push(f); }
  }
  aEnviar = false; mal = !!(falta.length || nao.length);
  aviso = [ok && `${plural(ok, 'fotografia enviada', 'fotografias enviadas')}. Ficam arrumadas no NAS daqui a uns minutos.`, falta.length && `${plural(falta.length, 'fotografia não seguiu', 'fotografias não seguiram')}. Confirma que estás na rede de casa e que o browser pode usar a rede local.`, nao.length && `Não serve: ${nao.join(', ')}. Tem de ser JPG, PNG ou WebP.`].filter(Boolean).join(' ');
  pinta();
}
function pergunta(depois) {
  M.folha('Fotografias para o NAS', `<form class="form"><p>Escreve o endereço do teu NAS, o mesmo que usas para abrir a página dele em casa. Fica guardado só neste aparelho.</p><label>Endereço<input name="u" value="${esc(onde())}" placeholder="192.168.1.50" autocapitalize="off" autocomplete="off" spellcheck="false" autofocus></label><p role="alert" hidden>Não parece um endereço da rede de casa. Experimenta com os números, como 192.168.1.50.</p><div class="acoes"><button class="bt cheio">Guardar</button>${onde() ? '<button type="button" class="lig" data-tira>Esquecer o endereço</button>' : ''}</div></form>`, (el, fecha) => {
    $('form', el).onsubmit = e => { e.preventDefault(); const u = endereco(M.campos(e.target).u); if (!u) { $('[role=alert]', el).hidden = false; return; } L.grava(KF, u); aviso = ''; fecha(); pinta(); depois?.(); };
    if ($('[data-tira]', el)) $('[data-tira]', el).onclick = () => { L.grava(KF, ''); aviso = ''; falta = []; fecha(); pinta(); };
  });
}
/* o quadrado grande do + */
function monta(el) {
  const f = () => {
    if (!el.isConnected) { sitios.delete(f); return; }
    const u = onde(), cruz = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v16M4 12h16"/></svg>', maq = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8h3l2-3h6l2 3h3v11H4zM12 9.5a3.5 3.5 0 1 0 0 7a3.5 3.5 0 0 0 0-7z"/></svg>';
    el.innerHTML = u ? `<div class="r-mais"><label tabindex="0">${cruz}<span>Juntar fotografias</span><input type="file" accept="image/*" multiple hidden></label><label tabindex="0">${maq}<span>Tirar fotografia</span><input type="file" accept="image/*" capture="environment" hidden></label></div>
      <p role="status" class="nota">${esc(aviso || 'Vão para o NAS, que lhes dá o nome e as arruma.')}</p>
      <div class="acoes">${falta.length && !aEnviar ? `<button class="bt" data-outra>${ic('repetir')} Tentar outra vez</button>` : ''}${mal ? `<a class="bt" href="${esc(u)}" target="_blank" rel="noopener">Abrir a página do NAS ${ic('fora')}</a>` : ''}<button class="lig" data-muda>Mudar o endereço</button></div>`
      : `<div class="r-mais"><button data-muda>${cruz}<span>Mandar fotografias para o NAS</span></button></div>`;
  };
  sitios.add(f); requestAnimationFrame(f);
  el.onclick = e => { if (e.target.closest('[data-muda]')) pergunta(); else if (e.target.closest('[data-outra]')) manda([]); };
  el.onchange = e => { const l = [...e.target.files]; e.target.value = ''; e.stopPropagation(); manda(l); };
  el.onkeydown = e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('label')) { e.preventDefault(); $('input', e.target).click(); } };
}
/* o que veio do «Partilhar» do telemóvel: se forem só imagens, pergunta para onde vão. Devolve true se ficou a tratar delas */
async function chegou(el, E, estante) {
  if (!onde()) return false; const l = await E.porChegar(); if (!l.length || !l.every(x => /^image\//.test(x.b?.type))) return false;
  el.innerHTML = `<div class="cartao"><h2>${plural(l.length, 'fotografia', 'fotografias')}</h2><p>Para onde ${l.length === 1 ? 'vai' : 'vão'}?</p><div class="acoes"><button class="bt cheio" data-p="roupa">Guarda-roupa</button><button class="bt" data-p="estante">Estante das partituras</button></div></div>`;
  el.onclick = async e => { const p = e.target.closest('[data-p]')?.dataset.p; if (!p) return; el.onclick = null; if (p === 'estante') return estante(); await E.esquece(); M.ir('roupa-armario'); manda(l.map(x => new File([x.b], x.nome, {type: x.b.type}))); };
  return true;
}
M.fotosRoupa = {monta, chegou, endereco};
})();
