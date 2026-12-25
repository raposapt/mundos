/* notas.js — abre e toca MusicXML (o que o MuseScore exporta) e Guitar Pro, com o alphaTab. Só lê: escrever música é no MuseScore.
   O motor, a letra das notas e os sons estão em libs/ e só se carregam quando se abre o primeiro ficheiro destes. */
(() => {
const M = window.M, {$, $$, esc, ic} = M, LIB = 'libs/alphatab-1.9.0/', CLAUDE = !!window.claude?.use;
const guarda = (k, v) => { try { if (v === undefined) return localStorage.getItem('mundos1:~' + k); localStorage.setItem('mundos1:~' + k, v); } catch { return null; } };
const VEL = [.4, .5, .6, .7, .8, .9, 1, 1.1, 1.25], mmss = ms => { const s = Math.max(0, Math.floor(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
let motorP = null; const motor = () => motorP = motorP || (window.alphaTab ? Promise.resolve() : M.corre(LIB + 'alphaTab.min.js')).catch(e => { motorP = null; throw e; });

M.leitorNotas = (el, o) => {
  const r = M.ecraCheio(el, `<section class="leitor l-nt" aria-label="${esc(o.titulo)}"><header class="l-b"><a class="ic" data-volta href="${esc(o.volta)}" aria-label="Voltar" title="Voltar">${ic('esq')}</a><div class="l-t"><b>${esc(o.titulo)}</b><small>${esc(o.sub || '')}</small></div>
    <div class="l-f"><button class="ic" data-menos aria-label="Mais pequeno" title="Mais pequeno">−</button><button class="ic" data-mais aria-label="Maior" title="Maior">+</button>${o.lista ? `<button class="ic" data-ix aria-label="Programa" title="Programa">${ic('indice')}</button>` : ''}${o.menu ? '<button class="ic" data-menu aria-label="Mais opções" title="Mais opções">⋯</button>' : ''}</div></header>${o.faixa || ''}
    <div class="l-s" data-tb hidden><button class="ic" data-toca aria-label="Tocar" disabled>${ic('tocar')}</button><button class="ic" data-ini aria-label="Voltar ao princípio" title="Voltar ao princípio">${ic('repetir')}</button><span class="l-tp" data-tp>0:00</span>
      <label class="l-nl">Velocidade<select data-vel>${VEL.map(v => `<option value="${v}">${String(v).replace('.', ',')}×</option>`).join('')}</select></label><label class="l-nl" data-lp hidden>Instrumento<select data-pista></select></label><label class="l-nl" data-lm hidden>Mostrar<select data-modo><option value="0">Pauta e tablatura</option><option value="1">Só pauta</option><option value="2">Só tablatura</option></select></label>
      <button class="bt" data-rep aria-pressed="false" title="Repetir: arrasta sobre os compassos que queres repetir">Repetir</button><button class="bt" data-met aria-pressed="false">Metrónomo</button><button class="bt" data-con aria-pressed="false">Contagem</button></div>
    <div class="l-c" tabindex="0"><p class="l-n">A abrir…</p><div class="l-at"></div></div></section>`);
  const C = $('.l-c', r), espera = $('.l-n', C), folha = $('.l-at', C), b = s => $(`[data-${s}]`, r); let api = null, vivo = true, z = +(guarda('notas-z') || 0) || (innerWidth < 700 ? .8 : 1.1), fim = 0;
  M.aoSair(() => { vivo = false; try { api?.destroy(); } catch {} });
  const falhou = (e, txt) => { if (!vivo) return; console.warn('notas', e); espera.hidden = false; folha.hidden = true; espera.outerHTML = `<div class="l-n"><h2>${e?.code === 'longe' ? 'Não está neste aparelho' : 'Não abriu'}</h2><p>${esc(txt || (e?.code === 'longe' ? o.longe : e?.pt) || 'O ficheiro pode estar estragado, ou ser de uma versão que ainda não sei ler. No MuseScore, exporta-o em MusicXML e junta esse.')}</p><div class="acoes" data-ac></div></div>`; o.aoFalhar?.($('[data-ac]', C), e); };
  const m = b('menu'); if (m) m.onclick = () => { const l = o.menu(); M.folha(o.titulo, `<div class="menu">${l.map((x, i) => `<button data-i="${i}">${esc(x[0])}</button>`).join('')}</div>`, (f, fecha) => { f.onclick = e => { const y = e.target.closest('[data-i]'); if (y) { fecha(); l[+y.dataset.i][1](); } }; }); };
  if (o.lista) b('ix').onclick = () => o.lista();
  if (CLAUDE || M.local) { falhou({pt: 'MusicXML e Guitar Pro abrem no Mundos do browser, em raposapt.github.io/mundos.'}); return {pagina: () => 1}; }
  const liga = (s, f) => { const x = b(s); x.onclick = () => { const v = x.getAttribute('aria-pressed') !== 'true'; x.setAttribute('aria-pressed', v); f(v); }; };
  const toca = () => api?.isReadyForPlayback && api.playPause(), zoom = f => { z = Math.min(2.4, Math.max(.5, Math.round(z * f * 20) / 20)); guarda('notas-z', z); if (api) { api.settings.display.scale = z; api.updateSettings(); api.render(); } };
  b('toca').onclick = toca; b('ini').onclick = () => { if (!api) return; api.playbackRange = null; api.isLooping = false; b('rep').setAttribute('aria-pressed', 'false'); api.stop(); C.scrollTo({top: 0}); }; b('menos').onclick = () => zoom(1 / 1.15); b('mais').onclick = () => zoom(1.15);
  liga('rep', v => { api.isLooping = v; if (v && !api.playbackRange) M.avisa('Repete a peça toda. Para repetir só um trecho, arrasta sobre esses compassos.'); }); liga('met', v => { api.metronomeVolume = v ? .8 : 0; }); liga('con', v => { api.countInVolume = v ? .8 : 0; });
  b('vel').onchange = e => { api.playbackSpeed = +e.target.value; e.target.blur(); };
  const mostraModo = v => { const p = alphaTab.StaveProfile; api.settings.display.staveProfile = v === '1' ? p.Score : v === '2' ? p.Tab : p.Default; api.updateSettings(); api.render(); }; b('modo').onchange = e => { guarda('notas-modo', e.target.value); mostraModo(e.target.value); e.target.blur(); };
  b('pista').onchange = e => { const i = +e.target.value; api.renderTracks(i < 0 ? api.score.tracks : [api.score.tracks[i]]); temTab(); e.target.blur(); };
  const temTab = () => { b('lm').hidden = !(api.tracks || []).some(t => t.staves.some(s => s.stringTuning?.tunings?.length && !s.isPercussion)); };
  M.teclas = e => { if (e.key === ' ') { toca(); return true; } if (e.key === '+' || e.key === '=') { zoom(1.15); return true; } if (e.key === '-') { zoom(1 / 1.15); return true; } if (e.key === 'Home') { b('ini').click(); return true; } if (['PageDown', 'ArrowRight'].includes(e.key)) { if (C.scrollTop + C.clientHeight >= C.scrollHeight - 4 && o.depois) o.depois(); else C.scrollBy({top: C.clientHeight * .85, behavior: 'smooth'}); return true; } if (['PageUp', 'ArrowLeft'].includes(e.key)) { if (C.scrollTop < 4 && o.antes) o.antes(); else C.scrollBy({top: -C.clientHeight * .85, behavior: 'smooth'}); return true; } return false; };
  (async () => {
    let dados; try { const f = await o.abre(p => { if (vivo && p < 1) espera.textContent = `A abrir… ${Math.round(p * 100)}%`; }); dados = new Uint8Array(await f.arrayBuffer()); } catch (e) { return falhou(e); }
    try { espera.textContent = 'A preparar as notas…'; await motor(); } catch (e) { return falhou(e, 'Não consegui carregar o que desenha as notas. Da primeira vez precisa de rede.'); } if (!vivo) return;
    const base = new URL(LIB, document.baseURI).href; let sc;
    try { sc = alphaTab.importer.ScoreLoader.loadScoreFromBytes(dados, new alphaTab.Settings()); } catch (e) { return falhou(e); }
    api = new alphaTab.AlphaTabApi(folha, {core: {scriptFile: base + 'alphaTab.min.js', fontDirectory: base, engine: 'svg'}, display: {scale: z, layoutMode: 'page'}, player: {enablePlayer: true, enableCursor: true, enableUserInteraction: true, soundFont: base + 'sonivox.sf3', scrollElement: C, scrollOffsetY: -40}});
    api.error.on(e => console.warn('alphaTab', e)); api.renderFinished.on(() => { espera.hidden = true; r.dataset.pronto = '1'; }); api.playerReady.on(() => { b('toca').disabled = false; r.dataset.som = '1'; });
    api.playerStateChanged.on(e => { const t = e.state === 1; b('toca').innerHTML = ic(t ? 'pausa' : 'tocar'); b('toca').setAttribute('aria-label', t ? 'Pausa' : 'Tocar'); }); api.playerPositionChanged.on(e => { fim = e.endTime; b('tp').textContent = `${mmss(e.currentTime)} / ${mmss(fim)}`; });
    api.soundFontLoad.on(e => { if (e.total && e.loaded < e.total) b('tp').textContent = `Sons ${Math.round(e.loaded / e.total * 100)}%`; else b('tp').textContent = '0:00'; });
    const n = sc.tracks.length, p = b('pista'); p.innerHTML = sc.tracks.map((t, i) => `<option value="${i}">${esc(t.name || `Parte ${i + 1}`)}</option>`).join('') + (n > 1 ? '<option value="-1">Todos juntos</option>' : ''); b('lp').hidden = n < 2; b('tb').hidden = false; b('vel').value = '1';
    const md = guarda('notas-modo') || '0'; b('modo').value = md; if (md !== '0' && sc.tracks[0].staves.some(s => s.stringTuning?.tunings?.length)) { api.settings.display.staveProfile = md === '1' ? alphaTab.StaveProfile.Score : alphaTab.StaveProfile.Tab; api.updateSettings(); }
    api.renderScore(sc, n > 1 && n < 5 && !sc.tracks.some(t => t.staves.some(s => s.stringTuning?.tunings?.length)) ? sc.tracks.map((_, i) => i) : [0]); if (n > 1 && api.tracks?.length > 1) p.value = '-1'; temTab(); C.focus({preventScroll: true}); o.aoMudar?.(1, 1);
  })();
  return {pagina: () => 1};
};
})();
