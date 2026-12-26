/* m-ligacoes.js — Definições, Ligações: que serviço serve para cada coisa.
   Um cartão por uso, cada um com quantos serviços a pessoa quiser; no fim, as contas deste aparelho. */
(() => {
const M = window.M, L = M.lig; if (!L) return;
const {$, $$, esc, ic} = M, A = M.agenda, D = M.drives, enc = encodeURIComponent;
const tem = L.tem = (l, uso) => { const f = L.f(l); return !!f?.[uso] && (!f.tem || !!f.tem(l, uso)); };
const USOS = {agenda: 'calendários', dados: 'dados do Mundos', ficheiros: 'ficheiros', ia: 'assistente', artigos: 'artigos', correio: 'correio', arruma: 'arquivar e-mails', listas: 'listas'};
const sigla = (l, uso) => L.marca(l.f, uso), hora = t => { const d = new Date(t), h = M.hora(d.getHours() * 60 + d.getMinutes()); return M.iso(d) === M.iso() ? 'às ' + h : `a ${d.getDate()} de ${M.MESES[d.getMonth()]}, às ${h}`; };
const aviso = (txt, bt = '') => `<div class="lg-av"><p>${txt}</p>${bt}</div>`;
const falta = l => l.falta ? aviso(`${esc(L.f(l).nome)} pede que entres outra vez com ${esc(l.nome)}.`, `<button class="bt" data-entra="${esc(l.id)}">Voltar a entrar</button>`) : '';
/* uma conta ligada noutro aparelho: pelo identificador sabe-se qual é, faltam-lhe as chaves, que não viajam */
const pseudo = id => { const [f, ...r] = id.split(':'), n = r.join(':'), i = n.lastIndexOf(':'); return f === 'nextcloud' ? {id, f, base: 'https://' + n.slice(0, i), u: n.slice(i + 1), nome: n} : f === 'github' ? {id, f, r: n, nome: n} : {id, f, nome: n}; };
const nomeDe = L.nomeDe = id => { const l = L.uma(id) || pseudo(id); return `${L.F[l.f]?.nome || l.f}, ${l.nome}`; };

/* ---------- calendários ---------- */
/* junta à lista os calendários de uma conta. Os que já lá estavam sem conta (vieram da app do Claude) passam a ser desta, com o mundo e as escolhas que tinham. */
const juntaCalendarios = async l => {
  const lista = await L.f(l).agenda.lista(l), c = JSON.parse(JSON.stringify(A.cfg())); let novos = 0;
  for (const x of lista) {
    const meu = c.calendarios.find(y => y.lig === l.id && y.id === x.id) || c.calendarios.find(y => !y.lig && (y.id === x.id || (x.principal && y.id === 'primary')));
    if (meu) { if (!meu.lig) novos++; if (meu.id === 'primary') { meu.id = x.id; if (/^O meu calendário$/.test(meu.n)) meu.n = x.n; } Object.assign(meu, {lig: l.id, w: x.escreve ? 1 : 0, ...(x.cor ? {cor: x.cor} : {})}); }
    else { novos++; c.calendarios.push({id: x.id, n: x.n, lig: l.id, w: x.escreve ? 1 : 0, ...(x.cor ? {cor: x.cor} : {}), on: x.vista !== false, agenda: true}); }
  }
  c.calendarios = c.calendarios.filter(y => y.lig !== l.id || lista.some(x => x.id === y.id)); M.poe('estado/agenda', c); return novos;
};
const leAgenda = async () => { try { const n = await A.carrega(); M.avisa(`${n} ${n === 1 ? 'compromisso' : 'compromissos'} nos próximos dias.`); } catch (e) { M.avisa(e?.pt || 'Não consegui ler os calendários.'); } pinta('agenda'); };
L.quandoLiga('agenda', async l => { try { await juntaCalendarios(l); } catch (e) { console.warn('calendários', e); M.avisa(e?.pt || 'A conta ficou ligada, mas não consegui ler a lista de calendários.'); return pinta(); } pinta(); return leAgenda(); });
/* escrever é uma autorização à parte: fica guardado para que calendário era, porque pode ser preciso sair da página */
const escolheEscrita = async v => {
  const c = {...A.cfg()}; if (!v) { delete c.escreve; M.poe('estado/agenda', c); return; } const i = v.indexOf('|'), q = {lig: v.slice(0, i), id: v.slice(i + 1)}, l = L.uma(q.lig), ag = L.f(l)?.agenda;
  if (ag?.podeEscrever && !ag.podeEscrever(l)) { L.poeUso('escrita', q); try { if (!await ag.pedeEscrever(l)) throw {pt: 'Sem essa autorização não posso escrever lá.'}; } catch (e) { if (e?.code !== 'cancelled') M.avisa(e?.pt || 'Não consegui.'); return pinta('agenda'); } }
  ficaEscrita(q);
};
const ficaEscrita = q => { L.poeUso('escrita', null); M.poe('estado/agenda', {...A.cfg(), escreve: q}); pinta('agenda'); M.avisa('Os compromissos novos vão para esse calendário.'); };
L.quandoLiga('escreve', () => { const q = L.uso('escrita'); if (q) ficaEscrita(q); });
function sAgenda() {
  const c = A.cfg(), cs = c.calendarios.map((x, i) => ({...x, i})), contas = L.todas('agenda').filter(l => tem(l, 'agenda')), fora = A.porLigar(), orf = cs.filter(x => !x.lig && x.on), mundos = M.todos(), e = c.escreve;
  const linha = x => `<li><span><b><i class="lg-cor" style="--k:${/^#[0-9a-f]{3,8}$/i.test(x.cor || '') ? x.cor : '#8a8577'}"></i>${esc(x.n)}</b></span><span class="lg-e"><label class="int"><input type="checkbox" data-on="${x.i}" ${x.on ? 'checked' : ''}><i></i>Ler</label><label class="int"><input type="checkbox" data-ag="${x.i}" ${x.agenda !== false ? 'checked' : ''} ${x.on ? '' : 'disabled'}><i></i>Na agenda</label><select data-mundo="${x.i}" aria-label="Mundo de ${esc(x.n)}"><option value="">Sem mundo</option>${mundos.map(m => `<option value="${esc(m.id)}" ${x.m === m.id ? 'selected' : ''}>${esc(m.nome)}</option>`).join('')}</select></span></li>`;
  const podem = contas.flatMap(l => cs.filter(x => x.lig === l.id && x.w).map(x => [`${l.id}|${x.id}`, `${x.n} (${l.nome})`]));
  return `<h2>Calendários</h2><p class="nota">Liga as contas que quiseres: juntam-se todas na mesma agenda, e um compromisso que esteja em dois calendários aparece uma vez.</p>
  ${contas.map(l => `<div class="lg-c"><h3>${sigla(l, 'agenda')}${esc(l.nome)}</h3>${falta(l) || (A.falhas?.get(l.id)?.pt ? aviso(esc(A.falhas.get(l.id).pt)) : '')}<ul class="linhas">${cs.filter(x => x.lig === l.id).map(linha).join('') || '<li class="nota">Ainda não li os calendários desta conta.</li>'}</ul></div>`).join('')}
  ${fora.map(id => aviso(`<b>${esc(nomeDe(id))}</b> está na tua agenda, mas ainda não neste aparelho.`, `<button class="bt" data-fora="${esc(id)}" data-uso="agenda">Entrar aqui</button>`)).join('')}
  ${orf.length ? `<p class="nota">Da app do Claude vieram ${orf.length === 1 ? 'o calendário' : 'os calendários'} ${orf.map(x => `«${esc(x.n)}»`).join(', ')}. ${orf.length === 1 ? 'Volta' : 'Voltam'} a aparecer, com o mundo que ${orf.length === 1 ? 'tinha' : 'tinham'}, quando ligares a conta ${orf.length === 1 ? 'dele' : 'deles'}.</p>` : ''}
  <div class="acoes"><button class="bt${contas.length ? '' : ' cheio'}" data-junta="agenda">${ic('mais')} ${contas.length ? 'Outra conta' : 'Ligar calendários'}</button>${contas.length ? `<button class="bt" data-ler>${ic('repetir')} Ler agora</button>` : ''}</div>
  ${contas.length ? `<label class="lg-l"><span><b>Onde escrever</b><small>Para pores lá o plano da semana. Só se escreve quando carregas nesse botão.</small></span><select data-escreve><option value="">Em nenhum</option>${podem.map(([v, t]) => `<option value="${esc(v)}" ${e && v === `${e.lig}|${e.id}` ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select></label>` : ''}${A.lido && contas.length ? `<p class="nota">Última leitura ${hora(A.lido)}.</p>` : ''}`;
}

/* ---------- a casa dos dados, e a de cada lista ---------- */
const daApp = () => { const b = L.le('mundos-brief-liga'), g = L.todas('dados').find(l => l.f === 'github'); return g || (b?.t ? {id: 'github:' + b.r.toLowerCase(), f: 'github', nome: b.r, r: b.r, t: b.t} : null); };
let haApp = null;   /* há dados da app do Claude à espera no repositório privado? */
const espreita = async () => { const l = daApp(); if (!l || haApp || L.uso('trouxe') || M.casa.usadas().includes(l.id)) return; try { if ((await L.F.github.dados.lista(l)).length) { haApp = l; pinta('dados'); } } catch {} };
const nomeLista = g => M.casa.LISTAS.find(x => x[0] === g)?.[1] || '';
const mudaCasa = L.mudaCasa = id => {
  const l = L.uma(id), f = L.f(l); if (id && !tem(l, 'dados')) { L.poeUso('lista', null); pinta('dados'); return L.liga(l.f, 'dados', l); }
  M.folha(id ? 'Guardar os dados aí?' : 'Guardar só neste aparelho?', `<p>${id ? `Os dados do Mundos passam a viver ${esc(f.dados.onde)}, em <b>${esc(l.nome)}</b>. Vai para lá o que está aqui, menos as listas que tenham sítio próprio; se já lá houver dados do Mundos, juntam-se os dois, sem repetir nada.` : 'Deixas de sincronizar neste aparelho, menos as listas que tenham sítio próprio. O que está aqui fica aqui, e o que está na casa de agora fica lá como está.'}</p>${id ? `<p class="nota">Antes disso guardo uma fotografia do que tens aqui, para poderes voltar atrás no separador Dados.${M.casa.lig() ? ' A casa de agora fica como está.' : ''}</p>` : ''}<div class="acoes"><button class="bt cheio" data-sim>${id ? 'Mudar para aí' : 'Só neste aparelho'}</button></div><p class="nota" data-pr role="status"></p>`, (el, fecha) => {
    el.querySelector('[data-sim]').onclick = async e => { const b = e.target; b.disabled = true; $('[data-pr]', el).textContent = id ? 'A copiar…' : ''; try { await M.casa.muda(id); if (el.isConnected) fecha(); M.avisa(id ? 'Feito. Os outros aparelhos vêem o mesmo quando ligares lá esta conta.' : 'Agora fica tudo só aqui.'); } catch (x) { if (el.isConnected) { $('[data-pr]', el).textContent = x?.pt || 'Não consegui.'; b.disabled = false; } } pinta('dados'); };
  }); pinta('dados');
};
/* uma lista só. v: uma ligação, '' neste aparelho, '-' com o resto, '+' para juntar outra conta */
const mudaLista = L.mudaLista = async (g, v) => {
  if (v === '+') { L.poeUso('lista', g); return L.junta('dados', 'Onde guardar: ' + nomeLista(g)); } const id = v === '-' ? null : v, l = L.uma(id), nome = nomeLista(g), antes = M.casa.lig(g), nova = id ?? M.casa.lig();
  if (id && !l) return; if (l && !tem(l, 'dados')) { L.poeUso('lista', g); return L.liga(l.f, 'dados', l); }
  if (nova === antes) { await M.casa.muda(id, g); return pinta('dados'); }
  const d = L.uma(nova), onde = nova ? d ? `${esc(L.f(d).dados.onde)}, em <b>${esc(d.nome)}</b>` : esc(nomeDe(nova)) : '';
  M.folha(nome, `<p>${nova ? `Esta lista passa a viver ${onde}. Vai para lá tudo o que tens; se já lá houver alguma coisa dela, juntam-se as duas, sem repetir nada.` : 'Esta lista deixa de sincronizar: fica só em cada aparelho, como está agora.'}${antes ? ` Em ${esc(nomeDe(antes))} fica uma cópia, que deixa de mudar.` : ''}</p><div class="acoes"><button class="bt cheio" data-sim>${nova ? 'Mudar para aí' : 'Só neste aparelho'}</button></div><p class="nota" data-pr role="status"></p>`, (el, fecha) => {
    $('[data-sim]', el).onclick = async e => { const b = e.target, pr = $('[data-pr]', el); b.disabled = true; pr.textContent = nova ? 'A copiar…' : ''; try { await M.casa.muda(id, g); if (el.isConnected) fecha(); M.avisa(`${nome}: ${nova ? 'já está no sítio novo.' : 'agora só neste aparelho.'}`); } catch (x) { if (el.isConnected) { pr.textContent = x?.pt || 'Não consegui.'; b.disabled = false; } } pinta('dados'); };
  });
};
L.quandoLiga('dados', l => { const g = L.uso('lista'); L.poeUso('lista', null); return g ? mudaLista(g, l.id) : mudaCasa(l.id); });
/* a Drive para tudo: os dados e os ficheiros que ainda não tenham sítio */
L.quandoLiga('tudo', async l => { try { await M.casa.muda(l.id); if (!D.cfg()['*']) D.poe('*', l.id); M.avisa('Os dados já estão na tua Google Drive, e os ficheiros novos passam a ir para lá.'); } catch (x) { M.avisa(x?.pt || 'A conta ficou ligada, mas não consegui guardar lá os dados.'); } pinta(); });
function sListas(cs) {
  const C = M.casa, linha = ([g, n]) => { const p = C.propria(g), v = p ?? '-', id = C.lig(g), s = C.sit(id), l = L.uma(id), st = p == null ? '' : !id ? 'Não sincroniza.' : !l ? 'Falta entrar nesta conta, aqui.' : s.s === 'sim' ? `Guardada ${hora(C.em(id))}.` : s.s === 'liga' ? 'A sincronizar…' : esc(s.m);
    return `<li><span><b>${n}</b>${st ? `<small>${st}</small>` : ''}</span><select data-lista="${g}" aria-label="Onde fica: ${n}"><option value="-" ${v === '-' ? 'selected' : ''}>Com o resto</option><option value="" ${v === '' ? 'selected' : ''}>Só neste aparelho</option>${cs.map(x => `<option value="${esc(x.id)}" ${v === x.id ? 'selected' : ''}>${esc(L.nome(x))}</option>`).join('')}${p && !cs.some(x => x.id === p) ? `<option value="${esc(p)}" selected>${esc(nomeDe(p))}, por ligar aqui</option>` : ''}<option value="+">Juntar outro sítio…</option></select></li>`; };
  const fora = C.usadas().filter(id => !L.uma(id) && id !== C.lig()), mal = C.usadas().map(id => L.uma(id)).filter(l => l?.falta && l.id !== C.lig());
  return `<h3 class="lg-h">Cada lista no seu sítio</h3><p class="nota">Uma lista pode viver noutro serviço: a leitura num e os filmes noutro, por exemplo.</p>
  ${fora.map(id => aviso(`${esc(C.listasDe(id).map(x => x[1]).join(', '))}: em <b>${esc(nomeDe(id))}</b>, que ainda não está neste aparelho.`, `<button class="bt" data-fora="${esc(id)}" data-uso="dados">Entrar aqui</button>`)).join('')}${mal.map(falta).join('')}
  <ul class="linhas lg-t">${C.LISTAS.map(linha).join('')}</ul>`;
}
function sDados() {
  const act = M.casa.lig(), s = M.sinc, em = M.casa.em(), cs = L.todas('dados'); espreita();
  const op = (id, t, sub) => `<label class="lg-r"><input type="radio" name="casa" value="${esc(id)}" ${act === id ? 'checked' : ''}><span><b>${t}</b><small>${sub}</small></span></label>`;
  const est = !act ? '' : s === 'sim' ? `Tudo guardado${em ? ', ' + hora(em) : ''}.` : s === 'liga' ? 'A sincronizar…' : esc(M.casa.erro() || 'À espera da rede. O que fizeres fica guardado aqui e segue depois.');
  return `<h2>Dados do Mundos</h2><p class="nota">O plano, os mundos, os registos, as listas e as fichas vivem no sítio que escolheres. Ao mudar, vai tudo para o novo, e o antigo fica como estava.</p>
  ${!act && L.podeSair ? `<div class="lg-av"><p><b>Google Drive para tudo.</b> Os dados passam para a tua Drive, e os ficheiros que juntares a seguir também, com uma autorização só. Depois podes mudar o que quiseres.</p><button class="bt cheio" data-tudo>Começar com o Google Drive</button></div>` : ''}
  ${haApp && !L.uso('trouxe') && act !== haApp.id ? aviso('Os teus dados da app do Claude estão no teu repositório privado, prontos a vir para aqui.', '<button class="bt cheio" data-traz>Trazer para aqui</button>') : ''}
  <div role="radiogroup" aria-label="Onde ficam os dados">${op('', 'Este aparelho', 'Nada sai daqui, e nada chega dos outros aparelhos.')}${cs.map(l => op(l.id, `${sigla(l)}${esc(L.f(l).nome)}, ${esc(l.nome)}`, tem(l, 'dados') ? L.f(l).dados.onde.replace(/^./, x => x.toUpperCase()) + '.' : 'Falta dares essa autorização; peço-a quando escolheres.')).join('')}</div>
  ${act ? `<p class="lg-st" data-s="${s}">${est}</p>` : ''}${act ? falta(L.uma(act) || {}) : ''}
  <div class="acoes"><button class="bt" data-junta="dados">${ic('mais')} ${cs.length ? 'Outro sítio' : 'Escolher outro sítio'}</button>${M.casa.usadas().length ? `<button class="bt" data-ronda>${ic('repetir')} Sincronizar agora</button>` : ''}</div>
  ${sListas(cs)}`;
}

/* ---------- ficheiros ---------- */
L.quandoLiga('ficheiros', l => { const v = L.uso('drive') || '*'; L.poeUso('drive', null); D.poe(v, l.id); pinta('ficheiros'); M.avisa(v === '*' ? 'Os ficheiros novos vão para essa drive.' : 'Esse tipo passa a ir para essa drive.'); });
const poeDrive = L.poeDrive = async (tipo, v) => { if (v === '-') return D.poe(tipo, null); if (v === '+') { L.poeUso('drive', tipo); return L.junta('ficheiros', 'Onde guardar ficheiros'); } const l = L.uma(v); if (l && !tem(l, 'ficheiros')) { L.poeUso('drive', tipo); return L.liga(l.f, 'ficheiros', l); } D.poe(tipo, v); };
function sFicheiros() {
  const c = D.cfg(), ds = L.todas('ficheiros'), conta = {}; for (const r of Object.values(M.le('estado/estante-nuvem', {}))) for (const [lig] of r.l || []) conta[lig] = (conta[lig] || 0) + 1;
  const sel = (tipo, n) => { const v = tipo in c ? c[tipo] : tipo === '*' ? '' : '-', conhece = v === '-' || v === '' || ds.some(l => l.id === v); return `<select data-tipo="${tipo}" aria-label="${esc(n)}">${tipo === '*' ? '' : `<option value="-" ${v === '-' ? 'selected' : ''}>Como por omissão</option>`}<option value="" ${v === '' ? 'selected' : ''}>Só neste aparelho</option>${ds.map(l => `<option value="${esc(l.id)}" ${v === l.id ? 'selected' : ''}>${esc(L.nome(l))}</option>`).join('')}${conhece ? '' : `<option value="${esc(v)}" selected>${esc(nomeDe(v))}, por ligar aqui</option>`}<option value="+">Juntar outra…</option></select>`; };
  const fora = [...new Set([...Object.values(c), ...Object.keys(conta)])].filter(id => id && !L.uma(id));
  return `<h2>Ficheiros</h2><p class="nota">Cada tipo pode ter a sua drive. Mudar só conta para os ficheiros novos: os que já lá estão continuam a abrir de onde estão.</p>
  ${fora.map(id => aviso(`<b>${esc(nomeDe(id))}</b> ${conta[id] ? `tem ${conta[id]} ${conta[id] === 1 ? 'ficheiro teu' : 'ficheiros teus'}` : 'é uma das tuas drives'}, mas ainda não está ligada neste aparelho.`, `<button class="bt" data-fora="${esc(id)}" data-uso="ficheiros">Entrar aqui</button>`)).join('')}${ds.filter(l => l.falta && tem(l, 'ficheiros')).map(falta).join('')}
  <ul class="linhas lg-t"><li><span><b>Por omissão</b></span>${sel('*', 'Por omissão')}</li>${D.TIPOS.map(([k, n]) => `<li><span><b>${n}</b></span>${sel(k, n)}</li>`).join('')}
  <li><span><b>Filmes e séries</b><small>Aqui só fica a ficha. Com o endereço do teu Jellyfin, ou a palavra «plex», cada filme abre lá.</small></span><input data-cinema value="${esc(M.cfg('cinemaEm', ''))}" placeholder="https://jellyfin… ou plex" aria-label="Endereço do Jellyfin, ou plex" autocapitalize="none" spellcheck="false"></li></ul>
  ${ds.some(l => tem(l, 'ficheiros')) ? `<p class="nota">${ds.filter(l => conta[l.id]).map(l => `${conta[l.id]} em ${esc(L.nome(l))}`).join(', ') || 'Ainda não há ficheiros nas drives.'}${ds.some(l => conta[l.id]) ? '.' : ''} As partituras que já tens levam-se na Estante, no botão «Levar para os outros aparelhos».</p>` : ''}
  <div class="acoes"><button class="bt" data-junta="ficheiros">${ic('mais')} Juntar uma drive</button></div>`;
}
/* onde se vê um filme da lista: o Jellyfin ou o Plex da pessoa, se os houver */
M.verFilme = nome => { const v = M.cfg('cinemaEm', '').trim(); if (/^plex$/i.test(v) || /app\.plex\.tv/i.test(v)) return {u: 'https://app.plex.tv/desktop/#!/search?pivot=top&query=' + enc(nome), n: 'Plex'}; if (!/^https?:\/\//.test(v)) return null; return {u: v.replace(/\/(web\/?.*)?$/, '') + '/web/#/search.html?query=' + enc(nome), n: 'Jellyfin'}; };

/* ---------- as contas deste aparelho ---------- */
const usosDe = l => { const c = A.cfg().calendarios.filter(x => x.lig === l.id && x.on).length, d = D.cfg(), s = []; if (c) s.push(c === 1 ? '1 calendário' : c + ' calendários'); if (M.casa.lig() === l.id) s.push('dados do Mundos'); s.push(...M.casa.LISTAS.filter(([g]) => M.casa.propria(g) === l.id).map(x => x[1].toLowerCase())); const t = Object.entries(d).filter(([, v]) => v === l.id).map(([k]) => k === '*' ? 'ficheiros por omissão' : D.TIPOS.find(x => x[0] === k)?.[1].toLowerCase()).filter(Boolean); s.push(...t); if (L.f(l).ia) s.push(L.uso('ia') === l.id ? 'assistente principal' : 'assistente'); if (L.f(l).artigos) s.push('artigos'); if (tem(l, 'correio')) s.push('vendas da Vinted e da OLX'); const pl = M.partilhas?.de(l.id) || []; if (pl.length) s.push(pl.length === 1 ? `a lista «${pl[0].nome}»` : pl.length + ' listas com ficheiro próprio'); return s; };
function sContas() {
  const l = L.todas(), ids = [['google', 'da Google'], ['microsoft', 'da Microsoft']].filter(([f]) => L.F[f]?.temId?.());
  return l.length || ids.length ? `<h2>Contas neste aparelho</h2><p class="nota">As chaves e as senhas ficam só aqui. Não vão na cópia de segurança nem para a casa dos dados, por isso em cada aparelho entra-se uma vez.</p>
  <ul class="linhas">${l.map(x => { const u = usosDe(x), f = L.f(x); return `<li><span><b>${sigla(x)}${esc(L.nome(x))}</b><small>${u.length ? esc(u.join(', ')) : 'sem uso, por agora'}</small></span>${x.falta ? `<button class="bt" data-entra="${esc(x.id)}">Voltar a entrar</button>` : ''}${f.cortar ? `<a class="lig" href="${esc(f.cortar)}" target="_blank" rel="noopener">Autorizações ${ic('fora')}</a>` : ''}<button class="bt" data-tira="${esc(x.id)}">Desligar</button></li>`; }).join('')}</ul>
  ${ids.map(([f, n]) => `<button class="lig" data-guia="${f}">Ver ou mudar o ID ${n}</button>`).join(' ')}` : '';
}
const desliga = l => { const casa = M.casa.lig() === l.id, listas = M.casa.LISTAS.some(([g]) => M.casa.propria(g) === l.id), u = usosDe(l); M.folha('Desligar ' + L.f(l).nome + '?', `<p>${u.length ? `Neste aparelho servia para: ${esc(u.join(', '))}.` : ''} O que está em <b>${esc(l.nome)}</b> fica lá, e os outros aparelhos não mudam.${casa ? ' Como é a casa dos dados, este aparelho deixa de sincronizar.' : ''}${listas ? ' As listas que lá vivem ficam à espera: aqui continuas a vê-las, mas só voltam a sincronizar quando entrares outra vez.' : ''}</p><div class="acoes"><button class="bt cheio" data-sim>Desligar neste aparelho</button></div>`, (el, fecha) => { $('[data-sim]', el).onclick = async () => { if (casa) await M.casa.muda(''); L.tira(l.id); fecha(); M.avisa('Desligado neste aparelho.'); A.carrega().catch(() => {}); }; }); };

/* ---------- a página ---------- */
const PARTES = L.partes = [['agenda', sAgenda], ['dados', sDados], ['ficheiros', sFicheiros], ['contas', sContas]];   /* o assistente e os artigos juntam-se aqui (m-ia.js, f-zotero.js) */
L.accoes = [];   /* cada parte pode tratar dos seus botões: f(evento, dados) devolve true se era com ela */
let pag = null; const pinta = L.pinta = uso => { if (!pag?.isConnected) return; for (const [k, f] of PARTES) { if (uso && k !== uso) continue; const s = $(`[data-parte="${k}"]`, pag), h = f(); if (!s) continue; s.hidden = !h; if (s._h !== h) { s.innerHTML = s._h = h; L.depoisDePintar?.[k]?.(s); } } };
/* o que muda por fora não apaga uma escolha que esteja a meio */
const talvez = uso => { const a = document.activeElement; if (pag?.isConnected && !(pag.contains(a) && a.matches('input:not([type=checkbox],[type=radio]),select,textarea'))) pinta(uso); };
M.vistaLigacoes = el => {
  el.innerHTML = `<p class="lg-i">O Mundos funciona sem ligares nada. Aqui escolhes que serviços queres e para quê, quantos quiseres, e mudas quando te apetecer. Cada autorização só se pede quando ligas essa coisa. <a href="privacidade.html">Privacidade</a></p><div class="lg-g">${PARTES.map(([k]) => `<section class="cartao" data-parte="${k}"></section>`).join('')}${M.briefFora ? '<section class="cartao" data-bf></section>' : ''}</div>`;
  pag = el; pinta(); M.briefFora?.monta($('[data-bf]', el)); L.F.google?.prepara?.();
  L.aoMudar(() => talvez()); M.quando('~sinc', () => talvez('dados')); M.quando('estado/', () => talvez());
  const muda = (i, o) => { const n = JSON.parse(JSON.stringify(A.cfg())); Object.assign(n.calendarios[i], o); M.poe('estado/agenda', n); pinta('agenda'); A.carrega().catch(() => {}); };
  el.onchange = e => { const t = e.target, x = t.dataset; if (L.accoes.some(f => f(e, x))) return;
    if (x.on != null) muda(+x.on, {on: t.checked}); else if (x.ag != null) muda(+x.ag, {agenda: t.checked}); else if (x.mundo != null) muda(+x.mundo, {m: t.value || undefined});
    else if ('escreve' in x) escolheEscrita(t.value); else if (t.name === 'casa') mudaCasa(t.value); else if (x.lista) { const v = t.value; t.blur(); Promise.resolve(mudaLista(x.lista, v)).finally(() => { const s = $('[data-parte="dados"]', pag); if (s) s._h = ''; pinta('dados'); }); } else if (x.tipo) { const v = t.value; t.blur(); Promise.resolve(poeDrive(x.tipo, v)).finally(() => pinta('ficheiros')); }
    else if ('cinema' in x) { M.poeCfg('cinemaEm', t.value.trim()); M.avisa(t.value.trim() ? 'Guardado. Cada filme da lista passa a ter esse botão.' : 'Guardado.'); } };
  el.onclick = async e => { const b = e.target.closest('button'); if (!b) return; const x = b.dataset; if (L.accoes.some(f => f(e, x))) return;
    if (x.junta) { if (x.junta === 'ficheiros') L.poeUso('drive', null); if (x.junta === 'dados') L.poeUso('lista', null); L.junta(x.junta, {agenda: 'Que agenda usas?', dados: 'Onde queres guardar os teus dados?', ficheiros: 'Que drive queres juntar?', ia: 'Que assistente queres ligar?', artigos: 'Que biblioteca de artigos usas?', correio: 'Em que correio recebes as vendas?'}[x.junta]); }
    else if ('ler' in x) { b.disabled = true; for (const l of L.todas('agenda').filter(l => tem(l, 'agenda'))) await juntaCalendarios(l).catch(y => console.warn(y)); await leAgenda(); }
    else if ('tudo' in x) { const l = L.todas().find(y => y.f === 'google'); if (l && tem(l, 'tudo')) L.ligou(l, 'tudo'); else L.liga('google', 'tudo', l); }
    else if (x.entra) { const l = L.uma(x.entra); b.disabled = true; try { await L.f(l).entra(l); M.avisa('De volta.'); if (tem(l, 'agenda')) A.carrega().catch(() => {}); if (M.casa.usadas().includes(l.id)) M.casa.agora(); } catch (y) { if (y?.code !== 'cancelled') M.avisa(y?.pt || 'Não consegui.'); } pinta(); }
    else if (x.fora) { const p = pseudo(x.fora); if (x.uso === 'ficheiros') L.poeUso('drive', Object.entries(D.cfg()).find(([, v]) => v === x.fora)?.[0] || '*'); if (x.uso === 'dados') { L.poeUso('lista', M.casa.listasDe(x.fora)[0]?.[0] || null); const y = await L.F[p.f].liga('dados', p).catch(z => { if (z?.code !== 'cancelled') M.avisa(z?.pt || 'Não consegui.'); }); L.poeUso('lista', null); if (y && y.id !== x.fora) M.avisa(`Entraste com ${y.nome}, mas as listas estão em ${p.nome}.`); return pinta(); } L.liga(p.f, x.uso, p); }
    else if ('ronda' in x) { b.disabled = true; await M.casa.agora(); pinta('dados'); { const mal = M.casa.usadas().find(id => M.casa.sit(id).s !== 'sim'); M.avisa(mal ? `${nomeDe(mal)}: ${M.casa.sit(mal).m || 'fica para daqui a pouco.'}` : 'Está tudo igual nos dois lados.'); } }
    else if ('traz' in x) { b.disabled = true; b.textContent = 'A trazer…'; try { const n = await M.casa.traz(haApp); L.poeUso('trouxe', Date.now()); haApp = null; M.avisa(`${n} registos trazidos da app do Claude.`); } catch (y) { M.avisa(y?.pt || 'Não consegui trazer tudo. Tenta outra vez.'); } pinta(); }
    else if (x.tira) desliga(L.uma(x.tira)); else if (x.guia) { if (await L.F[x.guia].guia()) { M.avisa('ID guardado.'); pinta(); } } };
};
/* em qualquer página: há alguma coisa desligada que faça falta à agenda? */
L.porTratar = () => { const l = L.todas('agenda').find(x => x.falta && tem(x, 'agenda') && A.cfg().calendarios.some(c => c.on && c.lig === x.id)); return l ? {l} : A.porLigar()[0] ? {fora: nomeDe(A.porLigar()[0])} : null; };
})();
