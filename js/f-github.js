/* f-github.js — um repositório privado do GitHub como casa dos dados. É o mesmo de onde vem o brief da manhã.
   Com uma chave que só lê, serve para trazer uma vez o que lá estiver; com uma que também escreve, serve de casa. */
(() => {
const M = window.M, L = M.lig; if (!L) return;
const {falha} = L, API = 'https://api.github.com/repos/', PASTA = 'mundos';
const cab = l => ({Authorization: 'Bearer ' + l.t, 'X-GitHub-Api-Version': '2022-11-28'});
const SO_LE = 'A chave do GitHub só lê. Em github.com, Settings, Developer settings, Fine-grained tokens, abre a chave, carrega em «Edit» e muda «Contents» para «Read and write». Não é preciso copiá-la outra vez.';
const pede = async (l, cam, o = {}, aceita = []) => {
  const r = await L.busca(API + l.r + cam, {cache: 'no-store', ...o, headers: {...cab(l), Accept: 'application/vnd.github+json', ...o.headers}}, 'GitHub'); if (r.ok || aceita.includes(r.status)) return r; const m = (await r.json().catch(() => ({}))).message || '';
  if (r.status === 401) { L.uma(l.id) && L.poe({id: l.id, falta: 'entrar'}); throw falha('entrar', 'O GitHub não aceitou a chave. Pode ter caducado.', {lig: l.id}); }
  if (r.status === 403 && /not accessible/i.test(m)) throw falha('so-le', SO_LE); if (r.status === 409 || r.status === 422) throw falha('conflito', '');
  throw falha(r.status === 404 ? 'longe' : 'unavailable', r.status === 404 ? 'A chave não chega a esse repositório. Confirma o nome e que a chave o inclui.' : `O GitHub respondeu com o erro ${r.status}.`, {http: r.status});
};
const dados = {
  espera: 25000,   /* cada escrita é uma revisão do repositório: juntam-se mais mudanças em cada uma */
  onde: 'na pasta «mundos» do teu repositório privado',
  async lista(l) { const r = await pede(l, `/contents/${PASTA}`, {}, [404]); if (r.status === 404) { await pede(l, ''); return []; } return (await r.json()).filter(f => /\.json$/.test(f.name)).map(f => ({nome: f.name.slice(0, -5), v: f.sha})); },
  le: async (l, f) => (await pede(l, `/contents/${PASTA}/${encodeURIComponent(f.nome)}.json`, {headers: {Accept: 'application/vnd.github.raw+json'}})).text(),
  async escreve(l, nome, texto, f) { const r = await pede(l, `/contents/${PASTA}/${encodeURIComponent(nome)}.json`, {method: 'PUT', body: JSON.stringify({message: `Mundos: ${nome}`, content: await L.b64(new Blob([texto])), ...(f ? {sha: f.v} : {})})}); return {nome, v: (await r.json()).content.sha}; }
};
const brief = () => L.le('mundos-brief-liga');
const entrar = l => { const br = brief(), b = l ? {...l, t: l.t || (br?.r?.toLowerCase() === l.r.toLowerCase() ? br.t : '')} : br; return L.formulario('Repositório privado do GitHub', `<ol class="resp lg-passos"><li><a href="https://github.com/new?name=mundos-dados&visibility=private" target="_blank" rel="noopener">Cria um repositório</a> privado, por exemplo «mundos-dados». Se já recebes lá o brief da manhã, é esse.</li><li><a href="https://github.com/settings/personal-access-tokens" target="_blank" rel="noopener">Cria uma chave</a> que chegue só a esse repositório, com «Contents» em «Read and write». A do brief também serve, se lhe mudares essa permissão.</li></ol>
  <label>Repositório<input name="r" required value="${M.esc(b?.r || '')}" autocapitalize="none" spellcheck="false" pattern="\\s*[\\w.\\-]+/[\\w.\\-]+\\s*" placeholder="utilizador/mundos-dados"></label><label>Chave<input name="t" type="password" autocomplete="off" ${b?.t ? 'placeholder="A mesma do brief"' : 'required placeholder="github_pat_…"'}></label><button class="bt cheio">Ligar</button>`, async v => {
  const r = v.r.trim(), n = {id: 'github:' + r.toLowerCase(), f: 'github', nome: r, r, t: v.t.trim() || (b?.r === r || !v.t.trim() ? b?.t : ''), falta: null}; if (!n.t) throw falha('forma', 'Falta a chave.'); await dados.lista(n); return L.poe(n);
}); };
L.fornecedor('github', {nome: 'GitHub', sigla: 'GH', dados, diz: 'Um repositório teu, privado. Não precisa de ID nem de aplicação.', liga: (uso, l) => entrar(l), entra: entrar, tem: () => true, SO_LE});
})();
