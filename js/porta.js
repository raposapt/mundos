/* porta.js — a agenda da página inicial: o dia de hoje em blocos, e os dois dias seguintes por baixo.
   A semana, o mês e o ano abrem-se por cima da página, num painel largo (M.calendarioAbre, em calendario.js). */
(() => {
const M = window.M, A = M.agenda, {esc, ic} = M, DS = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'], DIAS = 3;
const claro = h => { const [r, g, b] = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)); return r * .299 + g * .587 + b * .114 > 150; };
const cor = b => { const m = M.mundo(b.m), c = m?.c || (/^#[0-9a-f]{6}$/i.test(b.cor || '') ? b.cor : '#6f6a5e'); return `--c:${c};--t:${m?.t || (claro(c) ? '#1d1b18' : '#fff')}`; };
/* a: o que A.agora() diz; onde(b): as ligações para o sítio ou a reunião. Só o dia de hoje tem botões */
M.portaDias = (a, onde) => {
  const {l, t, actual, seguinte} = a, foco = actual || seguinte;
  const bloco = (b, hoje) => {
    const r = A.rota(b), eu = hoje && b === foco, ja = eu && b === actual, cl = ['pd-b', b.cal || b.extra ? '' : 'rot', hoje && b.feito ? 'feito' : '', hoje && !b.feito && b.f <= t ? 'passou' : '', eu ? 'foco' : ''].filter(Boolean).join(' ');
    const linha = eu ? (ja ? `Agora, até às ${M.hora(b.f)}` : 'A seguir') + (b.n && !b.l ? ' · ' + esc(b.n) : '') : b.n ? esc(b.n) : '';
    return `<li class="${cl}" style="${cor(b)}"><a class="pd-a" ${r ? `href="${esc(r)}"` : ''} ${r.startsWith('http') ? 'target="_blank" rel="noopener"' : ''}><time>${M.hora(b.i)}</time><span><b>${esc(b.t)}</b>${linha ? `<small>${linha}</small>` : ''}</span><em>${M.duracao(b.f - b.i)}</em></a>${hoje ? `<button class="mais-b" data-op="${esc(b.k)}" aria-label="Opções de ${esc(b.t)}">⋯</button><button class="vis" data-k="${esc(b.k)}" aria-pressed="${!!b.feito}" aria-label="Marcar ${esc(b.t)} como feito">${ic('certo')}</button>` : ''}
    ${eu ? onde(b) : ''}${ja ? `<div class="barra"><i style="width:${Math.min(100, (t - b.i) / (b.f - b.i) * 100)}%"></i></div><div class="pd-ac">${M.foco ? `<button data-foco>${ic('relogio')} Temporizador</button>` : ''}<button data-seguir>${ic('certo')} Feito, seguir</button></div>` : ''}</li>`; };
  return `<div class="pd">${Array.from({length: DIAS}, (_, n) => { const x = M.mais(new Date(), n), d = M.iso(x), q = n ? A.doDia(d) : l, td = A.todoDia(d);
    return `<section class="pd-s" aria-label="${n ? M.porExtenso(x) : 'Hoje'}"><a class="pd-d${n ? '' : ' hoje'}" href="#calendario-semana-${d}" aria-label="${M.porExtenso(x)}: ver a semana"><span>${DS[M.diaSem(x) - 1]}</span><b>${x.getDate()}</b></a><ol>${td.map(e => `<li class="pd-b" style="${cor(e)}"><span class="pd-a"><b>${esc(e.t)}</b></span></li>`).join('')}${q.map(b => bloco(b, !n)).join('')}${q.length || td.length ? '' : `<li class="pd-n">${n ? 'Nada marcado' : 'Hoje não há nada marcado. Junta um bloco ou entra num mundo à escolha.'}</li>`}${!n && q.length && !foco ? `<li class="pd-n">O dia está fechado. <a href="#noite-amanha">Preparar amanhã</a></li>` : ''}</ol></section>`; }).join('')}</div>`;
};

/* recolhida, a agenda é uma tira ao lado (no telemóvel, uma linha) com o dia e o que está a decorrer ou vem a seguir */
M.portaTira = ({actual, seguinte}) => { const x = new Date(), b = actual || seguinte;
  return `<button data-recolhe aria-label="Mostrar a agenda${b ? `. ${actual ? 'Agora' : 'A seguir'}: ${esc(b.t)}, às ${M.hora(b.i)}` : ''}" title="Mostrar a agenda">${ic('mostra')}<span class="pd-d hoje"><span>${DS[M.diaSem(x) - 1]}</span><b>${x.getDate()}</b></span>${b ? `<span class="p-ts" style="${cor(b)}"><small>${actual ? 'Agora' : 'A seguir'}</small><time>${M.hora(b.i)}</time><b>${esc(b.t)}</b></span>` : '<span class="p-ts vz"><small>Dia fechado</small></span>'}</button><a class="ic" href="#calendario-semana" aria-label="Abrir o calendário" title="Ver a semana, o mês e o ano">${ic('abre')}</a>`; };
/* a escolha fica neste aparelho. Ao recolher, os ícones deslizam para os lugares novos */
const KR = 'mundos1agenda-recolhida'; let rec = false; try { rec = localStorage.getItem(KR) === '1'; } catch {}
M.portaRecolhe = parede => {
  const pt = parede.querySelector('.porta'), poe = () => parede.classList.toggle('rec', rec); poe();
  const muda = () => { rec = !rec; try { localStorage.setItem(KR, rec ? '1' : '0'); } catch {} (M.magia?.desliza || ((l, f) => f()))([...parede.querySelectorAll('.janela,.tf-h,.cornija')], poe); M.magia?.surge(pt, rec); [...pt.querySelectorAll('[data-recolhe]')].find(b => b.offsetWidth)?.focus({preventScroll: true}); };
  pt.addEventListener('click', e => { if (e.target.closest('[data-recolhe]')) muda(); });
  M.magia?.gestos(pt, {zoom: () => {}, passo: n => { if (innerWidth > 820 && (n > 0) !== rec) muda(); }});
};
})();
