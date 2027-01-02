/* estante.js — os ficheiros de música de cada pessoa, sem saírem das mãos dela.
   Um ficheiro pode estar em três sítios: na pasta do computador, neste aparelho, ou na nuvem da própria pessoa
   (os ficheiros do artefacto dentro do Claude; a Drive dela no site). Aqui só se guarda a lista e onde ficaste. */
(() => {
const M = window.M, CLAUDE = !!window.claude?.use;
const E = M.estante = {};

/* ---------- pequena base local para ficheiros e pastas ---------- */
let bdp = null;
const bd = () => bdp = bdp || new Promise((ok, mal) => {
  const r = indexedDB.open('mundos-ficheiros', 1);
  r.onupgradeneeded = () => { for (const s of ['pastas', 'ficheiros', 'chegada']) if (!r.result.objectStoreNames.contains(s)) r.result.createObjectStore(s); };
  r.onsuccess = () => ok(r.result); r.onerror = () => { bdp = null; mal(r.error); };
});
const op = async (loja, modo, f) => { const b = await bd(); return new Promise((ok, mal) => { const t = b.transaction(loja, modo), r = f(t.objectStore(loja)); t.oncomplete = () => ok(r?.result); t.onerror = t.onabort = () => mal(t.error); }); };
E.bd = op;

/* ---------- identidade: nome e tamanho, para mudar de pasta não partir nada ---------- */
const cifra = s => { let a = 0xdeadbeef, b = 0x41c6ce57; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); } a = Math.imul(a ^ a >>> 16, 2246822507) ^ Math.imul(b ^ b >>> 13, 3266489909); b = Math.imul(b ^ b >>> 16, 2246822507) ^ Math.imul(a ^ a >>> 13, 3266489909); return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36); };
E.id = (nome, tam) => 'f' + cifra(nome.normalize('NFC').toLowerCase() + ':' + tam);
const TIPOS = {pdf: 'pdf', mp3: 'som', m4a: 'som', aac: 'som', ogg: 'som', oga: 'som', opus: 'som', wav: 'som', flac: 'som', mp4: 'video', webm: 'video', mov: 'video', jpg: 'imagem', jpeg: 'imagem', png: 'imagem', webp: 'imagem', gif: 'imagem', docx: 'outro', doc: 'outro', xlsx: 'outro', txt: 'outro', epub: 'outro', odt: 'outro', mid: 'outro', midi: 'outro', mscz: 'outro', gp: 'notas', gp3: 'notas', gp4: 'notas', gp5: 'notas', gpx: 'notas', gp7: 'notas', gp8: 'notas', musicxml: 'notas', mxl: 'notas'};
E.tipo = nome => TIPOS[(nome.match(/\.([a-z0-9]+)$/i) || [])[1]?.toLowerCase()] || '';
const MIME = {pdf: 'application/pdf', mp3: 'audio/mpeg', m4a: 'audio/mp4', aac: 'audio/aac', ogg: 'audio/ogg', oga: 'audio/ogg', opus: 'audio/ogg', wav: 'audio/wav', flac: 'audio/flac', mp4: 'video/mp4', webm: 'video/webm', jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', gif: 'image/gif'};
const comTipo = (b, nome) => { const t = MIME[(nome.match(/\.([a-z0-9]+)$/i) || [])[1]?.toLowerCase()]; return t && b.type !== t ? new Blob([b], {type: t}) : b; };

/* ---------- ler um nome de ficheiro como uma pessoa o leria ---------- */
const sem = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
E.sem = sem;
const AUT = [[/\bC\.?\s?P\.?\s?E\.? ?Bach|Bach,? ?C\.?P\.?E|Carl Philipp Emanuel/i, 'C. P. E. Bach'], [/\bJ\.?\s?C\.? ?Bach|BACHJC|\bjc bach/i, 'J. C. Bach'], [/Bach|\bBACG\b/i, 'J. S. Bach'], [/Halvorsen/i, 'Händel e Halvorsen'], [/H[aäe]+ndel/i, 'Händel'], [/Haydn/i, 'Haydn'], [/Mozart/i, 'Mozart'], [/Beethov[e]?n/i, 'Beethoven'], [/Schubert/i, 'Schubert'],
  [/Schumann,? ?Clara|Clara Schumann/i, 'Clara Schumann'], [/Schumann/i, 'Schumann'], [/Chopin/i, 'Chopin'], [/\bLis?zt|Lizst/i, 'Liszt'], [/Brahms/i, 'Brahms'], [/Debussy/i, 'Debussy'], [/Ravel/i, 'Ravel'], [/Scarl?att?i+/i, 'Scarlatti'], [/Clementi/i, 'Clementi'], [/Czerny/i, 'Czerny'], [/Heller/i, 'Heller'], [/Gedike/i, 'Gedike'], [/Attwood/i, 'Attwood'], [/Pachelbel/i, 'Pachelbel'], [/Kirchner/i, 'Kirchner'], [/Alb[eé]niz/i, 'Albéniz'],
  [/Mendel(s?)sho?n?|Mendelsn|Mendelsshon/i, 'Mendelssohn'], [/Jop(l)?in/i, 'Joplin'], [/Rachmaninof/i, 'Rachmaninoff'], [/Dunhill/i, 'Dunhill'], [/Couppey/i, 'Le Couppey'], [/Bart[oó]k/i, 'Bartók'], [/Sibelius/i, 'Sibelius'], [/Gottschalk/i, 'Gottschalk'], [/\bLange\b/i, 'Lange'], [/Zimmer/i, 'Hans Zimmer'], [/Philip Glass|philip-glass/i, 'Philip Glass'], [/Tsuji/i, 'Nobuyuki Tsujii'], [/Senneville/i, 'Paul de Senneville'], [/Schradieck/i, 'Schradieck'], [/Flesch/i, 'Carl Flesch'], [/Boccherini/i, 'Boccherini'],
  [/Tchaikovsky/i, 'Tchaikovsky'], [/\bWagner/i, 'Wagner'], [/Moyse/i, 'Marcel Moyse'], [/Corelli/i, 'Corelli'], [/Vivaldi/i, 'Vivaldi'], [/Tartini/i, 'Tartini'], [/Leclair/i, 'Leclair'], [/Busoni/i, 'Busoni'], [/Delius/i, 'Delius'], [/Dohn[aá]nyi/i, 'Dohnányi'], [/Dvor[aá]k|Dvořák/i, 'Dvořák'], [/Elgar/i, 'Elgar'], [/Faur[eé]/i, 'Fauré'], [/Franck/i, 'Franck'], [/Glinka/i, 'Glinka'], [/Grieg/i, 'Grieg'], [/Janacek/i, 'Janáček'], [/Nardini/i, 'Nardini'], [/Nielsen/i, 'Nielsen'], [/Reger/i, 'Reger'], [/Respighi/i, 'Respighi'], [/Ssaens|Saint-?Sa[eë]ns/i, 'Saint-Saëns'], [/Straussr/i, 'Richard Strauss'],
  [/Zeca Afonso/i, 'Zeca Afonso'], [/Carrapatoso/i, 'Eurico Carrapatoso'], [/L(opes|\.)?[- ]?Gra[cç]a|\bFLG\b/i, 'Lopes-Graça'], [/Lauridsen/i, 'Morten Lauridsen'], [/Whitacre/i, 'Eric Whitacre'], [/Ticheli/i, 'Frank Ticheli'], [/Chilcot/i, 'Bob Chilcott'], [/Firmino/i, 'J. Firmino'], [/M\. ?Cardoso/i, 'Manuel Cardoso'], [/Morago/i, 'Estêvão Lopes Morago'], [/Leontovi/i, 'Leontovich'], [/L(yn|\.) Williams/i, 'Lyn Williams'], [/Maria Guinot/i, 'Maria Guinot'], [/Lightfoot/i, 'Mary Lynn Lightfoot'], [/Lang Lang/i, 'Lang Lang'], [/Ferrara/i, 'Ferrara'], [/Caetano Veloso/i, 'Caetano Veloso'], [/Adele/i, 'Adele'], [/Loreen/i, 'Loreen'], [/Avenged/i, 'Avenged Sevenfold'], [/Youmans/i, 'Vincent Youmans'], [/Salvador Sobral|Amar[- ]pelos[- ]dois/i, 'Luísa Sobral'], [/Suzuki/i, 'Suzuki']];
const INSTR = [['violoncelo', /violonc|\bcello|\bcelo\b/], ['violino', /vii?olin|suzuki|schradieck|flesch|ferrara/], ['flauta', /flaut|\bflute/], ['acordeao', /acorde|accordion/], ['guitarra', /guitar/], ['voz', /\bcanto|\bcoro|\bvoz|choir|vocal/], ['piano', /piano/], ['teoria', /composic|teoria|harmonia|solfe|rythme|fontaine/]];
const LIXO = [/^\[[^\]]*\][ _-]*/, /\b(pdfcoffee\.com|ebin\.pub|dokumen\.pub|vdoc\.pub|epdf\.\w+)_?/gi, /\bIMSLP\d+[- _]*/gi, /\bPMLU?S?P?\d+[- _]*/g, /\bPPN\d+\b/g, /^\d{6,}[- _]+/, /[- _]+97[89]\d{10}\b/g, /[- _]*(pdf[- ]free|compressed|scan|scanned)\b/gi, /\b(SheetMusic-Free\.com|SheetMusicNetwork|sukabumi|mtv)\b/gi, /\((#| |©|️)*\)/g, /\s*\(\d\)$/, /(?<!\b(?:BWV|HWV|KV?|WoO|Hob|Op|Anh|RV|D|H|S|P|B|WV)\.?)[- _]\d{3,5}$/i];
const maiuscula = s => s ? s[0].toUpperCase() + s.slice(1) : s;
/* devolve {t: título, a: autor, i: instrumento, n: nível, no: ordem do nível, g: grupo, k: tipo} */
E.limpa = (c, k) => {
  const seg = c.split('/'), nome = seg[seg.length - 1], pastas = seg.slice(0, -1);
  let t = nome.replace(/\.[a-z0-9]+$/i, '').replace(/ï¿½|�+|\u200b/g, '');
  const pai = pastas[pastas.length - 1] || '', tudo = sem(c);
  if (k === 'som') { for (const p of [pai.replace(/\.mp3s?$/i, ''), pastas[pastas.length - 2] || '']) if (p && sem(t).startsWith(sem(p))) t = t.slice(p.length); }
  t = t.replace(/_/g, ' '); for (const l of LIXO) t = t.replace(l, ' ');
  if (!/ /.test(t.trim()) || (t.match(/-/g) || []).length > 3 && !/ - /.test(t)) t = t.replace(/-/g, ' ');
  t = t.replace(/\+/g, ' ').replace(/\s+/g, ' ').replace(/^[\s\-–_.,]+|[\s\-–_,]+$/g, '');
  let a = ''; for (const [r, n] of AUT) if (r.test(t)) { a = n; break; } if (!a) for (const [r, n] of AUT) if (pastas.some(p => r.test(p))) { a = n; break; }
  const faixa = t.match(/^track\s*0*(\d+)\s*[-.]*\s*(.*)$/i) || (k === 'som' && t.match(/^0*(\d+)\s*[-.]\s*(.*)$/)); if (faixa) t = `${+faixa[1]}. ${faixa[2]}`;
  else if (a && a !== 'Suzuki') { /* tira o autor do princípio ou do fim, se sobrar título que chegue */
    const r = AUT.find(x => x[1] === a)[0], f = r.source; let u = t.replace(new RegExp(`^(\\d{4} ?- ?\\d? ?)?((?:J\\.? ?S\\.? ?|Thomas |Theodor |Isaac |Morten |Johann Sebastian |Wolfgang Amadeus |Ludwig van |FC?)?(?:${f})[A-Za-zÀ-ÿ]*)(?:,? ?(?:Joseph|Aleksandr|Muzio|Theodor|Clara|JS|CPE|Ludwig van|Wol?fgang Amadeus|Georg Friedrich|Gustav|Werke|Klavierwerke)\\b)*[\\s,_.:-]*`, 'i'), '').replace(/^\d+ {1,2}(?=\D)/, '');
    if (u.length < 4) u = t; const v = u.replace(new RegExp(`[\\s,_-]*(?:[-–(]\\s*)?(?:M\\. |E\\.? ?|L\\.? ?|B\\. |F\\. |J\\.? ?|Eric |Morten )?(?:${f})[A-Za-zÀ-ÿ. ]*\\)?$`, 'i'), ''); t = v.length > 3 ? v : u; }
  const i0 = INSTR.find(([, r]) => r.test(sem(pastas[0] || ''))) || INSTR.find(([, r]) => pastas.some(p => r.test(sem(p)))) || INSTR.find(([, r]) => r.test(sem(nome))), i = i0 ? i0[0] : 'geral';
  let n = '', no = 99, m;
  if (m = tudo.match(/(?:^|\/)(\d{1,2}) ?[ºo°]? ?_?grau/)) { no = +m[1]; n = `${m[1]}.º grau`; }
  else if (m = tudo.match(/(?:^|\/)(\d) ?[ºo]? ?_?ano\b/)) { no = +m[1]; n = `${m[1]}.º ano`; }
  else if (m = tudo.match(/\bvol(?:ume|s)?\.? ?0*(\d{1,2})\b(?!-)/)) { no = +m[1]; n = `Vol. ${+m[1]}`; }
  else if (m = tudo.match(/\bb(?:oo)?k\.? ?0*(\d)\b/)) { no = +m[1]; n = `Livro ${m[1]}`; }
  else if (m = tudo.match(/\blvl ?(\d)/)) { no = +m[1]; n = `Nível ${m[1]}`; }
  t = t.replace(/[,(]?\s*Lvl ?\d\)?/i, '').replace(/^['’]s\b/, '').replace(/^[^\p{L}\p{N}(]+/u, '').trim();
  const g = /suzuki/.test(tudo) ? 'Método Suzuki' : n && /grau|ano/.test(n) ? n : pastas.length > 1 ? pastas[pastas.length - 1].replace(/^\+/, '').replace(/_/g, ' ') : 'Outros';
  return {t: maiuscula(t) || nome, a, i, n, no, g: maiuscula(g), k};
};

/* ---------- a lista ---------- */
const LX = 'estado/estante-l', FAT = 1100;   /* cada documento leva no máximo 1100 linhas */
let cache = null, cacheK = [];
const docs = () => { const l = []; for (let n = 0; n < 12; n++) { const d = M.le(LX + n); if (!d) break; l.push(d); } return l; };
E.linhas = () => docs().flatMap(d => d.l || []);
E.lista = () => {
  const d = docs(), nm = M.le('estado/estante-nomes'); const k = [...d, nm];
  if (cache && k.length === cacheK.length && k.every((x, i) => x === cacheK[i])) return cache;
  cacheK = k; const N = nm || {}, vistos = new Set(); cache = [];
  for (const [c, s, o] of d.flatMap(x => x.l || [])) {
    const nome = c.slice(c.lastIndexOf('/') + 1), id = E.id(nome, s); if (vistos.has(id)) continue; vistos.add(id);
    const k2 = E.tipo(nome); if (!k2) continue; const x = E.limpa(c, k2), y = N[id];
    if (y) { if (y[0]) x.t = y[0]; if (y[1] != null) x.a = y[1]; if (y[2]) x.i = y[2]; if (y[3] != null) { x.n = y[3]; x.no = +(y[3].match(/\d+/) || [99])[0]; } if (y[4]) x.g = y[4]; if (y[5]) x.v = y[5]; if (y[6]) x.cred = y[6]; }
    cache.push({id, c, s, o: o || 'p', nome, ...x});
  }
  return cache;
};
E.item = id => E.lista().find(x => x.id === id);
E.fatias = l => Array.from({length: Math.ceil(l.length / FAT) || 1}, (_, i) => l.slice(i * FAT, (i + 1) * FAT));
E.escreve = l => { /* só escreve o que mudou */
  const antes = docs(), f = E.fatias(l), n = f.length;
  for (let i = 0; i < n; i++) { const p = f[i]; if (JSON.stringify(antes[i]?.l) !== JSON.stringify(p)) M.poe(LX + i, {l: p}); }
  for (let i = n; i < antes.length; i++) M.tira(LX + i);
};
/* índice dos livros: {id: [[título, página], …]}; o que está lá dentro também se procura */
const IX = 'estado/estante-indices';
E.indice = id => M.le(IX, {})[id] || [];
E.poeIndice = (id, l) => M.junta(IX, {[id]: l});
let ixK = null, ixL = null;
const todosIx = () => { const d = M.le(IX), l = E.lista(); if (ixK && ixK[0] === d && ixK[1] === l) return ixL; ixK = [d, l]; ixL = []; for (const x of l) for (const [t, p] of (d || {})[x.id] || []) ixL.push({it: x, t, p, s: sem(`${t} ${x.a} ${x.t} ${x.i}`), st: sem(t)}); return ixL; };
/* pelo menos uma das palavras tem de estar no título da peça, senão aparecia o livro inteiro */
E.dentro = q => { const p = sem(q).split(/\s+/).filter(Boolean); const no = x => p.every(y => x.st.includes(y)) ? 0 : 1; return p.length ? todosIx().filter(x => p.every(y => x.s.includes(y)) && p.some(y => x.st.includes(y))).sort((a, b) => no(a) - no(b)) : []; };
/* página onde ficaste, estrela, escondido, batimentos */
E.meu = id => M.le('estado/estante', {})[id] || {};
E.poeMeu = (id, o) => M.junta('estado/estante', {[id]: {...E.meu(id), ...o}});
E.renomeia = (id, l) => M.junta('estado/estante-nomes', {[id]: l});
/* as gravações pertencem à pasta com partituras mais próxima, a subir; pastas com muitas partituras não contam */
const pastaDe = c => c.includes('/') ? c.slice(0, c.lastIndexOf('/')) : '';
let somK = null, somM = null;
const gravacoes = () => {
  const l = E.lista(); if (somK === l) return somM; somK = l;
  const com = new Map(), de = new Map(), soltas = new Map(); for (const x of l) if (x.k === 'pdf') com.set(pastaDe(x.c), (com.get(pastaDe(x.c)) || 0) + 1);
  for (const x of l) if (x.k === 'som') { let d = pastaDe(x.c); while (d && !com.has(d)) d = pastaDe(d); const m = d && com.get(d) <= 5 ? de : soltas, k = m === de ? d : pastaDe(x.c); m.has(k) ? m.get(k).push(x) : m.set(k, [x]); }
  const ord = (a, b) => a.nome.localeCompare(b.nome, 'pt', {numeric: true}); for (const m of [de, soltas]) for (const v of m.values()) v.sort(ord);
  return somM = {de, soltas};
};
E.sonsDe = it => gravacoes().de.get(pastaDe(it.c)) || [];
E.sonsSoltos = () => [...gravacoes().soltas.values()];
E.irmaosSom = it => { const g = gravacoes(); for (const m of [g.de, g.soltas]) for (const v of m.values()) if (v.some(x => x.id === it.id)) return v; return [it]; };
E.procura = (q, l = E.lista()) => { const p = sem(q).split(/\s+/).filter(Boolean); if (!p.length) return l; return l.filter(x => { const s = sem(`${x.t} ${x.a} ${x.n} ${x.g} ${x.c}`); return p.every(y => s.includes(y)); }); };

/* ---------- a pasta do computador ---------- */
let naPasta = new Map(), nomePasta = '', aVarrer = null;
E.podePasta = () => typeof window.showDirectoryPicker === 'function' && !CLAUDE;
E.pasta = () => naPasta.size ? nomePasta || 'pasta' : '';
const EVITA = /burocracia|faturas?|recibos?|_to_delete|node_modules|^\.|^~\$|padding_file/i;
async function anda(dir, pre, saida, prof) {
  for await (const [n, h] of dir.entries()) {
    if (EVITA.test(n)) continue;
    if (h.kind === 'directory') { if (prof < 12) await anda(h, pre + n + '/', saida, prof + 1); }
    else if (E.tipo(n)) { try { const f = await h.getFile(); saida.push([pre + n, f.size, h]); } catch { /* ficheiro só na nuvem do sistema, ou aberto noutro programa */ } }
  }
}
const idDe = ([c, s]) => E.id(c.slice(c.lastIndexOf('/') + 1), s);
const recebe = (achados, nome) => { /* achados: [caminho, tamanho, ficheiro ou punho] */
  naPasta = new Map(achados.map(x => [idDe(x), x[2]])); nomePasta = nome;
  const antes = E.linhas(), idsA = new Set(antes.map(idDe)), comuns = [...naPasta.keys()].filter(i => idsA.has(i)).length, daPasta = antes.filter(x => !x[2]).length;
  /* se metade do que cá estava aparece, é a mesma pasta e o que falta foi apagado; senão é outra, e só se junta */
  const mesma = daPasta > 0 && comuns >= daPasta / 2, novos = antes.length ? achados.filter(x => !idsA.has(idDe(x))).map(idDe) : [];
  const nova = achados.filter(x => mesma || !idsA.has(idDe(x))).map(([c, s]) => [c, s]), tem = new Set(nova.map(idDe));
  /* mudou só de nome dentro da mesma pasta: leva consigo o título, a página e a cópia na nuvem */
  if (mesma) for (const v of antes) { const a = idDe(v); if (v[2] || tem.has(a)) continue; const c = nova.filter(x => x[1] === v[1] && pastaDe(x[0]) === pastaDe(v[0]) && !idsA.has(idDe(x))); if (c.length === 1) muda(a, idDe(c[0])); }
  E.escreve([...nova, ...antes.filter(x => !tem.has(idDe(x)) && (x[2] || !mesma || E.naNuvem(idDe(x)) || aqui.has(idDe(x))))].sort((a, b) => a[0].localeCompare(b[0], 'pt', {numeric: true})));
  trataPedidos(); return {total: naPasta.size, novos};
};
const muda = (de, para) => { M.dossiers?.troca(de, para); M.riscosTroca?.(de, para); for (const d of ['estado/estante', 'estado/estante-nomes', NV]) { const o = M.le(d, {}); if (o[de] && !o[para]) { const n = {...o, [para]: o[de]}; delete n[de]; M.poe(d, n); } } };
E.varre = h => aVarrer = aVarrer || (async () => { try { const s = []; await anda(h, '', s, 0); return recebe(s, h.name); } finally { aVarrer = null; } })();
E.ligaPasta = async () => { const h = await window.showDirectoryPicker({id: 'musica', mode: 'read'}); try { await op('pastas', 'readwrite', s => s.put(h, 'musica')); } catch { /* fica só para esta visita */ } return E.varre(h); };
E.pastaGuardada = async () => { if (!E.podePasta()) return null; try { return await op('pastas', 'readonly', s => s.get('musica')) || null; } catch { return null; } };
/* devolve 'sem' (nunca ligou), 'pede' (falta um clique) ou o resultado da leitura */
E.retoma = async pedir => {
  const h = await E.pastaGuardada(); if (!h) return 'sem';
  let p = 'prompt'; try { p = await h.queryPermission({mode: 'read'}); if (p !== 'granted' && pedir) p = await h.requestPermission({mode: 'read'}); } catch { return 'pede'; }
  if (p !== 'granted') return 'pede'; nomePasta = h.name; try { return await E.varre(h); } catch (e) { console.warn('pasta', e); return 'pede'; }
};
E.largaPasta = async () => { naPasta = new Map(); nomePasta = ''; try { await op('pastas', 'readwrite', s => s.delete('musica')); } catch {} };
/* browsers sem acesso a pastas: escolhe-se a pasta à mão, e vale para esta visita */
E.pastaAMao = ficheiros => recebe([...ficheiros].filter(f => E.tipo(f.name) && !EVITA.test(f.webkitRelativePath || f.name)).map(f => { const c = f.webkitRelativePath || f.name; return [c.includes('/') ? c.slice(c.indexOf('/') + 1) : c, f.size, f]; }), (ficheiros[0]?.webkitRelativePath || '').split('/')[0]);

/* ---------- o que está guardado neste aparelho ---------- */
let aqui = new Set(); E.pronto = (async () => { try { aqui = new Set(await op('ficheiros', 'readonly', s => s.getAllKeys())); } catch { /* sem base local nesta vista */ } })();
const poeAqui = async (id, b) => { await op('ficheiros', 'readwrite', s => s.put(b, id)); aqui.add(id); };
E.largaAqui = async id => { try { await op('ficheiros', 'readwrite', s => s.delete(id)); } catch {} aqui.delete(id); };
E.guardaAqui = async id => { if (aqui.has(id)) return; const b = await E.abre(id); await poeAqui(id, b); navigator.storage?.persist?.().catch(() => {}); };
E.temAqui = id => aqui.has(id);
E.quantosAqui = () => [...aqui].filter(k => /^f/.test(k)).length;

/* ---------- a nuvem da própria pessoa ----------
   Dentro do Claude: os ficheiros deste artefacto. Cada partitura é um ficheiro ('c'), ou vive dentro de um volume ('v': [volume, princípio, tamanho]):
   os volumes são PDF com as partituras e gravações anexadas sem compressão, para se ir buscar só o bocado certo. No site: a Drive da pessoa ('d'). */
const NV = 'estado/estante-nuvem', VL = 'estado/estante-volumes'; let nuvemP = null, ultimoVol = null;
/* lê a resposta a contar, para se ver quanto falta */
const lePara = async (r, passo, total) => {
  const t = total || +r.headers.get('content-length') || 0; if (!passo || !t || !r.body?.getReader) return r.blob();
  const l = r.body.getReader(), p = []; let n = 0; for (;;) { const {done, value} = await l.read(); if (done) break; p.push(value); n += value.length; passo(Math.min(1, n / t)); }
  return new Blob(p, {type: r.headers.get('content-type') || ''});
};
/* os ficheiros do artefacto só aceitam PDF, imagens e vídeo: o resto segue anexado a um PDF de uma folha, e lê-se só esse bocado */
const embrulha = (b, nome) => {
  const t = new TextEncoder(), p = [], pos = []; let n = 0; const poe = x => { p.push(x); n += typeof x === 'string' ? t.encode(x).length : x.size; }, obj = (k, x) => { pos[k] = n; poe(`${k} 0 obj\n${x}\nendobj\n`); };
  poe('%PDF-1.7\n'); obj(1, '<< /Type /Catalog /Pages 2 0 R /Names << /EmbeddedFiles << /Names [(ficheiro) 4 0 R] >> >> >>'); obj(2, '<< /Type /Pages /Kids [3 0 R] /Count 1 >>'); obj(3, '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 420 298] >>');
  obj(4, `<< /Type /Filespec /F (ficheiro) /UF <FEFF${Array.from({length: nome.length}, (_, i) => nome.charCodeAt(i).toString(16).toUpperCase().padStart(4, '0')).join('')}> /EF << /F 5 0 R >> >>`);
  pos[5] = n; poe(`5 0 obj\n<< /Type /EmbeddedFile /Length ${b.size} >>\nstream\n`); const ini = n; poe(b); poe('\nendstream\nendobj\n');
  const x = n; poe(`xref\n0 6\n0000000000 65535 f \n${[1, 2, 3, 4, 5].map(k => String(pos[k]).padStart(10, '0') + ' 00000 n \n').join('')}trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${x}\n%%EOF\n`);
  return [new Blob(p, {type: 'application/pdf'}), ini];
};
E.embrulha = embrulha;
const bocado = async ([v, a, n], passo) => {
  const id = (M.le(VL, {}).v || [])[v]; if (!id) throw {code: 'longe', pt: 'Este volume já não está guardado.'};
  if (ultimoVol?.v === v) return ultimoVol.b.slice(a, a + n);
  const r = await fetch('/_blob/' + id, {headers: {Range: `bytes=${a}-${a + n - 1}`}}); if (!r.ok) throw {code: 'http', http: r.status};
  const b = await lePara(r, passo, r.status === 206 ? n : 0); if (r.status === 206 && b.size === n) return b;
  if (b.size < a + n) throw {code: 'http', pt: 'O ficheiro veio incompleto. Tenta outra vez.'};
  ultimoVol = {v, b}; return b.slice(a, a + n);
};
/* no site vai para a drive que a pessoa escolheu para cada tipo (drives.js), e abre-se de qualquer uma onde esteja */
const tipoDe = it => ['som', 'video'].includes(it.k) ? 'musica' : 'partitura';
const doSite = () => { const D = M.drives; if (!D) return null; const l = D.para('partitura') || D.para('musica'); return {nome: l ? M.lig.f(l).ficheiros.onde : 'nas tuas drives', chave: 'l', max: 5e9, aceita: () => true, ...(l ? {sobe: (b, it) => D.sobe(tipoDe(it), b, it.nome)} : {}), baixa: D.baixa, apaga: D.apaga}; };
E.nuvem = () => !CLAUDE ? Promise.resolve(doSite()) : nuvemP = nuvemP || (async () => {
  const a = await M.usa('assets'), n = {nome: 'no teu Mundos do Claude', chave: 'c', max: 31 * 1048576, aceita: () => true,
    baixa: async (ref, passo) => { if (Array.isArray(ref)) return bocado(ref, passo); const r = await fetch('/_blob/' + ref); if (!r.ok) throw {code: 'http', http: r.status}; return lePara(r, passo); }};
  if (a) { n.sobe = async (b, it) => { if (['pdf', 'imagem', 'video'].includes(it.k)) return (await a.upload(b)).id; const [p, ini] = embrulha(b, it.nome), id = (await a.upload(p)).id, v = [...(M.le(VL, {}).v || []), id]; M.poe(VL, {v}); return [v.length - 1, ini, b.size]; };
    n.apaga = id => a.delete(id); n.uso = async () => (await a.list()).usage; } return n;
})().then(n => { if (!n) nuvemP = null; return n; }).catch(() => { nuvemP = null; return null; });
E.naNuvem = id => { const r = M.le(NV, {})[id]; return r ? (CLAUDE ? r.c || r.v : r.l?.length && r.l) || '' : ''; };
E.leva = async (ids, passo) => {
  const n = await E.nuvem(); if (!n?.sobe) throw {code: 'sem-nuvem', pt: 'Aqui não há onde guardar para os outros aparelhos.'}; let feitos = 0; const falhas = [];
  for (const id of ids) {
    const it = E.item(id); if (passo?.(feitos, ids.length, it) === false) break;
    if (!E.naNuvem(id)) try {
      if (!n.aceita(it.k)) throw {pt: 'este tipo de ficheiro não cabe aqui'}; if (it.s > n.max) throw {pt: 'passa de ' + Math.round(n.max / 1048576) + ' MB'};
      const r = await n.sobe(comTipo(await E.abre(id), it.nome), it); const antes = M.le(NV, {})[id] || {}; M.junta(NV, {[id]: {...antes, ...(CLAUDE ? {[Array.isArray(r) ? 'v' : n.chave]: r} : {l: [...(antes.l || []).filter(x => x[0] !== r[0]), r]})}});
    } catch (e) { console.warn('subir', it?.nome, e); const cheio = ['quota_or_state', 'sem-espaco'].includes(e?.code); falhas.push([it, e?.pt || (cheio ? 'já não há espaço' : e?.message) || 'não subiu']); if (cheio) break; }
    feitos++; tiraPedido(id);
  }
  passo?.(ids.length, ids.length); return {feitos: feitos - falhas.length, falhas};
};
E.largaNuvem = async id => {
  const n = await E.nuvem(), r = E.naNuvem(id), t = {...M.le(NV, {})}; if (!n?.apaga || !r) return; let ch = n.chave;
  if (CLAUDE && Array.isArray(r)) { ch = 'v'; const v = [...(M.le(VL, {}).v || [])]; if (v[r[0]] && !Object.entries(t).some(([k, x]) => k !== id && x.v?.[0] === r[0])) { await n.apaga(v[r[0]]); v[r[0]] = ''; M.poe(VL, {v}); } } else await n.apaga(r);   /* um volume só sai quando já ninguém vive lá */
  t[id] = {...t[id]}; delete t[id][ch]; if (!Object.keys(t[id]).length) delete t[id]; M.poe(NV, t);
};
/* no telemóvel pede-se; o computador, quando abrir a pasta, sobe o que foi pedido */
const PD = 'estado/estante-pedidos';
E.pedidos = () => M.le(PD, {}).ids || [];
E.pede = id => { const l = E.pedidos(); if (!l.includes(id)) M.poe(PD, {ids: [...l, id]}); };
const tiraPedido = id => { const l = E.pedidos(); if (l.includes(id)) M.poe(PD, {ids: l.filter(x => x !== id)}); };
async function trataPedidos() { const l = E.pedidos().filter(id => naPasta.has(id) && !E.naNuvem(id)); if (!l.length) return; try { const r = await E.leva(l); if (r.feitos) M.avisa(`${r.feitos} ${r.feitos === 1 ? 'ficheiro pedido já segue' : 'ficheiros pedidos já seguem'} para os teus aparelhos.`); } catch { /* sem nuvem nesta vista: fica pedido */ } }

/* ---------- abrir, venha de onde vier ---------- */
E.onde = id => naPasta.has(id) ? 'pasta' : aqui.has(id) ? 'aparelho' : E.naNuvem(id) && (CLAUDE || M.drives?.abertos(E.naNuvem(id)).length) ? 'nuvem' : 'longe';
E.abre = async (id, passo) => {
  await E.pronto; const it = E.item(id), p = naPasta.get(id);
  if (p) { try { return comTipo(p.getFile ? await p.getFile() : p, it.nome); } catch (e) { console.warn('pasta', e); naPasta.delete(id); } }
  if (aqui.has(id)) { const b = await op('ficheiros', 'readonly', s => s.get(id)); if (b) return comTipo(b, it.nome); aqui.delete(id); }
  const r = E.naNuvem(id); if (r) { const n = await E.nuvem(); if (n?.baixa) { const b = comTipo(await n.baixa(r, passo), it?.nome || 'x.pdf'); poeAqui(id, b).catch(() => {}); return b; } }
  throw {code: 'longe', pt: !CLAUDE && r ? `Está em ${M.drives.nomes(r).join(' e ')}. Liga essa conta em Definições, Ligações, para o abrires aqui.` : 'Este ficheiro não está neste aparelho.'};
};

/* ---------- juntar ficheiros à mão, soltos ou dentro de um .zip ---------- */
E.abreZip = async b => {
  const v = new DataView(await b.arrayBuffer()), n = v.byteLength, s = []; let e = n - 22; while (e >= 0 && v.getUint32(e, true) !== 0x06054b50) e--;
  if (e < 0) throw {pt: 'Esse .zip está estragado.'};
  let p = v.getUint32(e + 16, true); const q = v.getUint16(e + 10, true), dec = new TextDecoder();
  for (let i = 0; i < q && v.getUint32(p, true) === 0x02014b50; i++) {
    const met = v.getUint16(p + 10, true), tam = v.getUint32(p + 20, true), nl = v.getUint16(p + 28, true), xl = v.getUint16(p + 30, true), cl = v.getUint16(p + 32, true), o = v.getUint32(p + 42, true), nome = dec.decode(new Uint8Array(v.buffer, p + 46, nl));
    if (!nome.endsWith('/')) { const d = o + 30 + v.getUint16(o + 26, true) + v.getUint16(o + 28, true), parte = b.slice(d, d + tam); s.push({nome, abre: async () => comTipo(met === 0 ? parte : await new Response(parte.stream().pipeThrough(new DecompressionStream('deflate-raw'))).blob(), nome)}); }
    p += 46 + nl + xl + cl;
  }
  return s;
};
E.junta = async (ficheiros, extra = {}) => {
  const novos = [], linhas = E.linhas(), tem = new Set(linhas.map(x => E.id(x[0].slice(x[0].lastIndexOf('/') + 1), x[1]))); let recusados = 0;
  const um = async (nome, b) => { const curto = nome.slice(nome.lastIndexOf('/') + 1); if (!E.tipo(curto)) { recusados++; return; } const id = E.id(curto, b.size); await poeAqui(id, b); if (!tem.has(id)) { tem.add(id); linhas.push([(extra.pasta || 'Juntos') + '/' + curto, b.size, 'j']); } if (extra.nome) E.renomeia(id, extra.nome); novos.push(id); };
  for (const f of ficheiros) { if (/\.zip$/i.test(f.name)) for (const x of await E.abreZip(f)) { if (E.tipo(x.nome)) await um(x.nome, await x.abre()); } else await um(f.name, f); }
  if (novos.length) { E.escreve(linhas); navigator.storage?.persist?.().catch(() => {}); }
  return {novos, recusados};
};
E.tira = async id => { M.itens('risco').forEach(x => x.f === id && M.tiraItem(x.id)); await E.largaAqui(id); try { await E.largaNuvem(id); } catch {} E.escreve(E.linhas().filter(x => !(x[2] && E.id(x[0].slice(x[0].lastIndexOf('/') + 1), x[1]) === id))); };
/* o que chegou pelo menu «Partilhar» do telemóvel ou por «Abrir com» no computador */
E.porChegar = async () => { try { const r = []; for (const k of await op('chegada', 'readonly', s => s.getAllKeys())) r.push(await op('chegada', 'readonly', s => s.get(k))); return r.filter(Boolean); } catch { return []; } };
E.esquece = () => op('chegada', 'readwrite', s => s.clear()).catch(() => {});
E.chegados = async () => { let l = []; try { const k = await op('chegada', 'readonly', s => s.getAllKeys()); for (const x of k) l.push(await op('chegada', 'readonly', s => s.get(x))); await op('chegada', 'readwrite', s => s.clear()); } catch { return []; } return l.filter(Boolean).length ? (await E.junta(l.filter(Boolean).map(x => new File([x.b], x.nome, {type: x.b.type})))).novos : []; };

/* a pesquisa do Mundos também encontra as tuas partituras */
M.indice.push(() => E.lista().filter(x => ['pdf', 'notas'].includes(x.k) && !E.meu(x.id).x).map(x => ({t: `${x.t}${x.v ? ', ' + x.v : ''}`, s: [x.a, x.n, x.g].filter(Boolean).join(' · '), h: `#${x.i === 'voz' ? 'coro' : 'instrumentos'}-estante-${x.id}`, m: x.i === 'voz' ? 'coro' : 'instrumentos'})));
M.indice.push(() => todosIx().filter(x => !E.meu(x.it.id).x).map(x => ({t: x.t, s: `em «${x.it.t}» · p. ${x.p}`, h: `#${x.it.i === 'voz' ? 'coro' : 'instrumentos'}-estante-${x.it.id}~p${x.p}`, m: x.it.i === 'voz' ? 'coro' : 'instrumentos'})));
})();
