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
/* ---------- listas: um repositório privado para cada uma ---------- */
/* no GitHub não se partilha um ficheiro, só o repositório inteiro. Por isso o dos dados e o do brief não servem, nem um que já tenha outra lista. */
const deB64 = s => new TextDecoder().decode(Uint8Array.from(atob(s.replace(/\s/g, '')), c => c.charCodeAt(0)));
const listas = {
  espera: 8000, onde: 'num repositório privado só para ela', cartao: r => `https://github.com/${r.r}/settings/access`,
  async cria(l, nome, texto) {
    const x = await (await pede(l, '')).json(); if (!x.private) throw falha('publico', 'Esse repositório é público: toda a gente veria a lista. Escolhe um privado.');
    const r = await pede(l, '/contents/', {}, [404]), tem = r.status === 404 ? [] : (await r.json()).map(f => f.name); if (tem.some(n => [PASTA, 'brief.json', 'briefs'].includes(n))) throw falha('misto', 'Esse repositório tem os teus dados do Mundos, e quem entrasse na lista via-os. Cria um só para ela.'); if (tem.includes('listas')) throw falha('misto', 'Esse repositório já tem outra lista, e quem entrasse numa via a outra. Cria um só para esta.');
    const p = `listas/${nome.normalize('NFD').replace(/[^\w ]/g, '').trim().replace(/\s+/g, '-').toLowerCase().slice(0, 60) || 'lista'}.mundos.json`; await pede(l, '/contents/' + p, {method: 'PUT', body: JSON.stringify({message: 'Mundos: lista nova', content: await L.b64(new Blob([texto]))})}); return {r: l.r, p};
  },
  async le(l, r, v) { const x = await (await pede(l, '/contents/' + r.p)).json(); return x.sha === v ? {v, igual: 1} : {v: x.sha, texto: deB64(x.content || '')}; },
  escreve: async (l, r, texto, v) => (await (await pede(l, '/contents/' + r.p, {method: 'PUT', body: JSON.stringify({message: 'Mundos: lista', content: await L.b64(new Blob([texto])), sha: v})})).json()).content.sha
};
const entrarLista = l => L.formulario(l?.conv ? 'Entrar na lista pelo GitHub' : 'Um repositório só para esta lista', `<ol class="resp lg-passos">${l?.conv ? `<li>Aceita primeiro o convite do GitHub para <b>${M.esc(l.r)}</b>, que te chega por e-mail.</li><li><a href="https://github.com/settings/tokens/new?scopes=repo&description=Mundos" target="_blank" rel="noopener">Cria uma chave clássica</a> com «repo» marcado. As mais recentes não abrem repositórios de outra pessoa. Atenção: esta chave chega a todos os teus repositórios; fica só neste aparelho.</li>` : `<li><a href="https://github.com/new?name=mundos-lista&visibility=private" target="_blank" rel="noopener">Cria um repositório</a> privado, vazio, só para esta lista. Quem convidares vê tudo o que lá estiver.</li><li><a href="https://github.com/settings/personal-access-tokens/new" target="_blank" rel="noopener">Cria uma chave</a> que chegue só a esse repositório, com «Contents» em «Read and write».</li>`}</ol>
  <label>Repositório<input name="r" required value="${M.esc(l?.r || '')}" ${l?.r ? 'readonly' : ''} autocapitalize="none" spellcheck="false" pattern="\\s*[\\w.\\-]+/[\\w.\\-]+\\s*" placeholder="utilizador/mundos-lista"></label><label>Chave<input name="t" type="password" autocomplete="off" required placeholder="${l?.conv ? 'ghp_…' : 'github_pat_…'}"></label><button class="bt cheio">Ligar</button>`, async v => {
  const r = v.r.trim(), id = 'github:' + r.toLowerCase(), ja = L.uma(id); if (ja && ja.so !== 'listas' || brief()?.r?.toLowerCase() === r.toLowerCase()) throw falha('misto', 'Esse repositório tem os teus dados do Mundos. Cria outro, só para a lista.');
  const n = {id, f: 'github', nome: r, r, t: v.t.trim(), so: 'listas', ...(l?.conv || ja?.conv ? {conv: 1} : {}), falta: null}; await pede(n, ''); return L.poe(n);
});
const brief = () => L.le('mundos-brief-liga');
const entrar = l => { const br = brief(), b = l ? {...l, t: l.t || (br?.r?.toLowerCase() === l.r.toLowerCase() ? br.t : '')} : br; return L.formulario('Repositório privado do GitHub', `<ol class="resp lg-passos"><li><a href="https://github.com/new?name=mundos-dados&visibility=private" target="_blank" rel="noopener">Cria um repositório</a> privado, por exemplo «mundos-dados». Se já recebes lá o brief da manhã, é esse.</li><li><a href="https://github.com/settings/personal-access-tokens" target="_blank" rel="noopener">Cria uma chave</a> que chegue só a esse repositório, com «Contents» em «Read and write». A do brief também serve, se lhe mudares essa permissão.</li></ol>
  <label>Repositório<input name="r" required value="${M.esc(b?.r || '')}" autocapitalize="none" spellcheck="false" pattern="\\s*[\\w.\\-]+/[\\w.\\-]+\\s*" placeholder="utilizador/mundos-dados"></label><label>Chave<input name="t" type="password" autocomplete="off" ${b?.t ? 'placeholder="A mesma do brief"' : 'required placeholder="github_pat_…"'}></label><button class="bt cheio">Ligar</button>`, async v => {
  const r = v.r.trim(), n = {id: 'github:' + r.toLowerCase(), f: 'github', nome: r, r, t: v.t.trim() || (b?.r === r || !v.t.trim() ? b?.t : ''), falta: null}; if (!n.t) throw falha('forma', 'Falta a chave.'); if (L.uma(n.id)?.so) throw falha('misto', 'Esse repositório é de uma lista partilhada. Os teus dados precisam de outro.'); await dados.lista(n); return L.poe(n);
}); };
L.fornecedor('github', {nome: 'GitHub', sigla: 'GH', dados, listas, diz: {dados: 'Um repositório teu, privado. Não precisa de ID nem de aplicação.', listas: 'Um repositório privado para cada lista. É o mais trabalhoso para quem convidas.'}, liga: (uso, l) => uso === 'listas' ? entrarLista(l) : entrar(l), entra: l => l.so === 'listas' ? entrarLista(l) : entrar(l), tem: (l, uso) => uso === 'listas' ? l.so === 'listas' : !l.so, SO_LE});
})();
