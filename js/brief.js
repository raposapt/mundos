/* brief.js — no site, o brief da manhã vem de um repositório privado da própria pessoa no GitHub (brief.json).
   A chave só lê esse repositório e fica neste aparelho, fora do prefixo «mundos1:», para não ir na cópia de segurança.
   Dentro do Claude não faz nada: lá o brief chega por estado/brief. */
(() => {
const M = window.M, {$, esc, ic} = M; if (window.claude?.use) return;
const KL = 'mundos-brief-liga', KB = 'mundos-brief', FICH = 'brief.json';
const le = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, poe = (k, v) => { try { v ? localStorage.setItem(k, JSON.stringify(v)) : localStorage.removeItem(k); } catch {} };
let b = le(KB), erro = '', aLer = null, ultima = 0;
const bom = x => x && typeof x === 'object' && /^\d{4}-\d\d-\d\d$/.test(x.dia) && typeof x.titulo === 'string' && ['actos', 'atencao', 'resolvido', 'seccoes'].every(k => !x[k] || Array.isArray(x[k]));
const pede = async l => {
  let r; try { r = await fetch(`https://api.github.com/repos/${l.r}/contents/${FICH}`, {headers: {Authorization: 'Bearer ' + l.t, Accept: 'application/vnd.github.raw+json', 'X-GitHub-Api-Version': '2022-11-28'}, cache: 'no-store'}); } catch { throw 'Sem ligação ao GitHub.'; }
  if (r.status === 401) throw 'O GitHub não aceitou a chave. Pode ter caducado.';
  if (r.status === 404) { /* tanto pode faltar o ficheiro como o acesso ao repositório */ const q = await fetch(`https://api.github.com/repos/${l.r}`, {headers: {Authorization: 'Bearer ' + l.t}}).catch(() => null); if (q?.ok) return null; throw 'A chave não chega a esse repositório. Confirma o nome e que a chave o inclui.'; }
  if (!r.ok) throw `O GitHub respondeu com o erro ${r.status}.`;
  let x; try { x = JSON.parse(await r.text()); } catch { throw 'O brief chegou estragado.'; } if (!bom(x)) throw 'O brief chegou com outra forma.'; return x;
};
const B = M.briefFora = {
  le: () => b,
  vai: () => aLer = aLer || (async () => { const l = le(KL); if (!l) return; ultima = Date.now(); try { const x = await pede(l); erro = ''; if (x && x.gerado !== b?.gerado) { b = x; poe(KB, b); M.agenda.pinta(); } } catch (e) { erro = String(e); } })().finally(() => { aLer = null; }),
  /* o cartão das Definições */
  monta(el) {
    if (!el) return; const l = le(KL);
    el.innerHTML = l ? `<h2>Brief da manhã</h2><p>${erro ? esc(erro) : b ? `Ligado. O último é de ${esc(M.porExtenso(M.deIso(b.dia)))}.` : 'Ligado. Ainda não chegou nenhum brief.'} Vem de <b>${esc(l.r)}</b>.</p><div class="acoes"><button class="bt" data-b="ler">${ic('repetir')} Ler agora</button><button class="bt" data-b="tira">Desligar neste aparelho</button></div>`
      : `<h2>Brief da manhã</h2><p>Aparece na agenda, como na app. Traz coisas tuas, por isso vem de um repositório <b>privado</b> do teu GitHub, e não deste site.</p><ol class="resp"><li><a href="https://github.com/new?name=mundos-dados&visibility=private" target="_blank" rel="noopener">Cria o repositório</a> «mundos-dados», privado.</li><li><a href="https://github.com/settings/personal-access-tokens/new" target="_blank" rel="noopener">Cria uma chave</a>. Em «Repository access» escolhe só esse repositório. Em «Permissions» dá-lhe «Contents», só de leitura.</li><li>Cola-a aqui, em cada aparelho.</li></ol><form class="form"><label>Repositório<input name="r" required value="raposapt/mundos-dados" autocapitalize="none" spellcheck="false" pattern="[\\w.\\-]+/[\\w.\\-]+"></label><label>Chave<input name="t" type="password" required autocomplete="off" placeholder="github_pat_…"></label><button class="bt cheio" style="justify-self:start">Ligar</button><p class="nota" data-er role="status">A chave fica só neste aparelho e não vai na cópia de segurança.</p></form>`;
    const f = $('form', el); if (f) { if (!/^raposapt\./.test(location.hostname)) f.r.value = ''; f.onsubmit = async e => { e.preventDefault(); const v = M.campos(f), n = {r: v.r.trim(), t: v.t.trim()}, bt = $('button', f); bt.disabled = true; try { const x = await pede(n); poe(KL, n); erro = ''; if (x) { b = x; poe(KB, b); } M.avisa(x ? 'Brief ligado.' : 'Ligado. O brief aparece quando o próximo for escrito.'); B.monta(el); M.agenda.pinta(); } catch (y) { $('[data-er]', f).textContent = String(y); bt.disabled = false; } }; }
    el.onchange = e => e.stopPropagation();   /* as Definições tratam qualquer mudança como sendo de um calendário */
    el.onclick = async e => { const x = e.target.closest('[data-b]')?.dataset.b; if (x === 'ler') { await B.vai(); B.monta(el); } else if (x === 'tira') { poe(KL); poe(KB); b = null; erro = ''; B.monta(el); M.agenda.pinta(); } };
  }
};
/* lê ao abrir, ao voltar à página, e de quarto em quarto de hora enquanto faltar o de hoje */
const talvez = min => { if (document.visibilityState === 'visible' && b?.dia !== M.iso() && Date.now() - ultima > min * 6e4) B.vai(); };
B.vai(); document.addEventListener('visibilitychange', () => talvez(2)); setInterval(() => talvez(15), 6e4);
})();
