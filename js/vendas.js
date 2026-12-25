/* vendas.js — lê os e-mails de venda e de envio da Vinted e da OLX, marca a peça como vendida em Roupa e põe o prazo de envio na agenda.
   Para as vendas só lê. À parte, e só se a pessoa quiser, escolhe as novidades destas lojas e arquiva as que não interessam; nunca apaga. De cada e-mail fica guardado o nome da peça, a loja, as datas e o identificador;
   nunca a morada, o nome de quem comprou ou o texto. Das novidades fica o assunto, 30 dias, em itens/novi-<id>.
   Dentro do Claude vai pelo conector do Gmail; no site, pelas contas ligadas para o «correio» (f-google.js e f-microsoft.js).
   Cada venda é um registo itens/venda-<id do e-mail> = {tipo, loja, nome, peca, vendida, prazo, estimado, estado, msgs}. */
(() => {
const M = window.M, {$, esc, ic} = M, CLAUDE = !!window.claude?.use, L = M.lig;
const lisa = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[\u2018\u2019]/g, "'").replace(/\s+/g, ' ').trim();

/* ---------- perceber um e-mail ---------- */
/* o domínio tem de ser mesmo o da loja: há muita burla com nomes parecidos */
const DOMINIOS = [['Vinted', /@(?:[\w-]+\.)*vinted\.(?:pt|com|es|fr)$/], ['OLX', /@(?:[\w-]+\.)*olx\.pt$/]];
const REMETENTES = ['vinted.pt', 'vinted.com', 'vinted.es', 'vinted.fr', 'olx.pt'], DIAS = 30;
const lojaDe = de => { const e = (String(de || '').match(/<([^<>]+)>\s*$/)?.[1] || String(de || '')).trim().toLowerCase(); return DOMINIOS.find(([, r]) => r.test(e))?.[0] || ''; };
/* só pelo assunto, e por esta ordem. «A tua encomenda foi enviada» também chega a quem compra: por isso, enviada e cancelada só contam para uma venda que já cá esteja */
const TIPOS = [
  ['cancelada', /cancelad|cancelamento|cancell?ed/],
  ['enviada', /foi (?:enviad|expedid|entregue|depositad)|a caminho|em transito|venda (?:concluida|finalizada)|transac?cao concluida|has been (?:shipped|delivered)|is on its way/],
  ['venda', /\bvendeste\b|\b(?:teu|tua) (?:artigo|anuncio|produto|peca)\b.{0,90}\bfoi vendid|\btens uma venda\b|(?:tens|recebeste) uma nova encomenda\b|\bnova venda\b|\bcompr(?:ou|aram) o teu\b|you(?:'ve| have)? sold\b/],
  ['etiqueta', /etiqueta de envio|guia de (?:envio|transporte)|nao te esquecas de enviar|(?:lembrete|falta|prazo|tempo).{0,30}\benvi|\benvia (?:o teu|a tua|ja|agora)\b|shipping label/]];
const MES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'], MESI = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
const DATA = String.raw`(?:(\d{4})-(\d\d)-(\d\d)|(\d{1,2})[/.](\d{1,2})(?:[/.](\d{4}|\d\d))?|(\d{1,2})\.?º? (?:de )?([a-z]{3,9})\.?(?:,? (?:de )?(\d{4}))?)`;
const PRAZO = new RegExp(String.raw`\b(?:ate|antes d[eo]|prazo|data[- ]limite|by|before)\b(?: de envio)?(?: (?:e|ao|a|o|dia|as|\d{1,2}[:h]\d{2}|de|do))*:? ?(?:(?:segunda|terca|quarta|quinta|sexta|sabado|domingo|mon|tues|wednes|thurs|fri|satur|sun)(?:-feira|day)?,? )?(?:dia )?${DATA}`, 'g');
const mais = (iso, n) => M.iso(M.mais(M.deIso(iso), n));
/* sem contar os feriados: o prazo calculado fica, quando muito, um dia adiantado */
const uteis = (iso, n) => { let d = M.deIso(iso); while (n > 0) { d = M.mais(d, 1); if (M.diaSem(d) < 6) n--; } return M.iso(d); };
function dataDe(m, base) {
  let [a, me, d] = m[1] ? [+m[1], +m[2], +m[3]] : m[4] ? [+m[6] || 0, +m[5], +m[4]] : [+m[9] || 0, 0, +m[7]];
  if (m[8]) { const k = m[8].slice(0, 3), i = MES.indexOf(k); me = (i < 0 ? MESI.indexOf(k) : i) + 1; }
  if (a && a < 100) a += 2000; if (!me || me > 12 || !d || d > 31) return '';
  const y = +base.slice(0, 4);
  for (const ano of a ? [a] : [y, y + 1]) { const x = new Date(ano, me - 1, d); if (x.getDate() !== d) continue; const s = M.iso(x); if (s >= base && s <= mais(base, 30)) return s; }
  return '';
}
/* o prazo é a data que vem a seguir a «até», e só numa frase que fale de enviar: a da entrega a quem comprou não serve */
function prazoDe(t, base) {
  for (const m of t.matchAll(PRAZO)) {
    const antes = t.slice(Math.max(0, m.index - 90), m.index).split(/[.!?] /).pop(), depois = t.slice(m.index + m[0].length, m.index + m[0].length + 50).split(/[.!?] /)[0];
    if (!/envi|expedi|deposit|despach|ship|send|\bpost\b/.test(antes + ' ' + m[0] + ' ' + depois) || /entrega prevista|chega|recebe/.test(antes)) continue;
    const d = dataDe(m, base); if (d) return {prazo: d};
  }
  const u = t.match(/(?:envi|expedi|deposit|despach|prazo|ship|send)[^.!?]{0,80}?\b(\d{1,2}) (dias uteis|dias|working days|business days|days)\b/) || t.match(/\b(\d{1,2}) (dias uteis|dias|working days|business days|days)\b[^.!?]{0,40}?(?:para|to) (?:o |a )?(?:envi|expedi|deposit|despach|ship|send)/);
  if (u && +u[1] > 0 && +u[1] <= 30) return {prazo: /uteis|working|business/.test(u[2]) ? uteis(base, +u[1]) : mais(base, +u[1]), estimado: 1};
  return {};
}
const limpa = s => { const t = String(s || '').replace(/[*_]{1,2}/g, '').replace(/\s+/g, ' ').replace(/^[\s"«“'‘]+|[\s"»”'’.,!:;]+$/g, '').trim().slice(0, 80); return t.length < 3 || /^https?:/i.test(t) || /^(?:um|uma|o|a|os|as|o teu|a tua|este|esta|your|an?)?\s*(?:artigos?|itens|item|pecas?|anuncios?|produtos?|encomendas?|vendas?)\b(?:\s+(?:na|no|da|do|on)\s.*)?$/.test(lisa(t)) ? '' : t; };
function nomeDe(assunto, texto) {
  const tenta = (s, ...rs) => { for (const r of rs) { const x = limpa(s.match(r)?.[1]); if (x) return x; } return ''; };
  return tenta(assunto, /["«“]([^"»”]{3,80})["»”]/, /(?:vend|sold|encomenda|etiqueta)[^:]*:\s*(.{3,80})$/i, /vendeste\s+(?:o teu artigo\s+|o artigo\s+)?(.{3,80}?)(?:\s+(?:na|no|por|a)\s+.*)?$/i)
    || tenta(texto, /(?:artigo|an[úu]ncio|vendeste|vendid[oa]|sold)\b[^\n"«“]{0,30}["«“]([^"»”\n]{3,80})["»”]/i, /(?:^|\n)[ \t*]*(?:artigo|an[úu]ncio|produto|t[íi]tulo|item)[ \t*]*:[ \t*]*\n?[ \t]*([^\n]{3,80})/i);
}
/* {de, assunto, texto, data: Date} → {loja, tipo, nome, dia, prazo, estimado}, ou nada se não for de uma venda */
function percebe({de, assunto, texto, data}) {
  const loja = lojaDe(de), a = lisa(assunto); if (!loja || /\?\s*$|favorit|que gost|levantar|recolher/.test(a)) return null;   /* perguntas de publicidade, avisos de favoritos e compras por levantar */
  const tipo = TIPOS.find(([, r]) => r.test(a))?.[0]; if (!tipo) return null;
  const dia = M.iso(data), r = {loja, tipo, nome: nomeDe(String(assunto || ''), String(texto || '')), dia};
  if (tipo === 'venda' || tipo === 'etiqueta') Object.assign(r, prazoDe(lisa(assunto + '. ' + texto), dia));
  /* a Vinted dá cinco dias úteis a contar da compra (vinted.pt/help); da OLX não há um prazo público, e não se inventa */
  if (tipo === 'venda' && !r.prazo && loja === 'Vinted') Object.assign(r, {prazo: uteis(dia, 5), estimado: 1});
  return r;
}

/* ---------- que peça é ---------- */
const VAZIAS = new Set(['para', 'com', 'sem', 'das', 'dos', 'uma', 'por', 'tamanho', 'tam', 'the', 'and', 'como', 'novo', 'nova']);
const palavras = s => new Set(lisa(s).split(/[^a-z0-9]+/).filter(p => (p.length > 2 || /^\d+$/.test(p)) && !VAZIAS.has(p)).map(p => p.length > 3 ? p.replace(/s$/, '') : p));
const contem = (a, b) => [...a].every(p => b.has(p));
/* certeza: o mesmo nome, ou todas as palavras de um (duas, pelo menos) dentro do outro */
const mesma = (a, b) => { if (!a || !b) return false; if (lisa(a) === lisa(b)) return true; const x = palavras(a), y = palavras(b); return (x.size > 1 && contem(x, y)) || (y.size > 1 && contem(y, x)); };
const frase = (nome, texto) => palavras(nome).size > 1 && ` ${lisa(texto).replace(/[^a-z0-9]+/g, ' ')} `.includes(` ${lisa(nome).replace(/[^a-z0-9]+/g, ' ').trim()} `);
/* à venda, ou marcada à mão há pouco como vendida */
const candidatas = dia => M.itens('roupa').filter(x => x.lista === 'vender' && !x.venda && (!x.fim || x.fim >= mais(dia, -7)));
/* só escolhe sozinho se houver uma única peça possível; havendo dúvida, pergunta-se */
function pecaDe(r, texto) { const c = candidatas(r.dia), l = c.filter(x => r.nome ? mesma(x.nome, r.nome) : frase(x.nome, texto)), i = l.filter(x => r.nome && lisa(x.nome) === lisa(r.nome)); return i.length === 1 ? i[0] : l.length === 1 ? l[0] : null; }

/* ---------- guardar ---------- */
const vendas = () => M.itens('venda'), muda = (id, v) => M.junta('itens/' + id, v);
const marca = (id, peca, venda) => { const x = M.le('itens/' + peca); if (x) { M.junta('itens/' + peca, {venda: id, fim: x.fim || venda.vendida, onde: venda.loja}); muda(id, {peca}); } };
const solta = v => { const x = v.peca && M.le('itens/' + v.peca); if (x?.venda === v.id) M.junta('itens/' + v.peca, {venda: '', fim: '', onde: ''}); };
function aplica(m, r) {
  const texto = `${m.assunto}\n${m.texto}`, todas = vendas(); if (todas.some(v => v.msgs?.includes(m.id))) return '';
  const nomeV = v => (v.peca && M.le('itens/' + v.peca)?.nome) || '', dela = v => r.nome ? mesma(v.nome, r.nome) || mesma(nomeV(v), r.nome) : frase(v.nome, texto) || frase(nomeV(v), texto);
  const loja = todas.filter(v => v.loja === r.loja && v.vendida <= r.dia && v.vendida >= mais(r.dia, -30)), abertas = loja.filter(v => v.estado === 'porenviar');
  const junta = (v, x) => { muda(v.id, {...x, msgs: [...(v.msgs || []), m.id]}); return r.tipo; };
  if (r.tipo === 'enviada' || r.tipo === 'cancelada') { const l = abertas.filter(dela); if (l.length !== 1) return ''; if (r.tipo === 'cancelada') solta(l[0]); return junta(l[0], {estado: r.tipo, fechada: r.dia, ...(r.tipo === 'cancelada' ? {peca: ''} : {})}); }
  if (r.tipo === 'etiqueta') {
    const l = abertas.filter(dela), v = l.length === 1 ? l[0] : !r.nome && !l.length && abertas.length === 1 ? abertas[0] : null;
    /* um prazo escrito no e-mail vale mais do que um calculado; o que a pessoa escolheu à mão não muda */
    if (v) return junta(v, r.prazo && !v.meu && (!r.estimado || !v.prazo) ? {prazo: r.prazo, estimado: r.estimado || 0} : {});
    if (l.length || !r.nome || loja.some(dela)) return '';
  }
  const id = 'venda-' + String(m.id).replace(/[^\w]/g, '').slice(0, 90), v = {tipo: 'venda', loja: r.loja, nome: r.nome, peca: '', vendida: r.dia, prazo: r.prazo || '', estimado: r.estimado || 0, estado: 'porenviar', msgs: [m.id], ...(m.conta ? {conta: m.conta} : {})};
  const p = pecaDe(r, texto); M.poeItem({id, ...v}); if (p) marca(id, p.id, v); return 'venda';
}

/* ---------- novidades e publicidade das lojas ---------- */
/* nunca se mexe no que possa ser de uma compra, de uma venda, de uma conversa, de dinheiro ou da conta */
const PROTEGE = /mensage|respondeu|respost|pergunta|propost|\bofertas? (?:de|por|para o teu|recebid)|(?:nova|recebeste uma) oferta|pagamento|reembols|\bsaldo\b|transfer|fatura|factura|recibo|encomenda|\bcompraste|\btua compra|devolu|disputa|reclama|problema|\btua conta|\bconta (?:foi|bloque|suspens)|palavra-passe|password|codigo de|verific|confirm|seguranca|sessao|inicio de sess|\bimposto|fiscal|avalia|denunci|\b(?:teu|teus) (?:artigo|anuncio)|expira|removid|vendid|message|payment|refund|order|account|security|verify|invoice/;
const REGRAS = /termos|condicoes|politica de|privacidade|\bregras\b|\btaxas?\b|comiss(?:ao|oes)|tarifa|\bterms\b|\bfees?\b/, VALE = /descont|\d ?%|% |gratis|gratuit|\bportes\b|\bvale\b|\bvales\b|cupa?o|cupoes|\bsaldos\b|baixou de preco|\bsem custos?\b|voucher|\bfree\b|discount/;
const novi = () => M.cfg('vendasNovi', false), novidades = () => M.itens('novidade');
/* 'fica' = não é publicidade certa, e não se toca; 'ver' = interessa; 'pouco' = arquiva-se */
function interesse(m) {
  const a = lisa(m.assunto); if (!lojaDe(m.de) || !a || TIPOS.some(([, r]) => r.test(a))) return 'fica';
  if (REGRAS.test(a)) return 'ver'; if (PROTEGE.test(a) || !m.pub) return 'fica';
  if (VALE.test(a)) return 'ver'; const p = palavras(a + ' ' + m.texto);
  return M.itens('roupa').some(x => { const q = palavras(x.nome); return x.lista === 'comprar' && !x.fim && q.size > 1 && contem(q, p); }) ? 'ver' : 'pouco';
}
const idN = id => 'novi-' + String(id).replace(/[^\w]/g, '').slice(0, 90);
function escolhe(m) {
  const id = idN(m.id); if (M.le('itens/' + id) || m.data < Date.now() - DIAS * 864e5) return; const q = interesse(m); if (q === 'fica' || (q === 'pouco' && !m.entrada)) return;
  M.poeItem({id, tipo: 'novidade', loja: lojaDe(m.de), assunto: String(m.assunto).slice(0, 140), dia: M.iso(m.data), estado: q === 'ver' ? 'ver' : 'porarquivar', msg: m.id, ref: m.ref || '', conta: m.conta || ''});
}
const contaN = n => contas().find(l => igual(l.nome, n.conta)), podeArrumar = l => !!l && !l.falta && L.tem(l, 'arruma');
/* no Outlook o identificador muda com a pasta; devolve o novo, ou nada se não houver autorização */
async function mexe(n, faz) {
  if (CLAUDE) { await M.liga.chama('Gmail', 'update_message_labels', {messageId: n.msg, [faz === 'arquiva' ? 'removeLabelIds' : 'addLabelIds']: ['INBOX']}); return n.ref || n.msg; }
  const l = contaN(n); return podeArrumar(l) ? L.f(l).arruma[faz](l, {id: n.msg, ref: n.ref}) : '';
}
let erroN = '';
async function arquiva() {
  erroN = ''; for (const n of novidades()) if (n.dia < mais(M.iso(), -DIAS)) M.tiraItem(n.id);
  for (const n of novidades().filter(n => n.estado === 'porarquivar')) { if (!novi()) return; try { const ref = await mexe(n, 'arquiva'); if (ref) muda(n.id, {estado: 'arquivada', ref: n.ref ? ref : ''}); } catch (e) { erroN = e?.pt || 'Não consegui arquivar algumas novidades.'; console.warn('novidades', e); if (e?.http !== 404 && e?.code !== 'longe') return; M.tiraItem(n.id); } }
}

/* ---------- ler o correio ---------- */
const KV = 'mundos-vendas-lidos';   /* só neste aparelho: os e-mails já vistos, para não os pedir outra vez */
const KN = 'mundos-novidades-lidas', vistos = k => { try { return JSON.parse(localStorage.getItem(k)) || []; } catch { return []; } }, viu = (k, antes, l) => { try { localStorage.setItem(k, JSON.stringify([...new Set([...antes, ...l.map(m => m.id)])].slice(-900))); } catch {} };
const contas = () => L ? L.todas('correio').filter(l => L.tem(l, 'correio')) : [];
const ligado = () => M.cfg('vendasMail', false) && (CLAUDE || contas().length > 0);
/* o endereço do Gmail ligado ao Claude vem nas ligações para as mensagens */
let noClaude = ''; const contaDe = u => { try { const c = new URL(u).searchParams.get('authuser') || ''; return c.includes('@') ? c : ''; } catch { return ''; } };
const doClaude = async ja => {
  if (!noClaude) { const t = (await M.liga.chama('Gmail', 'search_threads', {pageSize: 1, view: 'THREAD_VIEW_METADATA_ONLY'}))?.threads?.[0]; noClaude = contaDe(t?.viewUrl || t?.messages?.[0]?.viewUrl); }
  const out = [], fios = []; let n = 0, pag = '';
  for (let i = 0; i < 6 && (pag || !i); i++) { const r = await M.liga.chama('Gmail', 'search_threads', {query: `from:(${REMETENTES.join(' OR ')}) newer_than:${DIAS}d`, pageSize: 50, view: 'THREAD_VIEW_MINIMAL', ...(pag ? {pageToken: pag} : {})}); fios.push(...r?.threads || []); pag = r?.nextPageToken || ''; }
  for (const t of fios) {
    const c = t.messages || []; n += Math.max(c.length, +t.messageCount || 0); if (c.length && c.length >= (+t.messageCount || 0) && c.every(m => ja.has(m.id))) continue;
    const x = await M.liga.chama('Gmail', 'get_thread', {threadId: t.id, messageFormat: 'PLAIN_TEXT'});
    for (const m of x?.messages || []) if (!ja.has(m.id)) out.push({id: m.id, de: m.sender, assunto: m.subject || '', texto: m.plaintextBody || m.snippet || '', data: new Date(m.date || +m.internalDate), conta: noClaude, entrada: (m.labelIds || []).includes('INBOX'), pub: (m.labelIds || []).includes('CATEGORY_PROMOTIONS')});
  }
  return {n, out};
};
/* uma conta que falhe não tapa as outras */
const doSite = async ja => { const out = []; let n = 0, mau = null; for (const l of contas()) try { const c = L.f(l).correio, xs = await c.procura(l, REMETENTES, DIAS); n += xs.length; for (const x of xs) if (!ja.has(x.id)) out.push({...await c.le(l, x), id: x.id, ref: x.ref, conta: l.nome}); } catch (e) { mau = e; console.warn('vendas', l.nome, e); } return {n, out, mau}; };
let aLer = null, erro = '', lido = 0, quantos = 0;
const pronto = () => CLAUDE ? M.chegou.has('itens') : ['sim', 'local'].includes(M.sinc) && M.casa.pronta('roupa');   /* antes de chegarem os dados, uma venda já tratada parecia nova */
const le = () => aLer = aLer || (async () => {
  try {
    if (!pronto()) throw {pt: 'Ainda estou à espera dos teus dados. Tenta daqui a pouco.'};
    const antes = vistos(KV), antesN = vistos(KN), lidas = new Set([...antes, ...vendas().flatMap(v => v.msgs || [])]), comN = novi(), ja = comN ? new Set(antesN) : lidas, {n, out, mau} = await (CLAUDE ? doClaude : doSite)(ja), novas = [];
    for (const m of out.filter(m => !isNaN(m.data)).sort((a, b) => a.data - b.data)) { const r = lidas.has(m.id) ? null : percebe(m); if (r && aplica(m, r) === 'venda') novas.push(m.id); if (comN) escolhe(m); }
    viu(KV, antes, out); if (comN) { viu(KN, antesN, out); await arquiva(); }
    /* ao fim de três meses, a venda já não faz falta; a peça continua marcada como vendida */
    for (const v of vendas()) if (v.vendida < mais(M.iso(), -90)) M.tiraItem(v.id);
    erro = mau ? mau.pt || 'Não consegui ler uma das contas.' : ''; lido = Date.now(); quantos = n; if (CLAUDE) M.liga.pode('Gmail');
    if (novas.length) M.avisa(novas.length === 1 ? 'Há uma venda nova. O envio já está na agenda.' : `Há ${novas.length} vendas novas. Os envios já estão na agenda.`, 'Ver', () => M.ir('roupa-vender'));
    return novas.length;
  } catch (e) { erro = e?.pt || 'Não consegui ler os e-mails das vendas.'; console.warn('vendas', e); throw {pt: erro}; }
  finally { aLer = null; M.toca('~vendas'); }
})();

/* ---------- na agenda ---------- */
const nome = v => (v.peca && M.le('itens/' + v.peca)?.nome) || v.nome || 'Artigo da ' + v.loja;
const porEnviar = () => { const h = M.iso(); return vendas().filter(v => v.estado === 'porenviar' && (v.prazo ? v.prazo >= mais(h, -7) : v.vendida >= mais(h, -14))).sort((a, b) => (a.prazo || '9').localeCompare(b.prazo || '9')); };
const quando = v => { const h = M.iso(); if (!v.prazo) return 'prazo por confirmar'; const d = M.deIso(v.prazo), t = v.prazo < h ? `o prazo acabou a ${d.getDate()} de ${M.MESES[d.getMonth()]}` : v.prazo === h ? 'até hoje' : v.prazo === mais(h, 1) ? 'até amanhã' : 'até ' + M.porExtenso(d); return t + (v.estimado ? ' (calculado)' : ''); };
const enviei = id => { const antes = M.le('itens/' + id); if (!antes) return; muda(id, {estado: 'enviada', fechada: M.iso()}); M.avisa('Marcada como enviada.', 'Desfazer', () => M.poe('itens/' + id, antes)); };
/* as linhas do cimo da agenda, todos os dias até a peça seguir */
const linhas = () => { const h = M.iso(), l = porEnviar(); return l.length ? `<ul class="p-envios">${l.map(v => `<li${v.prazo && v.prazo <= h ? ' class="ja"' : ''}><a href="#roupa-vender"><b>Enviar ${esc(nome(v))}</b><small>${esc(v.loja)}, ${esc(quando(v))}</small></a><button class="bt" data-enviei="${esc(v.id)}" aria-label="Já enviei ${esc(nome(v))}">Já enviei</button></li>`).join('')}</ul>` : ''; };

/* ---------- o e-mail de cada loja ---------- */
const LOJAS = DOMINIOS.map(([n]) => n), SITE = 'https://raposapt.github.io/mundos/#roupa-vender';
const mails = () => M.cfg('vendasContas', {}), igual = (a, b) => String(a || '').trim().toLowerCase() === String(b || '').trim().toLowerCase();
const servico = m => /@(gmail|googlemail)\./i.test(m) ? 'google' : /@(hotmail|outlook|live|msn)\./i.test(m) ? 'microsoft' : '';
function contaHtml(loja) {
  const m = mails()[loja] || '', s = servico(m), l = L && m && contas().find(x => igual(x.nome, m)); let t = 'Escreve o e-mail onde a loja te avisa das vendas.', b = '';
  if (m && CLAUDE) {
    if (igual(noClaude, m)) t = 'É o Gmail ligado ao Claude.';
    else { t = noClaude ? `No Claude só consigo ler ${noClaude}. Este e-mail liga-se no site.` : 'No Claude só consigo ler o Gmail que lá estiver ligado. Os outros ligam-se no site.'; b = `<a class="bt" href="${SITE}" target="_blank" rel="noopener">Ligar no site ${ic('fora')}</a>`; }
  } else if (m) {
    if (l?.falta) { t = 'Pede que entres outra vez.'; b = `<button type="button" class="bt" data-entrar="${esc(l.id)}">Voltar a entrar</button>`; }
    else if (l) t = podeArrumar(l) ? 'Ligado, para ler e arquivar.' : 'Ligado, só para ler.';
    else if (s) { t = 'Por ligar.'; b = `<button type="button" class="bt cheio" data-conta-liga="${loja}">Ligar ${s === 'google' ? 'o Gmail' : 'o Hotmail'}</button>`; }
    else t = 'Por agora só leio Gmail, Hotmail e Outlook.';
  }
  return `<li><label><b>${loja}</b><input type="email" data-conta="${loja}" value="${esc(m)}" placeholder="nome@exemplo.pt" autocomplete="off" autocapitalize="none" spellcheck="false" aria-describedby="vc-${loja}"></label><small id="vc-${loja}">${esc(t)}</small>${b}</li>`;
}
const contasHtml = () => `<ul class="r-contas">${LOJAS.map(contaHtml).join('')}</ul>`;
const repinta = () => { M.toca('~vendas'); L?.pinta?.('correio'); };
/* os botões e os campos destas linhas, em Roupa e em Ligações; devolve true se era com eles */
function contasAccao(e, x) {
  if (e.type === 'change' && x.conta) { const v = e.target.value.trim(); if (v && !e.target.checkValidity()) { M.avisa('Esse e-mail não parece completo.'); return true; } e.target.blur(); M.poeCfg('vendasContas', {...mails(), [x.conta]: v}); repinta(); return true; }
  if (e.type !== 'click') return false;
  if (x.contaLiga) { const m = mails()[x.contaLiga], f = servico(m), a = L.todas().find(l => l.f === f && igual(l.nome, m)); L.liga(f, 'correio', a || {id: `${f}:${m.toLowerCase()}`, f, nome: m}).then(l => l && !igual(l.nome, m) && M.avisa(`Entraste com ${l.nome}, e não com ${m}.`)).finally(repinta); return true; }
  if (x.entrar) { const l = L.uma(x.entrar); Promise.resolve(L.f(l).entra(l)).then(() => le()).catch(y => y?.code !== 'cancelled' && M.avisa(y?.pt || 'Não consegui.')).finally(repinta); return true; }
  return false;
}

/* ---------- as novidades, em Vender ---------- */
const gmail = (id, conta) => /^[0-9a-f]{12,20}$/.test(id || '') ? `https://mail.google.com/mail/${conta ? '?authuser=' + encodeURIComponent(conta) : ''}#all/${id}` : '';   /* só os do Gmail têm endereço próprio */
function noviHtml(aberto) {
  const t = '<h2>Novidades das lojas</h2>'; if (!novi()) return `<section class="r-novi">${t}<p>Se recebes a publicidade da Vinted e da OLX, o Mundos mostra aqui a que te pode interessar e arquiva a outra.</p><p class="nota">Interessam as de taxas, descontos, portes e regras, e as que falem do que tens em Comprar. Mensagens, compras, pagamentos e avisos da conta ficam onde estão. Nada se apaga.</p><button class="bt" data-novi="1">Escolher as novidades</button></section>`;
  const l = novidades().sort((a, b) => b.dia.localeCompare(a.dia)), ver = l.filter(n => n.estado === 'ver'), arq = l.filter(n => n.estado === 'arquivada'), por = l.filter(n => n.estado === 'porarquivar').length, falta = CLAUDE ? [] : contas().filter(c => !c.falta && !podeArrumar(c));
  const linha = (n, b) => { const u = gmail(n.msg, n.conta), d = M.deIso(n.dia); return `<li><span><b>${u ? `<a href="${u}" target="_blank" rel="noopener">${esc(n.assunto)}</a>` : esc(n.assunto)}</b><small>${esc(n.loja)}, ${d.getDate()} de ${M.MESES[d.getMonth()]}</small></span>${b}</li>`; };
  return `<section class="r-novi">${t}${ver.length ? `<ul class="linhas r-vendas">${ver.map(n => linha(n, `<button class="bt" data-vista="${esc(n.id)}" aria-label="Já vi: ${esc(n.assunto)}">Já vi</button>`)).join('')}</ul>` : '<p>Não há novidades que te interessem.</p>'}
  ${erroN ? `<p class="nota" role="status">${esc(erroN)}</p>` : ''}${falta.map(c => `<div class="acoes"><button class="bt cheio" data-arruma="${esc(c.id)}">Deixar arquivar em ${esc(c.nome)}</button></div>`).join('')}${falta.length ? `<p class="nota">${por ? `Há ${por} por arquivar. ` : ''}Arquivar pede uma autorização à parte, que deixa mudar e-mails de sítio. O Mundos só a usa para isto.</p>` : ''}
  ${arq.length ? `<details data-arquivadas ${aberto ? 'open' : ''}><summary>Arquivadas (${arq.length})</summary><ul class="linhas r-vendas">${arq.map(n => linha(n, `<button class="bt" data-repoe="${esc(n.id)}" aria-label="Repor na caixa de entrada: ${esc(n.assunto)}">Repor</button>`)).join('')}</ul></details>` : ''}<div class="acoes"><button class="lig" data-novi="">Deixar de escolher</button></div></section>`;
}
function noviAccao(x) {
  if ('novi' in x) { M.poeCfg('vendasNovi', !!x.novi); if (x.novi) (aLer || Promise.resolve()).catch(() => {}).then(() => le()).catch(() => {}); else M.avisa('Deixei de arquivar as novidades.'); return true; }
  if (x.vista) { const v = M.le('itens/' + x.vista); muda(x.vista, {estado: 'vista'}); M.avisa('Vista. O e-mail fica onde está.', 'Desfazer', () => M.poe('itens/' + x.vista, v)); return true; }
  if (x.repoe) { const n = {...M.le('itens/' + x.repoe), id: x.repoe}; mexe(n, 'repoe').then(ref => { if (!ref) throw {pt: 'Falta a autorização para mudar e-mails nessa conta.'}; muda(n.id, {estado: 'reposta', ref: n.ref ? ref : ''}); M.avisa('Está outra vez na caixa de entrada.'); }).catch(e => M.avisa(e?.pt || 'Não consegui repor.')); return true; }
  if (x.arruma) { const l = L.uma(x.arruma); L.liga(l.f, 'arruma', l).finally(repinta); return true; }
  return false;
}

/* ---------- em Roupa, Vender ---------- */
const ESTADO = {enviada: 'enviada', cancelada: 'venda cancelada'};
function monta(el) {
  let abertoN = false, aberto = null;   /* se a pessoa abriu ou fechou os e-mails das lojas, fica como deixou */
  const linha = v => { const ab = v.estado === 'porenviar', c = v.peca ? [] : M.itens('roupa').filter(x => x.lista === 'vender' && !x.venda), m = gmail(v.msgs?.[0], v.conta);
    return `<li><span><b>${esc(nome(v))}</b><small>${esc(v.loja)}, ${esc(ab ? quando(v) : ESTADO[v.estado])}${m ? ` · <a href="${m}" target="_blank" rel="noopener">e-mail</a>` : ''}</small></span>
    ${v.peca || v.estado === 'cancelada' || !c.length ? '' : `<select data-peca="${esc(v.id)}" aria-label="Que peça é ${esc(nome(v))}"><option value="">Que peça é?</option>${c.map(x => `<option value="${esc(x.id)}">${esc(x.nome)}</option>`).join('')}</select>`}
    ${ab ? `<input type="date" data-prazo="${esc(v.id)}" value="${esc(v.prazo)}" aria-label="Prazo de envio de ${esc(nome(v))}"><button class="bt" data-enviei="${esc(v.id)}">Já enviei</button><button class="ic" data-nao="${esc(v.id)}" aria-label="Não é uma venda minha: ${esc(nome(v))}">${ic('x')}</button>` : v.estado === 'enviada' ? `<button class="bt" data-volta="${esc(v.id)}">Afinal não</button>` : ''}</li>`; };
  const pinta = () => {
    if (el.contains(document.activeElement) && document.activeElement.matches('select,input')) return;
    const d = $('[data-contas]', el); if (d?.dataset.mexido) aberto = d.open; abertoN = !!$('[data-arquivadas]', el)?.open;
    const on = ligado(), l = vendas().filter(v => v.estado !== 'ignorada').sort((a, b) => (a.estado === 'porenviar' ? 0 : 1) - (b.estado === 'porenviar' ? 0 : 1) || b.vendida.localeCompare(a.vendida)), ab = l.filter(v => v.estado === 'porenviar').sort((a, b) => (a.prazo || '9').localeCompare(b.prazo || '9')), fe = l.filter(v => v.estado !== 'porenviar');
    el.innerHTML = `<h2>Vendas por enviar</h2>${ab.length ? `<ul class="linhas r-vendas">${ab.map(linha).join('')}</ul>` : on ? `<p>Não há nada por enviar.</p>` : ''}
    ${on ? `<p class="nota" role="status">${aLer ? 'A ler os e-mails…' : erro ? esc(erro) : lido ? (quantos ? `Vi ${quantos} ${quantos === 1 ? 'e-mail' : 'e-mails'} da Vinted e da OLX dos últimos 30 dias.` : `${CLAUDE ? `No Gmail ligado ao Claude${noClaude ? `, ${esc(noClaude)},` : ''}` : 'Nas contas ligadas'} não há e-mails da Vinted nem da OLX dos últimos 30 dias.`) : ''}</p><div class="acoes"><button class="bt" data-ler ${aLer ? 'disabled' : ''}>${ic('repetir')} Ler agora</button><button class="lig" data-parar>Deixar de ler</button></div>`
      : `<p>Quando venderes na Vinted ou na OLX, o Mundos pode ler o e-mail da venda, marcar aqui a peça como vendida e pôr o envio na agenda.</p><p class="nota">${CLAUDE ? 'Procura no teu Gmail' : 'A autorização da Google e a da Microsoft abrangem o correio todo. O Mundos pede'} só os e-mails da Vinted e da OLX. Para as vendas só os lê.</p>${CLAUDE || contas().length ? '<button class="bt cheio" data-ligar>Ler as vendas no e-mail</button>' : ''}`}
    <details data-contas ${aberto ?? LOJAS.some(n => !mails()[n] || (!CLAUDE && !contas().some(l => igual(l.nome, mails()[n])))) ? 'open' : ''}><summary>O e-mail de cada loja</summary><p class="nota">O que se liga é o e-mail onde cada loja te avisa das vendas, e não a conta da loja.</p>${contasHtml()}</details>
    ${fe.length ? `<details><summary>Tratadas (${fe.length})</summary><ul class="linhas r-vendas">${fe.map(linha).join('')}</ul></details>` : ''}${on ? noviHtml(abertoN) : ''}`;
  };
  pinta(); for (const p of ['itens/', '~vendas', 'estado/geral']) M.quando(p, pinta);
  const vai = () => { le().catch(() => {}); pinta(); };
  el.onclick = async e => { const q = e.target.closest('[data-contas] > summary'); if (q) q.parentNode.dataset.mexido = 1; const b = e.target.closest('button'); if (!b) return; const x = b.dataset; if (contasAccao(e, x) || noviAccao(x)) return;
    if (x.enviei) enviei(x.enviei); else if (x.volta) muda(x.volta, {estado: 'porenviar', fechada: ''});
    else if (x.nao) { const v = {...M.le('itens/' + x.nao), id: x.nao}, {id: _, ...antes} = v, p = v.peca && M.le('itens/' + v.peca); solta(v); muda(v.id, {estado: 'ignorada', peca: ''}); M.avisa('Tirada da agenda.', 'Desfazer', () => { if (p) M.poe('itens/' + v.peca, p); M.poe('itens/' + v.id, antes); }); }
    else if ('ler' in x) vai(); else if ('parar' in x) { M.poeCfg('vendasMail', false); M.avisa('Deixei de ler os e-mails das vendas.'); }
    else if ('ligar' in x) { M.poeCfg('vendasMail', true); vai(); } };
  el.onchange = e => { const t = e.target, x = t.dataset; if (contasAccao(e, x)) return; t.blur();
    if (x.peca && t.value) { marca(x.peca, t.value, M.le('itens/' + x.peca)); M.avisa('Peça marcada como vendida.'); }
    else if (x.prazo) { muda(x.prazo, {prazo: t.value, estimado: 0, meu: 1}); M.avisa(t.value ? 'Prazo guardado.' : 'Prazo tirado.'); } };
}

M.vendas = {interesse, percebe, aplica, le, linhas, enviei, monta, ligado};

/* no site, a conta liga-se em Definições, Ligações, como as outras */
if (L?.partes) {
  L.partes.splice(L.partes.length - 1, 0, ['correio', () => { const l = contas(), on = M.cfg('vendasMail', false);
    return `<h2>Vendas no correio</h2><p class="nota">O Mundos lê os e-mails de venda da Vinted e da OLX, marca a peça como vendida em Roupa e põe o envio na agenda. As autorizações da Google e da Microsoft abrangem o correio todo, mas só se pedem os e-mails destas duas lojas. Para as vendas só se lêem; arquivar as novidades é uma opção à parte, em Roupa, Vender.</p>${contasHtml()}${(l => l.length ? `<h3>Outras contas ligadas</h3><ul class="linhas">${l.map(x => `<li><span><b>${esc(L.nome(x))}</b><small>${x.falta ? 'Pede que entres outra vez' : on ? 'A ler' : 'Parado'}</small></span>${x.falta ? `<button class="bt" data-entra="${esc(x.id)}">Voltar a entrar</button>` : ''}</li>`).join('')}</ul>` : '')(l.filter(x => !LOJAS.some(n => igual(mails()[n], x.nome))))}<div class="acoes"><a class="bt" href="#roupa-vender">Ver as vendas ${ic('seta')}</a></div>`; }]);
  L.accoes.push(contasAccao);
  L.quandoLiga('arruma', () => { M.poeCfg('vendasNovi', true); return arquiva().then(() => { repinta(); M.avisa(erroN || 'Autorizado. As novidades que não te interessam passam para o arquivo.'); }); });
  L.quandoLiga('correio', l => { M.poeCfg('vendasMail', true); L.pinta(); return le().then(n => n || M.avisa(quantos ? 'E-mail ligado. Não há vendas novas.' : `E-mail ligado. Em ${l.nome} não há e-mails da Vinted nem da OLX dos últimos 30 dias.`), e => M.avisa(e.pt)); });
}
/* ao abrir e, com a página à vista, de meia em meia hora */
const ronda = () => { if (document.visibilityState === 'visible' && ligado() && pronto() && Date.now() - lido > 18e5) le().catch(() => {}); };
const s = setInterval(() => { if (!pronto()) return; clearInterval(s); ronda(); setInterval(ronda, 3e5); document.addEventListener('visibilitychange', ronda); }, 1000);
})();
