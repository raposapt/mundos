/* sons.js — os sons dos instrumentos, gravados nota a nota: para tocar os exercícios e para dar a nota de afinar.
   Cada timbre é um ficheiro à parte (som-<timbre>.js), que só se carrega quando faz falta.
   A escolha fica por página em cfg «timbres»; sem escolha, soa o instrumento da página. O lá de referência está em cfg «la». */
(() => {
const M = window.M, {esc} = M;
const NOMES = {guitarra: 'Guitarra', aco: 'Guitarra de aço', piano: 'Piano', violino: 'Violino', violoncelo: 'Violoncelo', flauta: 'Flauta', acordeao: 'Acordeão', vozes: 'Vozes', orgao: 'Órgão', diapasao: 'Diapasão'};
const CORDA = {guitarra: 2600, aco: 2600, piano: 3200};      /* cordas que morrem: a afinar, voltam a soar de tantos em tantos milissegundos */
const LAS = [415, 430, 432, 435, 438, 440, 441, 442, 443, 444, 446];
const dados = {}, pedidos = {}; let saida = null, ultima = 0;

/* tudo passa por aqui: um limite suave para os acordes não estalarem */
const mesa = () => { const a = M.som.ctx(); if (saida?.context !== a) { const c = a.createDynamicsCompressor(); c.threshold.value = -10; c.knee.value = 10; c.ratio.value = 5; c.attack.value = .003; c.release.value = .18; saida = a.createGain(); saida.gain.value = 1.7; saida.connect(c).connect(a.destination); } return saida; };
const la = () => +M.cfg('la', 440) || 440, desvio = () => 12 * Math.log2(la() / 440), freq = m => la() * 2 ** ((m - 69) / 12);

const S = M.sons = {
  NOMES, LAS, la, freq,
  recebe(id, d) { dados[id] = d; },
  /* que som se usa nesta página: o escolhido, ou o do próprio instrumento */
  meu: pag => NOMES[pag] ? pag : 'piano',
  de(pag) { const t = M.cfg('timbres', {})[pag]; return NOMES[t] ? t : S.meu(pag); },
  poe(pag, id) { M.poeCfg('timbres', {...M.cfg('timbres', {}), [pag]: id === S.meu(pag) ? '' : id}); },
  /* vai buscar o ficheiro do timbre, sem o descodificar */
  busca(id) { return !NOMES[id] || id === 'diapasao' || dados[id] ? Promise.resolve(true) : (pedidos[id] = pedidos[id] || M.corre(`js/som-${id}.js`, 'bloco-som-' + id).then(() => !!dados[id], () => { pedidos[id] = null; return false; })); },
  /* deixa prontas as notas que vão ser tocadas; chama-se depois de um toque da pessoa */
  async prepara(id, ms = []) { M.som.ctx(); if (!await S.busca(id) || !dados[id]) return false; await Promise.all([...new Set(ms.map(m => perto(id, m)))].map(k => abre(id, k))); return true; },
  /* uma nota: t = instante no relógio do áudio, dur em segundos, v = força. Devolve {para} */
  toca(id, m, {t, dur = 1, v = 1} = {}) {
    const a = M.som.ctx(), q = Math.max(t ?? 0, a.currentTime + .004), n = dados[id] && dados[id].notas[perto(id, m)]; ultima = m;
    if (id === 'diapasao' || !n) return sintese(m, q, dur, v);
    if (!n.buf) { abre(id, perto(id, m)); return sintese(m, q, dur, v); }
    const f = a.createBufferSource(), g = a.createGain(), corda = CORDA[id], solta = corda ? .14 : .1;
    f.buffer = n.buf; f.playbackRate.value = 2 ** ((m + desvio() - n[0] - n[1] / 100) / 12);
    if (n[3]) { f.loop = true; f.loopStart = n.atraso + n[3] + .04; f.loopEnd = n.atraso + n[4] + .04; }
    const salta = !corda && dur < .45 ? .045 : 0, f0 = v * n[2];                    /* nas notas curtas entra-se já no som, sem o vagar do arco ou do sopro */
    g.gain.setValueAtTime(salta ? 0 : f0, q); if (salta) g.gain.linearRampToValueAtTime(f0, q + .014);
    const fim = q + Math.max(.05, dur - (corda ? 0 : .02)); g.gain.setValueAtTime(f0, fim); g.gain.setTargetAtTime(0, fim, solta / 3);
    f.connect(g).connect(mesa()); f.start(q, n.atraso + salta); f.stop(fim + solta * 2.2);
    return voz(f, g);
  },
  /* nota contínua para afinar, exactamente na altura: cordas dedilhadas e piano repetem-se; os outros são o som do instrumento sem vibrato */
  tom(id, m, {v = 1} = {}) {
    const a = M.som.ctx(); ultima = m; let vivo = true, som = null, tm = 0; const toque = (d, vv) => S.toca(id, m, {dur: d, v: vv});
    if (CORDA[id]) { const bate = () => { if (!vivo) return; const velho = som; som = toque(6, v * 1.1); velho && setTimeout(() => velho.para(), 40); tm = setTimeout(bate, CORDA[id]); }; S.prepara(id, [m]).then(bate); return {m, para() { vivo = false; clearTimeout(tm); som?.para(); }}; }
    const o = a.createOscillator(), g = a.createGain(), p = () => { const h = espectro(id, m), re = new Float32Array(h.length + 1), im = new Float32Array(h.length + 1); h.forEach((x, i) => { const fi = (i * i * 2.399) % 6.283; re[i + 1] = x * Math.sin(fi); im[i + 1] = x * Math.cos(fi); }); return a.createPeriodicWave(re, im, {disableNormalization: true}); };
    o.setPeriodicWave(p()); o.frequency.value = freq(m); g.gain.setValueAtTime(0, a.currentTime); g.gain.linearRampToValueAtTime(.13 * v, a.currentTime + .15); o.connect(g).connect(mesa()); o.start();
    if (id !== 'diapasao' && !dados[id]) S.busca(id).then(() => vivo && o.setPeriodicWave(p()));
    return {m, para() { if (!vivo) return; vivo = false; const t = a.currentTime; g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(0, t, .05); o.stop(t + .4); }};
  },
  /* pancada seca, para os exercícios só de ritmo */
  pancada(t, v = 1) { const a = M.som.ctx(), n = a.createBufferSource(), b = a.createBuffer(1, a.sampleRate * .06, a.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (a.sampleRate * .009)); n.buffer = b; const f = a.createBiquadFilter(), g = a.createGain(); f.type = 'bandpass'; f.frequency.value = 1500; f.Q.value = .8; g.gain.value = .5 * v; n.connect(f).connect(g).connect(mesa()); n.start(Math.max(t ?? 0, a.currentTime)); return voz(n, g); },
  /* a lista de escolha: o som da página à cabeça */
  escolha(pag, rot = 'Som') { const meu = S.meu(pag), v = S.de(pag); return `<label class="som-e"><span>${esc(rot)}</span><select data-som="${esc(pag)}" aria-label="Som das notas">${[meu, ...Object.keys(NOMES).filter(k => k !== meu)].map(k => `<option value="${k}" ${k === v ? 'selected' : ''}>${esc(NOMES[k])}</option>`).join('')}</select></label>`; },
  escolhaLa: (rot = 'Lá de referência') => `<label class="som-e"><span>${esc(rot)}</span><select data-la aria-label="Frequência do lá de referência">${LAS.map(f => `<option value="${f}" ${f === la() ? 'selected' : ''}>${f} Hz</option>`).join('')}</select></label>`
};
/* amostra mais próxima da nota pedida, contando com a desafinação medida */
const perto = (id, m) => { let r = 0, d = 1e9; (dados[id]?.notas || []).forEach((n, i) => { const x = Math.abs(n[0] + n[1] / 100 - m); if (x < d) { d = x; r = i; } }); return r; };
function abre(id, k) {
  const n = dados[id].notas[k]; if (n.buf) return Promise.resolve(true);
  return n.vem = n.vem || new Promise(ok => { const b = Uint8Array.from(atob(n[5]), c => c.charCodeAt(0)).buffer, nominal = n[4] + (n[3] ? .09 : 0);
    const feito = x => { n.atraso = x.duration - nominal > .012 ? 1105 / 44100 : 0; n.buf = x; n[5] = ''; ok(true); }, mal = () => { n.vem = null; ok(false); };      /* há browsers que deixam ficar o silêncio que o MP3 põe à cabeça */
    try { const p = M.som.ctx().decodeAudioData(b, feito, mal); p?.catch?.(() => {}); } catch { mal(); } });
}
const voz = (f, g) => { let vivo = true; f.onended = () => { vivo = false; f.disconnect(); g.disconnect(); }; const para = () => { if (!vivo) return; vivo = false; const t = M.som.ctx().currentTime; try { g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(0, t, .018); f.stop(t + .14); } catch {} }; return {para, stop: para}; };
/* força de cada harmónico, tirada das gravações; entre duas notas medidas, faz a média */
function espectro(id, m) { const h = dados[id]?.harmonicos; if (!h) return id === 'diapasao' ? [1, .1, .03] : [1, .4, .2, .1, .05]; const i = Math.max(0, h.findIndex(x => x[0] >= m)), b = h.at(-1)[0] < m ? h.at(-1) : h[i], a = h[Math.max(0, h.indexOf(b) - 1)], k = b[0] > a[0] ? Math.min(1, Math.max(0, (m - a[0]) / (b[0] - a[0]))) : 1, n = Math.min(Math.max(a[1].length, b[1].length), Math.floor(15000 / freq(m))) || 1; return Array.from({length: n}, (_, j) => (a[1][j] || 0) * (1 - k) + (b[1][j] || 0) * k); }
/* sem gravação à mão (sem rede da primeira vez, ou no diapasão), toca-se uma nota gerada */
function sintese(m, q, dur, v) { const a = M.som.ctx(), o = a.createOscillator(), g = a.createGain(); o.setPeriodicWave(a.createPeriodicWave(new Float32Array([0, 0, 0, 0]), new Float32Array([0, 1, .16, .05]), {disableNormalization: true})); o.frequency.value = freq(m); g.gain.setValueAtTime(0, q); g.gain.linearRampToValueAtTime(.12 * v, q + .02); g.gain.setValueAtTime(.12 * v, q + Math.max(.03, dur - .05)); g.gain.setTargetAtTime(0, q + Math.max(.03, dur - .05), .03); o.connect(g).connect(mesa()); o.start(q); o.stop(q + dur + .2); return voz(o, g); }

/* mudar de som ou de lá em qualquer página: guarda, avisa quem estiver a tocar e dá uma nota para se ouvir */
document.addEventListener('change', async e => {
  const s = e.target.closest?.('select[data-som],select[data-la]'); if (!s) return;
  if (s.dataset.som !== undefined) { S.poe(s.dataset.som, s.value); if (M.som.ctx() && !await S.busca(s.value)) M.avisa(`Não consegui carregar o som de ${NOMES[s.value].toLowerCase()}. Liga-te à rede uma vez para ele ficar guardado.`); } else M.poeCfg('la', +s.value);
  const ev = new CustomEvent('mundos:som', {detail: {pag: s.dataset.som, id: s.value}, cancelable: true}); if (!document.dispatchEvent(ev)) return;      /* quem já está a soar trata da mudança */
  const pag = s.dataset.som, id = pag !== undefined ? s.value : 'diapasao', m = ultima || 69; await S.prepara(id, [m]); S.toca(id, m, {dur: .9});
});
})();
