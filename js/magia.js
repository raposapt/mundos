/* magia.js — as animações do Mundos: a carta que se vira e abre um mundo, o zoom entre dia, semana, mês e ano, e as faíscas.
   Quem pede menos movimento no aparelho não vê nenhuma: a página muda logo. */
(() => {
const M = window.M, G = M.magia = {}, {$, $$, esc} = M;
const reduz = matchMedia('(prefers-reduced-motion: reduce)'), SAI = 'cubic-bezier(.2,.75,.2,1)', ZOOM = 'cubic-bezier(.45,.05,.15,1)';
G.quieto = () => reduz.matches || document.visibilityState !== 'visible' || !Element.prototype.animate;

/* ---------- zoom dentro de um quadro ---------- */
/* o rectângulo que os dias de «de» até «ate» ocupam em raiz, medido a partir de base */
const alvo = (raiz, base, [de, ate]) => {
  const r = $$('[data-z]', raiz).filter(x => x.dataset.z >= de && x.dataset.z < ate).map(x => x.getBoundingClientRect()).filter(x => x.width); if (!r.length) return null;
  const x = Math.min(...r.map(q => q.left)), y = Math.min(...r.map(q => q.top)); return {x: x - base.left, y: y - base.top, w: Math.max(...r.map(q => q.right)) - x, h: Math.max(...r.map(q => q.bottom)) - y};
};
/* cx tem um só filho, que muda() substitui. tipo: dentro (aproxima), fora (afasta), frente e tras (para o lado).
   dias: o intervalo que a vista mais próxima mostra; é nele que se entra, ou é para ele que se volta */
G.troca = (cx, muda, tipo, dias) => {
  if (!tipo || G.quieto()) return muda();
  for (const a of cx.getAnimations()) a.cancel(); $$(':scope>.mg-sai', cx).forEach(x => x.remove());
  const b = cx.getBoundingClientRect(), velho = cx.firstElementChild; let c = tipo === 'dentro' && velho ? alvo(velho, b, dias) : null;
  muda(); const novo = cx.firstElementChild, h1 = cx.offsetHeight; if (!novo || !velho || novo === velho) return;
  if (tipo === 'fora') c = alvo(novo, b, dias);
  velho.classList.add('mg-sai'); velho.inert = true; velho.setAttribute('aria-hidden', 'true'); cx.append(velho);
  const o = {duration: 420, easing: ZOOM, fill: 'both'}, lado = tipo === 'frente' ? 1 : tipo === 'tras' ? -1 : 0; let A, B;
  if (lado) { o.duration = 300; o.easing = SAI; A = [{transform: `translateX(${lado * 34}%)`, opacity: 0}, {transform: 'none', opacity: 1}]; B = [{transform: 'none', opacity: 1}, {transform: `translateX(${lado * -34}%)`, opacity: 0}]; }
  else {
    c ||= {x: b.width * .3, y: b.height * .3, w: b.width * .4, h: b.height * .4}; const H = tipo === 'dentro' ? h1 : b.height, sx = Math.max(.12, c.w / b.width), sy = Math.max(.08, c.h / Math.max(1, H)), kx = Math.min(5, 1 / sx), ky = Math.min(5, 1 / sy);
    const perto = `translate(${c.x}px,${c.y}px) scale(${sx},${sy})`, longe = `translate(${-c.x * kx}px,${-c.y * ky}px) scale(${kx},${ky})`;
    [A, B] = tipo === 'dentro' ? [[{transform: perto, opacity: 0}, {opacity: 1, offset: .55}, {transform: 'none', opacity: 1}], [{transform: 'none', opacity: 1}, {opacity: 0, offset: .6}, {transform: longe, opacity: 0}]]
      : [[{transform: longe, opacity: 0}, {opacity: 0, offset: .25}, {transform: 'none', opacity: 1}], [{transform: 'none', opacity: 1}, {opacity: .8, offset: .45}, {transform: perto, opacity: 0}]];
  }
  cx.classList.add('mg-corta'); const an = novo.animate(A, o); velho.animate(B, o); cx.animate([{height: b.height + 'px'}, {height: h1 + 'px'}], {duration: o.duration, easing: ZOOM});
  const fim = () => { velho.remove(); an.cancel(); if (!$(':scope>.mg-sai', cx)) cx.classList.remove('mg-corta'); }; an.finished.then(fim, () => {}); setTimeout(() => velho.isConnected && fim(), o.duration + 250);
};
/* beliscar (dedos ou touchpad) aproxima e afasta; deslizar anda para o lado */
G.gestos = (el, {zoom, passo}) => {
  let g = null, ac = 0, t; const dist = l => Math.hypot(l[0].clientX - l[1].clientX, l[0].clientY - l[1].clientY);
  el.addEventListener('touchstart', e => { g = e.touches.length === 2 ? {d: dist(e.touches)} : e.touches.length === 1 && passo ? {x: e.touches[0].clientX, y: e.touches[0].clientY} : null; }, {passive: true});
  el.addEventListener('touchmove', e => { if (!g?.d || e.touches.length !== 2) return; if (e.cancelable) e.preventDefault(); const r = dist(e.touches) / g.d; if (r > 1.35 || r < .74) { g = null; zoom(r > 1 ? 1 : -1, e.touches[0].target); } }, {passive: false});
  el.addEventListener('touchend', e => { if (g?.x != null) { const X = e.changedTouches[0].clientX - g.x, Y = e.changedTouches[0].clientY - g.y; if (Math.abs(X) > 60 && Math.abs(X) > 2 * Math.abs(Y)) passo(X > 0 ? -1 : 1); } g = null; }, {passive: true});
  el.addEventListener('wheel', e => { if (!e.ctrlKey) return; e.preventDefault(); e.stopPropagation(); ac += e.deltaY; clearTimeout(t); t = setTimeout(() => { ac = 0; }, 260); if (Math.abs(ac) > 40) { const n = ac < 0 ? 1 : -1; ac = n * 320; zoom(n, e.target); } }, {passive: false});
};

/* o que muda de lugar desliza até ao sítio novo */
G.desliza = (l, muda) => {
  if (G.quieto()) return muda(); const antes = l.map(x => x.getBoundingClientRect()); muda();
  l.forEach((x, i) => { const a = antes[i], b = x.getBoundingClientRect(); if (!a.width || !b.width || (b.top > innerHeight && a.top > innerHeight)) return; const so = !x.matches('.janela'); x.animate([{transformOrigin: '0 0', transform: `translate(${a.left - b.left}px,${a.top - b.top}px) scale(${a.width / b.width},${so ? 1 : a.height / b.height})`}, {transformOrigin: '0 0', transform: 'none'}], {duration: 420, easing: ZOOM}); });
};
/* a agenda sai para o lado e fica a tira; ou volta de lá */
G.surge = (el, tira) => { if (G.quieto()) return; el.animate([{transform: innerWidth > 820 ? `translateX(${tira ? -60 : -120}px)` : 'translateY(-16px)', opacity: 0}, {transform: 'none', opacity: 1}], {duration: 380, easing: SAI}); };

/* ---------- a carta que abre um mundo ---------- */
let voo = null;
/* pára o que estiver a meio; diz se havia alguma coisa */
G.larga = () => { if (!voo) return false; const antes = !voo.trocou; clearTimeout(voo.t); clearTimeout(voo.t2); voo.p.remove(); voo = null; return antes; };
G.naVista = j => { const r = j?.getBoundingClientRect(); return !!r && r.width > 0 && r.bottom > 70 && r.top < innerHeight - 20; };
const estrelas = (n, x, y, raio, c) => Array.from({length: n}, (_, i) => { const a = i / n * 6.283 + Math.random() * .5, d = raio * (.55 + Math.random() * .6), s = document.createElement('i'); s.className = 'mg-e'; s.style.cssText = `left:${x}px;top:${y}px;--s:${(7 + Math.random() * 11).toFixed(1)}px;background:${i % 3 ? '#ffcf5c' : c}`; return {s, k: [{transform: 'translate(-50%,-50%) scale(0)', opacity: 1}, {transform: `translate(calc(-50% + ${Math.cos(a) * d * .7}px),calc(-50% + ${Math.sin(a) * d * .7}px)) scale(1) rotate(60deg)`, opacity: 1, offset: .5}, {transform: `translate(calc(-50% + ${Math.cos(a) * d}px),calc(-50% + ${Math.sin(a) * d}px)) scale(0) rotate(140deg)`, opacity: 0}]}; });
const portal = (m, j) => {
  const v = $('.vidro', j), r = v.getBoundingClientRect(), p = document.createElement('div'); p.className = 'portal'; p.style.cssText = M.cores(m); p.setAttribute('aria-hidden', 'true');
  p.innerHTML = `<div class="mgp-c" style="left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px"><div class="mgp-f"></div><div class="mgp-v"><b>${esc(m.nome)}</b></div></div>`;
  const f = $('.mgp-f', p), s = $('svg', v).cloneNode(true); s.style.viewTransitionName = ''; f.append(s); document.body.append(p);
  const W = innerWidth, H = innerHeight, x = W / 2 - r.left - r.width / 2, y = H / 2 - r.top - r.height / 2;
  return {p, r, c: $('.mgp-c', p), nome: $('.mgp-v b', p), meio: `translate(${x * .5}px,${y * .5}px) scale(${Math.min(2, Math.min(W, H) * .62 / r.width)}) rotateY(180deg)`, tudo: `translate(${x}px,${y}px) scale(${Math.max(W, H) / r.width * 1.4}) rotateY(180deg)`};
};
/* a janela levanta-se, vira-se e cresce até encher o ecrã; faz() troca a página por trás, e a cor do mundo dissolve-se */
G.entra = (j, m, faz) => {
  const q = portal(m, j), D = 620, eu = voo = {p: q.p}; j.style.visibility = 'hidden';
  q.c.animate([{transform: 'none', easing: 'cubic-bezier(.4,0,.5,1)'}, {transform: q.meio, offset: .58, easing: 'cubic-bezier(.6,0,.7,1)'}, {transform: q.tudo}], {duration: D, fill: 'both'});
  q.nome.animate([{opacity: 1}, {opacity: 1, offset: .62}, {opacity: 0, offset: .85}, {opacity: 0}], {duration: D, fill: 'both'});
  const cx = q.r.left + q.r.width / 2, cy = q.r.top + q.r.height / 2; for (const {s, k} of estrelas(14, cx, cy, q.r.width * 1.7, m.c)) { q.p.append(s); s.animate(k, {duration: 520, delay: 130, easing: SAI, fill: 'both'}); }
  eu.t = setTimeout(() => {
    if (voo !== eu) return; eu.trocou = true; faz(); q.p.style.pointerEvents = 'none';
    requestAnimationFrame(() => requestAnimationFrame(() => { if (voo !== eu) return;
      q.p.animate([{opacity: 1}, {opacity: 0}], {duration: 300, easing: 'ease-out', fill: 'both'}); const o = {duration: 420, easing: SAI};
      $('.mundo .m-tit')?.animate([{transform: 'translateY(16px)', opacity: 0}, {transform: 'none', opacity: 1}], o); $('.mundo .m-cena')?.animate([{transform: 'scale(1.35)', opacity: 0}, {transform: 'none', opacity: 1}], o);
      eu.t2 = setTimeout(() => { if (voo === eu) G.larga(); }, 320); }));
  }, D);
};
/* de volta: a cor do mundo fecha-se outra vez na janela dele. acha() devolve a janela, já com o painel à vista */
G.sai = (m, faz, acha) => {
  const p = document.createElement('div'), eu = voo = {p}; p.className = 'portal cheio'; p.style.cssText = M.cores(m); p.setAttribute('aria-hidden', 'true'); document.body.append(p); p.animate([{opacity: 0}, {opacity: 1}], {duration: 130, fill: 'both'});
  eu.t = setTimeout(() => {
    if (voo !== eu) return; eu.trocou = true; faz(); const j = acha(); if (!G.naVista(j)) { p.style.pointerEvents = 'none'; p.animate([{opacity: 1}, {opacity: 0}], {duration: 220, fill: 'both'}); eu.t2 = setTimeout(() => voo === eu && G.larga(), 230); return; }
    const q = portal(m, j); eu.p = q.p; p.remove(); q.p.style.pointerEvents = 'none'; j.style.visibility = 'hidden';
    q.nome.animate([{opacity: 0}, {opacity: 1, offset: .4}, {opacity: 1}], {duration: 520, fill: 'both'});
    q.c.animate([{transform: q.tudo, easing: 'cubic-bezier(.3,.2,.3,1)'}, {transform: q.meio, offset: .48, easing: 'cubic-bezier(.4,0,.3,1)'}, {transform: 'none'}], {duration: 520, fill: 'both'});
    eu.t2 = setTimeout(() => { if (j.isConnected) j.style.visibility = ''; if (voo === eu) G.larga(); }, 530);
  }, 140);
};

/* ---------- pequenas coisas ---------- */
G.faiscas = (x, y, c = '#ffcf5c') => { if (G.quieto()) return; const p = document.createElement('div'); p.className = 'mg-f'; p.setAttribute('aria-hidden', 'true'); document.body.append(p); for (const {s, k} of estrelas(9, x, y, 40, c)) { p.append(s); s.animate(k, {duration: 520, easing: SAI, fill: 'both'}); } setTimeout(() => p.remove(), 560); };
/* marcar como feito, na agenda ou nas tarefas, solta faíscas */
document.addEventListener('click', e => { const b = e.target.closest?.('.vis,.tf-ok'); if (b && b.getAttribute('aria-pressed') !== 'true') { const r = b.getBoundingClientRect(); G.faiscas(r.left + r.width / 2, r.top + r.height / 2); } }, true);
/* com o rato, a janela inclina-se para onde ele está */
G.inclina = el => {
  if (!matchMedia('(hover:hover)').matches) return; let j = null; const larga = () => { if (j) for (const v of ['--rx', '--ry']) j.style.removeProperty(v); j = null; };
  el.addEventListener('pointermove', e => { const n = e.target.closest?.('.janela'); if (n !== j) larga(); if (!n || e.pointerType !== 'mouse' || reduz.matches) return; j = n; const r = n.getBoundingClientRect(); n.style.setProperty('--ry', ((e.clientX - r.left) / r.width - .5) * 18 + 'deg'); n.style.setProperty('--rx', (.5 - (e.clientY - r.top) / r.height) * 18 + 'deg'); });
  el.addEventListener('pointerleave', larga);
};
/* o que entra num separador do mundo desliza do lado de onde vem. Sem transform se houver um leitor aberto, que é fixo no ecrã */
G.separador = (el, lado) => { if (G.quieto() || document.body.dataset.leitor || $('.leitor,.quadro', el)) return; el.animate([{transform: `translateX(${lado * 22}px)`, opacity: 0}, {transform: 'none', opacity: 1}], {duration: 240, easing: SAI}); };
})();
