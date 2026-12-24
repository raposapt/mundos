/* poses.js — posições-chave de todos os movimentos (ver a legenda no topo de boneco.js) */
(() => {
const M = window.M = window.M || {}, A = M.anim = {};
const frente = {w: 1, pp: [130, 195], pl: [110, 195], bp: [8, 6], bl: [-8, -6]};

/* ---------- corpo ---------- */
A.marcha = {d: 300, capa: 0, k: [{kp: [0, 0], kl: [78, -12], bp: [38, 112], bl: [-34, 18], p: 60}, {kp: [0, 0], kl: [4, -4], bp: [4, 60], bl: [4, 60]}, {kp: [78, -12], kl: [0, 0], bp: [-34, 18], bl: [38, 112], p: 60}]};
A.corrida = {d: 260, capa: 0, base: {t: 9}, k: [{y: 112, kp: [-26, -84], kl: [62, -6], bp: [44, 128], bl: [-48, 34], fp: 50}, {y: 108, kp: [20, -60], kl: [10, -20], bp: [0, 80], bl: [0, 80], fp: 20, fl: 20}, {y: 112, kp: [62, -6], kl: [-26, -84], bp: [-48, 34], bl: [44, 128], fl: 50, fp: 0}]};
A.pescoco = {d: 1700, base: frente, capa: 1, k: [{h: -28}, {h: 28}]};
A.ombros = {d: 800, base: frente, capa: 1, k: [{s: 0}, {s: 9, bp: [16, 2], bl: [-16, -2]}, {s: 3, bp: [20, 10], bl: [-20, -10]}], ciclo: 'volta'};
A.gatovaca = {d: 2300, capa: 1, props: [['tapete', 34, 140]], base: {x: 96, y: 150, t: 82, mp: [146, 197], ml: [141, 197], kp: [0, -90], kl: [-2, -90], fp: 180, fl: 180}, k: [{c: -7, h: -36, n: 'Vaca: abrir o peito'}, {c: 14, h: 50, n: 'Gato: arredondar'}]};
A.agachamento = {d: 1250, base: {pp: [124, 195], pl: [118, 195]}, k: [{x: 118, y: 111.5, t: 3, bp: [82, 86], bl: [80, 84], n: 'De pé'}, {x: 94, y: 156, t: 36, h: -20, bp: [92, 94], bl: [90, 92], n: 'Sentar atrás'}]};
A.ponte = {d: 1200, props: [['tapete', 30, 156]], base: {pp: [168, 195], pl: [163, 195], mp: [120, 197], ml: [118, 197]}, k: [{x: 118, y: 188, t: -90, h: 0, n: 'Costas no chão'}, {x: 108.5, y: 158, t: -125, h: 35, p: 700, n: 'Anca no ar'}]};
A.prancha = {d: 1500, props: [['tapete', 26, 186]], base: {x: 119, y: 177, t: 80, bp: [0, 90], bl: [0, 90], pp: [36, 191], pl: [33, 191], fp: 80, fl: 80}, k: [{y: 176}, {y: 178.5, t: 78.5}]};
A.flexao = {d: 1150, props: [['tapete', 26, 186]], base: {mp: [170, 197], ml: [166, 197], pp: [40, 191], pl: [37, 191], fp: 80, fl: 80, h: -14}, k: [{x: 118.6, y: 161, t: 68.6, n: 'Braços esticados'}, {x: 124.7, y: 183, t: 84, n: 'Peito quase no chão'}]};
A.remada = {d: 1100, props: [['elastico', 238, 84]], base: {x: 114, y: 113, t: -3, pp: [130, 195], pl: [102, 195]}, k: [{bp: [84, 86], bl: [82, 84], n: 'Braços à frente'}, {bp: [-42, 74], bl: [-38, 78], c: -4, n: 'Cotovelos atrás'}]};
A.gemeos = {d: 1100, props: [['parede', 172]], base: {t: 4, mp: [169, 88], ml: [169, 94]}, k: [{x: 120, y: 111, pp: [122, 195], pl: [118, 195]}, {x: 121, y: 100, pp: [123, 184], pl: [119, 184], fp: 40, fl: 40, p: 400}]};
A.afundo = {d: 620, base: {bp: [-32, 48], bl: [-28, 52]}, k: [{x: 116, y: 111, pp: [120, 195], pl: [116, 195], n: 'De pé'}, {x: 122, y: 124, pp: [148, 178], pl: [104, 193], fl: 22}, {x: 114, y: 150, t: 3, pp: [157, 195], pl: [66, 184], fl: 58, p: 250, n: 'Dois joelhos a 90°'}]};
A.press = {d: 1200, vb: [0, -28, 240, 240], props: [['pesos']], k: [{bp: [26, 172], bl: [20, 170], n: 'Ao nível dos ombros'}, {bp: [176, 180], bl: [171, 178], n: 'Braços esticados'}]};
A.remada1 = {d: 1100, props: [['cadeira', 138], ['pesos', 1]], base: {x: 92, y: 119, t: 70, h: -14, pp: [90, 195], pl: [104, 195], ml: [152, 149]}, k: [{bp: [0, 0], n: 'Braço em baixo'}, {bp: [-64, 4], n: 'Cotovelo à anca'}]};
A.hinge = {d: 1500, props: [['pesos']], base: {pp: [124, 195], pl: [118, 195]}, k: [{x: 119, y: 111.5, t: 2, bp: [6, 10], bl: [4, 8], n: 'De pé'}, {x: 96, y: 119, t: 72, h: -18, bp: [2, 2], bl: [0, 0], n: 'Anca atrás, costas direitas'}]};
A.lateralprancha = {d: 1500, props: [['tapete', 24, 188]], base: {bl: [0, 90], pp: [38, 193], pl: [34, 194], fp: 14, fl: 14}, k: [{x: 121, y: 186, t: 70, mp: [128, 174, 1]}, {x: 119, y: 174, t: 83, mp: [124, 162, 1], p: 700}]};
A.deadbug = {d: 1300, ciclo: 'volta', capa: 1, props: [['tapete', 30, 156]], base: {x: 118, y: 188, t: -90, fp: -75, fl: -75}, k: [{bp: [180, 180], bl: [180, 180], kp: [180, 90], kl: [180, 90], n: 'Mesa'}, {bp: [262, 262], kl: [102, 96], n: 'Braço e perna opostos', p: 400}, {bp: [180, 180], kl: [180, 90]}, {bl: [262, 262], kp: [102, 96], p: 400, n: 'Outro lado'}]};
A.birddog = {d: 1200, ciclo: 'volta', capa: 1, props: [['tapete', 24, 150]], base: {x: 96, y: 150, t: 82, h: -6, bp: [0, 0], bl: [-4, -4], kp: [0, -90], kl: [0, -90], fp: 180, fl: 180}, k: [{n: 'Quatro apoios'}, {bp: [98, 98], kl: [-97, -92], p: 700, n: 'Braço e perna opostos'}, {bp: [0, 0], kl: [0, -90]}, {bl: [98, 98], kp: [-97, -92], p: 700, n: 'Outro lado'}]};
A.cao = {d: 1500, capa: 0, props: [['tapete', 66, 130]], base: {mp: [178, 197], ml: [173, 197], pp: [92, 195], pl: [86, 195]}, k: [{x: 112, y: 113, t: 141.8, h: 6}, {x: 111, y: 115, t: 140.5, h: 4, pp: [95, 188], fp: 30}]};
A.cobra = {d: 2300, props: [['tapete', 14, 180]], base: {x: 104, y: 190, kp: [-90, -88], kl: [-90, -88], fp: 182, fl: 182, mp: [152, 197], ml: [148, 197]}, k: [{t: 88, h: 0, n: 'Testa no chão'}, {t: 60, c: -8, h: -22, p: 900, n: 'Abrir o peito'}]};
A.guerreiro = {d: 2600, vb: [0, 20, 240, 192], base: {w: 1, x: 112, pp: [163, 195], pl: [32, 195], bp: [91, 91], bl: [-91, -91]}, k: [{y: 146}, {y: 152}]};
A.triangulo_yoga = {d: 2200, base: {w: 1, pp: [160, 195], pl: [72, 195]}, k: [{x: 116, y: 119, t: 0, bp: [92, 92], bl: [-92, -92]}, {x: 112, y: 119, t: 70, h: 4, bp: [4, 4], bl: [-180, -180], p: 1000}]};
A.crianca = {d: 2800, props: [['tapete', 40, 164]], base: {x: 84, y: 177, kp: [65, -88], kl: [65, -88], fp: 180, fl: 180, mp: [190, 197], ml: [186, 197]}, k: [{t: 93, c: 7, h: 7}, {t: 94, c: 11, h: 8, y: 176}]};
A.savasana = {d: 3200, capa: 0, props: [['tapete', 26, 190]], base: {x: 118, y: 188, t: -90, kp: [90, 90], kl: [90, 90], fp: -66, fl: -60, bp: [84, 84], bl: [84, 84]}, k: [{c: 0}, {c: -4}]};
A.flexor = {d: 2200, props: [['tapete', 44, 80]], base: {pl: [146, 195], fp: 182}, k: [{x: 104, y: 150, t: 5, kp: [-10, -95], mp: [142, 144], ml: [144, 146], n: 'Tronco direito'}, {x: 116, y: 152, t: 0, kp: [-27, -93], mp: [152, 145], ml: [154, 147], p: 900, n: 'Anca para a frente'}]};
A.isquios = {d: 2200, props: [['tapete', 30, 180], ['faixa']], base: {x: 118, y: 188, t: -90, kl: [90, 90], fl: -70}, k: [{kp: [150, 95], fp: -75, mp: [108, 154], ml: [106, 156]}, {kp: [174, 172], fp: -168, mp: [103, 149], ml: [101, 151], p: 1200}]};
A.gemeosparede = {d: 2400, props: [['parede', 178]], base: {pp: [74, 195], pl: [142, 195], mp: [175, 86], ml: [175, 92]}, k: [{x: 112, y: 122, t: 14}, {x: 118, y: 124, t: 13, p: 900}]};
A.peito = {d: 2200, k: [{bp: [-8, -4], bl: [-8, -4], c: 4, h: 10}, {bp: [-54, -50], bl: [-50, -46], c: -6, h: -16, p: 900}]};
A.natacao = {d: 620, props: [['tapete', 14, 190]], base: {x: 104, y: 190, t: 82, h: -8, fp: 182, fl: 182}, k: [{bp: [102, 102], bl: [90, 90], kp: [-90, -90], kl: [-100, -97]}, {bp: [90, 90], bl: [102, 102], kp: [-100, -97], kl: [-90, -90]}]};
A.ladoperna = {d: 1000, props: [['tapete', 20, 190]], base: {x: 112, y: 187, t: -90, bl: [-92, -92], mp: [100, 197, 1], kl: [90, 90], fp: -30, fl: -20}, k: [{kp: [92, 92]}, {kp: [126, 126], p: 300}]};
A.curlup = {d: 1300, props: [['tapete', 30, 180]], base: {x: 118, y: 188, kp: [90, 90], fp: -72, pl: [158, 195], mp: [108, 196], ml: [106, 196]}, k: [{t: -90, h: 0}, {t: -82, h: 10, p: 900}]};
A.cocoras = {d: 2400, base: {pp: [126, 195], pl: [119, 195]}, k: [{x: 103, y: 171, t: 20, bp: [48, 122], bl: [44, 120]}, {x: 104, y: 175, t: 15, bp: [50, 124], bl: [46, 122]}]};
A.arvore = {d: 1900, vb: [0, -10, 240, 222], base: {w: 1, x: 112, y: 111, pl: [107, 195], pp: [111, 152], fp: 100}, k: [{mp: [114, 80], ml: [110, 80]}, {mp: [115, 9], ml: [109, 9], p: 900}]};
A.respirar = {d: 3600, props: [['tapete', 30, 150]], base: {x: 118, y: 188, t: -90, pp: [166, 195], pl: [160, 195], mp: [100, 174], ml: [98, 176]}, k: [{c: 0, n: 'Expirar 6 s'}, {c: -8, n: 'Inspirar 4 s', mp: [100, 168]}]};
A.saltitar = {d: 250, vb: [0, -16, 240, 228], base: {w: 1}, k: [{y: 112, bp: [10, 6], bl: [-10, -6], pp: [127, 195], pl: [113, 195]}, {y: 104, bp: [90, 104], bl: [-90, -104], pp: [140, 186], pl: [100, 186], fp: 20, fl: 20}, {y: 118, bp: [160, 172], bl: [-160, -172], pp: [157, 195], pl: [83, 195]}]};
A.ladeira = {d: 2200, vb: [0, -10, 240, 222], base: {w: 1, pp: [134, 195], pl: [106, 195]}, k: [{t: 0, bp: [8, 4], bl: [-176, -186]}, {t: 22, h: 8, bp: [12, 6], bl: [-198, -214], p: 900}]};

/* ---------- ténis (destro, visto do lado da raquete) ---------- */
const esp = {n: 'Posição de espera', p: 350, d: 420, x: 116, y: 120, t: 14, h: -8, bp: [34, 92], bl: [44, 96], rq: 128, b: [312, 100]};
const cx = {fluido: true, ciclo: 'uma', vb: [6, -8, 312, 220], base: {pp: [102, 195], pl: [138, 195]}};
A.servico = {fluido: true, ciclo: 'uma', capa: 2, vb: [10, -88, 296, 300], base: {pp: [98, 195], pl: [136, 195]}, k: [
  {n: 'Posição', p: 500, d: 700, x: 116, y: 112, t: 4, bp: [30, 78], bl: [38, 80], rq: 118, b: [168, 83]},
  {n: 'Lançamento', d: 520, x: 114, y: 114, t: 0, bp: [-22, -30], bl: [128, 146], rq: -58, b: [156, -4]},
  {n: 'Troféu', d: 330, p: 160, x: 118, y: 124, t: -9, h: -12, bp: [-92, -176], bl: [158, 168], rq: -196, b: [157, -50]},
  {n: 'Queda da raquete', d: 160, x: 124, y: 108, t: 0, h: -8, bp: [-158, -28], bl: [95, 60], rq: 4, pl: [136, 191], fl: 24, pp: [104, 189], fp: 34, b: [154, -46]},
  {n: 'Impacto', d: 170, x: 132, y: 100, t: 9, h: -6, bp: [-186, -187], bl: [40, 112], rq: -188, pl: [142, 186], fl: 46, pp: [112, 181], fp: 60, b: [152, -40]},
  {n: 'Pronação', d: 210, x: 142, y: 106, t: 20, bp: [-262, -250], bl: [30, 100], rq: -268, pl: [150, 193], fl: 10, pp: [112, 172], fp: 80, b: [262, 8]},
  {n: 'Terminação', x: 150, y: 116, t: 24, bp: [-326, -338], bl: [-10, 60], rq: -352, pl: [152, 195], fl: 0, pp: [118, 176], fp: 95, b: [340, 60]}]};
A.direita = {...cx, capa: 2, k: [esp,
  {n: 'Rodar os ombros', d: 420, x: 112, y: 121, t: 8, h: 0, bp: [-38, -120], bl: [60, 92], rq: -168, b: [240, 86]},
  {n: 'Raquete em baixo', d: 260, x: 112, y: 126, t: 10, bp: [-46, -52], bl: [66, 98], rq: -72, b: [200, 104]},
  {n: 'Impacto à frente', d: 200, x: 122, y: 120, t: 8, bp: [30, 62], bl: [30, 110], rq: 84, re: .7, b: [192, 107]},
  {n: 'Extensão', d: 260, x: 128, y: 117, t: 8, bp: [78, 104], bl: [20, 120], rq: 120, re: .8, b: [264, 62]},
  {n: 'Terminação', x: 132, y: 115, t: 4, bp: [118, 222], bl: [10, 110], rq: 262, re: 1, pp: [112, 190], fp: 40, b: [340, 36]}]};
A.esquerda = {...cx, capa: 2, k: [{...esp, bp: undefined, bl: undefined, mp: [150, 94], ml: [156, 91]},
  {n: 'Rodar, mãos juntas', d: 420, x: 114, y: 121, t: 6, h: 0, mp: [92, 104], ml: [99, 100], rq: -116, b: [240, 86]},
  {n: 'Raquete em baixo', d: 260, x: 114, y: 126, t: 10, mp: [92, 122], ml: [99, 118], rq: -70, b: [200, 106]},
  {n: 'Impacto à frente', d: 200, x: 122, y: 120, t: 9, mp: [160, 108], ml: [166, 105], rq: 82, re: .7, b: [188, 111]},
  {n: 'Extensão', d: 260, x: 128, y: 117, t: 8, mp: [178, 84], ml: [182, 80], rq: 116, re: .85, b: [264, 62]},
  {n: 'Terminação', x: 130, y: 115, t: 3, mp: [142, 44], ml: [148, 42], rq: 250, re: 1, pp: [114, 190], fp: 36, b: [340, 36]}]};
A.volei = {...cx, capa: 2, k: [esp,
  {n: 'Raquete à frente', d: 320, x: 118, y: 120, t: 12, bp: [48, 128], bl: [52, 110], rq: 160, b: [250, 70]},
  {n: 'Passo e bloqueio', d: 200, x: 134, y: 121, t: 16, pl: [168, 195], pp: [108, 192], fp: 30, bp: [62, 98], bl: [30, 100], rq: 140, re: .8, b: [219, 60]},
  {n: 'Acabar curto', x: 137, y: 121, t: 17, bp: [66, 90], bl: [28, 100], rq: 120, re: .9, b: [330, 110]}]};
A.amortie = {...cx, capa: 2, vb: [6, -8, 330, 220], props: [['rede', 246]], k: [{...esp, b: [330, 80]},
  {n: 'Raquete alta', d: 420, x: 112, y: 120, t: 6, h: 0, bp: [-30, -150], bl: [62, 96], rq: -190, b: [236, 74]},
  {n: 'Cortar por baixo', d: 240, x: 120, y: 122, t: 12, bp: [18, 58], bl: [34, 104], rq: 70, re: .75, b: [188, 118]},
  {n: 'Amortecer', d: 420, x: 124, y: 121, t: 13, bp: [44, 84], bl: [30, 104], rq: 104, re: .9, b: [226, 84]},
  {n: 'Cai curta', d: 200, b: [268, 196]}, {d: 180, b: [280, 172]}, {b: [292, 196]}]};
A.splitstep = {ciclo: 'uma', capa: 2, vb: [6, -8, 240, 220], base: {bp: [30, 90], bl: [40, 94], rq: 126}, k: [
  {n: 'Espera', p: 300, d: 260, x: 120, y: 122, t: 14, h: -8, pp: [108, 195], pl: [130, 195]},
  {n: 'Saltinho quando ele bate', d: 240, y: 106, pp: [110, 183], pl: [128, 183], fp: 26, fl: 26},
  {n: 'Aterrar largo e baixo', d: 260, p: 200, y: 128, pp: [92, 195], pl: [150, 195], fp: 0, fl: 0},
  {n: 'Arrancar', x: 138, y: 117, t: 24, pl: [178, 184], pp: [98, 188], fp: 48, fl: -8}]};

/* ---------- pingue-pongue ---------- */
const pp = {pala: true, fluido: true, ciclo: 'uma', fim: 600, vb: [20, 10, 330, 202], props: [['mesa', 192]], base: {pp: [88, 195], pl: [124, 195]}};
const pes = {n: 'Posição', p: 300, d: 360, x: 104, y: 128, t: 24, h: -14, bp: [30, 100], bl: [40, 98], rq: 110, b: [340, 100]};
A.ppdireita = {...pp, capa: 2, k: [pes, {n: 'Recuar pouco', d: 300, x: 100, y: 131, t: 20, bp: [-26, 40], bl: [46, 90], rq: 52, b: [244, 143]},
  {n: 'Impacto no topo', d: 190, x: 108, y: 127, t: 24, bp: [34, 84], bl: [36, 94], rq: 96, b: [193, 106]}, {n: 'Acabar à testa', x: 112, y: 125, t: 22, bp: [72, 160], bl: [30, 94], rq: 172, b: [330, 128]}]};
A.ppesquerda = {...pp, capa: 2, k: [pes, {n: 'Pala ao umbigo', d: 300, x: 104, y: 129, t: 24, bp: [8, 46], bl: [44, 92], rq: 58, b: [244, 143]},
  {n: 'Abrir o antebraço', d: 190, x: 107, y: 127, t: 25, bp: [34, 94], bl: [40, 94], rq: 102, b: [193, 104]}, {n: 'Acabar à frente', x: 109, y: 126, t: 24, bp: [50, 114], bl: [36, 94], rq: 122, b: [330, 128]}]};
A.ppservico = {...pp, capa: 1, k: [{n: 'Bola na palma aberta', p: 500, d: 420, x: 106, y: 126, t: 26, h: -6, bl: [52, 92], bp: [-16, 60], rq: 70, b: [180, 89]},
  {n: 'Lançar a direito', d: 420, bl: [58, 98], bp: [-32, 28], rq: 40, b: [180, 44]}, {n: 'Escovar por baixo', d: 160, bl: [50, 100], bp: [22, 70], rq: 66, b: [178, 116]},
  {n: 'Primeiro na tua mesa', d: 260, bp: [40, 92], rq: 96, b: [222, 143]}, {b: [322, 143]}]};

/* ---------- jiu-jitsu ---------- */
const gi = {roupa: 'gi'}, tat = '<path d="M-40 60H320M-40 130H320M60 0V230M150 0V230M240 0V230" stroke="rgba(255,255,255,.35)" stroke-width="2"/>';
A.levantada = {...gi, ciclo: 'uma', capa: 1, vb: [10, 10, 230, 202], d: 750, k: [
  {n: 'Sentado, uma mão à frente', p: 500, x: 96, y: 188, t: -35, h: 22, pl: [142, 195], pp: [130, 196], mp: [48, 197], ml: [112, 128]},
  {n: 'Mão e pé no chão, anca no ar', p: 300, x: 100, y: 160, t: -66, h: 40, mp: [46, 196], pp: [178, 164], fp: -62, ml: [96, 116]},
  {n: 'Perna por baixo, pé atrás da mão', p: 300, x: 98, y: 148, t: -40, h: 30, mp: [52, 158], pp: [62, 193], fp: 10, ml: [112, 96]},
  {n: 'De pé, em base', x: 106, y: 124, t: 14, h: -6, mp: [146, 96], ml: [150, 86], pp: [74, 195], fp: 0}]};
A.fugaanca = {...gi, semChao: true, ciclo: 'uma', capa: 2, vb: [20, 0, 230, 205], fundo: tat, d: 800, k: [
  {n: 'Deitado, pés perto', p: 400, x: 116, y: 108, t: 0, w: .7, mp: [124, 72], ml: [106, 74], pp: [134, 170], pl: [98, 170]},
  {n: 'Virar de lado', x: 118, y: 112, t: -14, w: .25, mp: [84, 62], ml: [80, 76], pp: [118, 176], pl: [104, 178]},
  {n: 'Empurrar: anca para trás', p: 500, x: 166, y: 112, t: -52, w: .2, mp: [80, 62], ml: [82, 76], pp: [112, 176], pl: [104, 170]},
  {n: 'Repor a guarda', x: 160, y: 116, t: -6, w: .6, mp: [152, 84], ml: [140, 84], pp: [178, 176], pl: [144, 178]}]};
A.rolamento = {...gi, ciclo: 'uma', capa: 2, vb: [16, 40, 290, 172], d: 420, k: [
  {n: 'Mão no chão, queixo ao peito', p: 400, x: 62, y: 156, t: 70, h: 24, c: 6, pp: [72, 195], pl: [56, 195], mp: [120, 196], ml: [114, 196]},
  {x: 92, y: 138, t: 128, h: 40, c: 12, kp: [-33, -93], kl: [-20, -80], bp: [-78, 2], bl: [-70, 6]},
  {n: 'Rolar pelo ombro', x: 134, y: 140, t: 188, h: 50, c: 16, kp: [-78, -168], kl: [-66, -160], bp: [-130, -60], bl: [-126, -56]},
  {n: 'Costas redondas', x: 174, y: 174, t: 262, h: 40, c: 16, kp: [-147, -257], kl: [-140, -250], bp: [-212, -130], bl: [-206, -126]},
  {x: 188, y: 184, t: 322, h: 20, c: 8, kp: [-217, -337], kl: [-210, -335], bp: [-272, -200], bl: [-266, -196]},
  {n: 'Sair em base', x: 206, y: 150, t: 380, h: 0, c: 0, kp: [-287, -387], kl: [-296, -384], bp: [-320, -250], bl: [-312, -246]}]};
const par = {par: true, ciclo: 'uma', fim: 1500, d: 850};
A.mataleao = {...par, vb: [28, 60, 232, 152], capa: 4, ordem: ['al', 'bl', 'am', 'bm', 'bp', 'ap'],
  basea: {x: 102, y: 186, t: 8, h: -6, pp: [184, 178], pl: [178, 172], fp: -20, fl: -20}, baseb: {x: 146, y: 187, t: -12, h: 6, pp: [212, 195], pl: [204, 195], mp: [146, 150], ml: [150, 146]}, k: [
  {n: 'Costas controladas', p: 400, a: {mp: [152, 154], ml: [150, 150]}, b: {}},
  {n: 'Braço por baixo do queixo', a: {mp: [152, 130]}, b: {mp: [148, 138], ml: [152, 136]}},
  {n: 'Mão no próprio bíceps', a: {mp: [146, 124], ml: [150, 116]}, b: {}},
  {n: 'Outra mão atrás da cabeça', a: {ml: [126, 104]}, b: {}},
  {n: 'Peito nas costas e apertar', p: 500, a: {x: 98, t: 2, h: 2}, b: {x: 141, t: -20, h: 14}}]};
A.triangulo = {...par, espelhoB: 150, vb: [40, 40, 240, 172], capa: 4, ordem: ['al', 'bl', 'bm', 'am', 'bp', 'ap'],
  basea: {x: 148, y: 184, t: -96, h: 14}, baseb: {x: 92, y: 151, kp: [12, -88], kl: [8, -88], fp: 180, fl: 180}, k: [
  {n: 'Guarda fechada', p: 500, a: {pp: [222, 150], pl: [226, 142], mp: [146, 148], ml: [150, 146]}, b: {t: 34, h: -20, mp: [160, 160], ml: [156, 162]}},
  {n: 'Um braço dentro, outro fora', a: {x: 150, y: 178, t: -102, pl: [218, 116], pp: [224, 150], mp: [156, 158], ml: [148, 130]}, b: {t: 40, h: -10, mp: [158, 172], ml: [164, 146]}},
  {n: 'Perna por cima do pescoço', a: {x: 158, y: 172, t: -108, pl: [204, 90], pp: [226, 128], mp: [160, 142], ml: [150, 126]}, b: {t: 48, h: 0, mp: [150, 176], ml: [172, 142]}},
  {n: 'Fechar o quatro', a: {x: 160, y: 168, t: -110, pl: [214, 134], pp: [204, 112], mp: [152, 128], ml: [148, 122]}, b: {t: 56, h: 12, ml: [176, 138]}},
  {n: 'Puxar a cabeça, juntar joelhos', p: 500, a: {x: 162, y: 162, t: -114, pl: [212, 142], pp: [200, 116], mp: [142, 118], ml: [140, 114]}, b: {t: 64, h: 18}}]};
A.doubleleg = {...par, espelhoB: 150, vb: [10, 20, 336, 192], capa: 2, ordem: ['bl', 'al', 'bm', 'am', 'bp', 'ap'], d: 700, k: [
  {n: 'Base e distância', p: 500, a: {x: 82, y: 122, t: 24, h: -14, pp: [62, 195], pl: [102, 195], mp: [130, 100], ml: [134, 94]}, b: {x: 84, y: 121, t: 20, h: -12, pp: [64, 195], pl: [104, 195], mp: [124, 100], ml: [128, 94]}},
  {n: 'Baixar o nível', a: {x: 86, y: 146, t: 34, h: -20, mp: [146, 126], ml: [148, 120]}, b: {}},
  {n: 'Passo entre os pés dele', d: 450, a: {x: 138, y: 158, t: 40, h: -16, pl: [180, 195], pp: [92, 190], fp: 44, mp: [212, 156], ml: [208, 160]}, b: {t: 30, y: 124, mp: [118, 126], ml: [122, 122]}},
  {n: 'Ombro na barriga, puxar os joelhos', d: 500, a: {x: 162, y: 146, t: 50, h: -10, pl: [196, 195], pp: [124, 190], fp: 44, mp: [226, 140], ml: [222, 146]}, b: {x: 72, y: 134, t: -18, h: 20, pp: [114, 172], pl: [122, 164], fp: -20, fl: -20, mp: [104, 120], ml: [108, 116]}},
  {n: 'Aterrar por cima, com controlo', a: {x: 196, y: 164, t: 64, h: -14, pl: [172, 193], pp: [138, 193], fp: 60, mp: [262, 178], ml: [266, 172]}, b: {x: 52, y: 187, t: -90, h: 12, pp: [112, 195], pl: [106, 195], fp: 0, fl: 0, mp: [40, 160], ml: [44, 158]}}]};
A.toreando = {...par, espelhoB: 150, vb: [20, 20, 290, 192], capa: 1, ordem: ['bl', 'al', 'bm', 'bp', 'am', 'ap'], d: 800, baseb: {x: 104, y: 188, t: -90, h: 14, mp: [96, 158], ml: [92, 156]}, k: [
  {n: 'Pegar nas calças, à altura dos joelhos', p: 500, a: {x: 94, y: 130, t: 44, h: -20, pp: [72, 195], pl: [108, 195], mp: [160, 146], ml: [164, 142]}, b: {kp: [134, 48], kl: [128, 52]}},
  {n: 'Empurrar as pernas para um lado', a: {x: 112, y: 134, t: 58, h: -26, mp: [170, 166], ml: [172, 162]}, b: {kp: [98, 84], kl: [94, 86]}},
  {n: 'Contornar para o lado da cabeça', a: {x: 158, y: 126, t: 42, h: -20, pp: [128, 195], pl: [194, 195], mp: [200, 128], ml: [214, 122]}, b: {kp: [92, 88], kl: [90, 88]}},
  {n: 'Peito no peito: controlo lateral', p: 400, a: {x: 172, y: 164, t: 72, h: -12, pp: [116, 193], pl: [130, 193], fp: 50, fl: 50, mp: [240, 184], ml: [244, 178]}, b: {}}]};
})();
