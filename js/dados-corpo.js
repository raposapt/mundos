/* dados-corpo.js — exercícios e sequências do corpo e do rosto. */
(() => {
const M = window.M, X = M.ex, S = M.sessoes;
const ex = (id, nome, tipo, como, o = {}) => { X[id] = {nome, tipo, como, anim: o.rosto ? undefined : o.anim || id, ...o}; };
/* mobilidade e aquecimento */
ex('marcha', 'Marcha no lugar', 'aquecer', ['Joelhos à altura da anca.', 'Braço contrário a acompanhar.', 'Tronco comprido, respirar pelo nariz.']);
ex('corrida', 'Corrida no lugar', 'aquecer', ['Passos curtos e leves.', 'Cotovelos a 90°.', 'Aterrar na parte da frente do pé.'], {facil: 'marcha rápida.'});
ex('saltitar', 'Polichinelos', 'aquecer', ['Abrir pernas e braços ao mesmo tempo.', 'Joelhos sempre um pouco dobrados.', 'Ritmo em que ainda consegues falar.'], {facil: 'abrir uma perna de cada vez, sem saltar.'});
ex('pescoco', 'Inclinar a cabeça', 'mobilidade', ['Orelha em direcção ao ombro, devagar.', 'Ombros em baixo.', 'Parar antes de doer.'], {erro: 'rodar a cabeça toda em círculo e depressa.'});
ex('ombros', 'Rodar os ombros', 'mobilidade', ['Subir, levar atrás, deixar cair.', 'Círculos grandes e lentos.', 'Braços soltos.']);
ex('gatovaca', 'Gato e vaca', 'mobilidade', ['Mãos por baixo dos ombros, joelhos por baixo da anca.', 'Expirar a arredondar as costas.', 'Inspirar a abrir o peito.'], {erro: 'mexer só o pescoço. O movimento começa na bacia.'});
ex('peito', 'Abrir o peito', 'alongar', ['Mãos entrelaçadas atrás das costas.', 'Afastar os braços do corpo e abrir o peito.', 'Queixo ligeiramente recolhido.']);
ex('ladeira', 'Inclinação lateral', 'alongar', ['Um braço por cima da cabeça.', 'Crescer para cima antes de inclinar.', 'Peso igual nos dois pés.'], {lados: 1});
ex('cocoras', 'Cócoras profundas', 'mobilidade', ['Pés um pouco mais largos do que a anca.', 'Calcanhares no chão.', 'Cotovelos a empurrar os joelhos para fora.'], {facil: 'calcanhares em cima de um livro ou agarrado à ombreira da porta.'});
/* força */
ex('agachamento', 'Agachamento', 'força', ['Pés à largura dos ombros, braços à frente.', 'Sentar para trás, peso nos calcanhares.', 'Joelhos na direcção dos pés; subir a expirar.'], {erro: 'joelhos a cair para dentro.', facil: 'sentar e levantar de uma cadeira.', dificil: 'mochila ao peito.'});
ex('flexao', 'Flexões', 'força', ['Mãos por baixo dos ombros, corpo numa linha.', 'Descer até o peito quase tocar.', 'Cotovelos a 45° do corpo.'], {erro: 'anca a cair.', facil: 'mãos na mesa ou na parede.', dificil: 'pés em cima de um degrau.'});
ex('remada', 'Remada com elástico', 'força', ['Elástico preso à altura do peito.', 'Puxar com os cotovelos junto ao corpo.', 'Juntar as omoplatas; voltar devagar.'], {erro: 'encolher os ombros.'});
ex('ponte', 'Ponte de glúteos', 'força', ['Pés no chão, perto da anca.', 'Subir a apertar os glúteos.', 'Dois segundos em cima, sem arquear a lombar.'], {dificil: 'uma perna só.'});
ex('gemeos', 'Elevação de gémeos', 'força', ['Mãos na parede só para equilibrar.', 'Subir até à ponta dos pés.', 'Descer em três segundos.'], {dificil: 'num degrau ou com uma perna.'});
ex('afundo', 'Afundos', 'força', ['Passo largo à frente.', 'Descer até os dois joelhos fazerem 90°.', 'Tronco direito, empurrar com o calcanhar da frente.'], {lados: 1, erro: 'joelho da frente a cair para dentro.', facil: 'apoio na parede e descer menos.'});
ex('press', 'Press de ombros', 'força', ['Pesos, elástico ou mochila à altura dos ombros.', 'Empurrar até esticar os braços.', 'Barriga firme, sem arquear a lombar.']);
ex('remada1', 'Remada com um braço', 'força', ['Uma mão apoiada numa cadeira.', 'Puxar o peso até à anca.', 'Costas direitas, sem rodar o tronco.'], {lados: 1});
ex('hinge', 'Dobrar pela anca', 'força', ['Joelhos ligeiramente dobrados.', 'Empurrar a anca para trás, costas direitas.', 'Subir a apertar os glúteos.'], {erro: 'arredondar as costas para chegar mais abaixo.'});
/* centro do corpo */
ex('prancha', 'Prancha', 'centro', ['Cotovelos por baixo dos ombros.', 'Barriga e glúteos firmes.', 'Respirar normalmente.'], {erro: 'prender a respiração.', facil: 'joelhos no chão.'});
ex('lateralprancha', 'Prancha lateral', 'centro', ['Cotovelo por baixo do ombro.', 'Subir a anca até o corpo ficar numa linha.', 'Mão de cima na anca.'], {lados: 1, facil: 'joelhos dobrados, no chão.'});
ex('deadbug', 'Dead bug', 'centro', ['Lombar encostada ao chão.', 'Baixar devagar um braço e a perna contrária.', 'Expirar enquanto desces.'], {erro: 'a lombar descolar do chão: nesse caso, baixa menos a perna.'});
ex('birddog', 'Bird dog', 'centro', ['Quatro apoios, costas planas como uma mesa.', 'Esticar um braço e a perna contrária.', 'Seis segundos em cima, sem rodar a bacia.']);
ex('curlup', 'Curl-up', 'centro', ['Uma perna dobrada, mãos por baixo da lombar.', 'Levantar só a cabeça e os ombros, um palmo.', 'Dez segundos, respirar, descansar.'], {erro: 'puxar pelo pescoço.'});
/* ioga e pilates */
ex('cao', 'Cão a olhar para baixo', 'ioga', ['Das quatro apoios, subir a anca.', 'Dobrar os joelhos à vontade.', 'Costas compridas antes de esticar as pernas.']);
ex('cobra', 'Cobra pequena', 'ioga', ['Barriga para baixo, mãos junto ao peito.', 'Subir com as costas, quase sem força nas mãos.', 'Ombros longe das orelhas.'], {erro: 'empurrar com os braços até a lombar apertar.'});
ex('guerreiro', 'Guerreiro II', 'ioga', ['Pés bem afastados.', 'Joelho da frente por cima do tornozelo.', 'Braços abertos, olhar por cima da mão da frente.'], {lados: 1});
ex('triangulo_yoga', 'Triângulo', 'ioga', ['Pernas esticadas e afastadas.', 'Inclinar pela anca, não pela cintura.', 'Mão na canela, a outra para o tecto.'], {lados: 1});
ex('arvore', 'Árvore', 'ioga', ['Pé na barriga da perna ou na coxa, nunca no joelho.', 'Olhar para um ponto fixo.', 'Crescer pelo cimo da cabeça.'], {lados: 1, facil: 'uma mão na parede.'});
ex('crianca', 'Postura da criança', 'ioga', ['Sentar nos calcanhares, testa no chão.', 'Braços compridos à frente.', 'Respirar para as costas.']);
ex('savasana', 'Relaxamento final', 'ioga', ['Deitado, braços e pernas soltos.', 'Quatro segundos a inspirar, seis a expirar.', 'Soltar a mandíbula e a língua.']);
ex('respirar', 'Respirar com a barriga', 'pilates', ['Joelhos dobrados, uma mão na barriga.', 'Inspirar quatro segundos: a mão sobe.', 'Expirar seis segundos: a mão desce.']);
ex('natacao', 'Natação', 'pilates', ['Barriga para baixo, braços à frente.', 'Alternar braço e perna contrários, pequenos e rápidos.', 'Pescoço comprido, olhar para o chão.']);
ex('ladoperna', 'Elevar a perna de lado', 'pilates', ['Deitado de lado, corpo numa linha.', 'Subir a perna de cima sem rodar a bacia.', 'Descer mais devagar do que subiste.'], {lados: 1});
/* alongar */
ex('flexor', 'Alongar a frente da anca', 'alongar', ['Um joelho no chão.', 'Apertar o glúteo do lado de trás.', 'Avançar a anca sem inclinar o tronco.'], {lados: 1});
ex('isquios', 'Alongar a parte de trás da coxa', 'alongar', ['Deitado, faixa ou toalha no pé.', 'Subir a perna com o joelho quase esticado.', 'A outra perna fica no chão.'], {lados: 1, erro: 'forçar até formigar: isso é o nervo, não o músculo.'});
ex('gemeosparede', 'Alongar os gémeos', 'alongar', ['Mãos na parede, uma perna atrás.', 'Calcanhar de trás no chão.', 'Joelho de trás esticado.'], {lados: 1});

const ses = (id, mundo, nome, sub, passos, o = {}) => { S[id] = {id, mundo, nome, sub, hash: `#${mundo}-${o.v || 'seq'}-${id}`, passos: passos.map(([e, d, p = {}]) => ({ex: e, ...(typeof d === 'number' ? {s: d} : {r: d}), ...p})), ...o}; };
const s3 = {series: 3, desc: 75}, s2 = {series: 2, desc: 45};
ses('manha', 'corpo', 'Acordar o corpo', 'Suave, sem material, antes do pequeno-almoço.', [['respirar', 50], ['pescoco', 30], ['ombros', 30], ['gatovaca', 50], ['birddog', 50], ['flexor', 25], ['cao', 35], ['agachamento', 40], ['ladeira', 20], ['peito', 25], ['marcha', 45]], {capa: 'gatovaca', fim: 'Corpo acordado. Água, luz do dia e pequeno-almoço.'});
ses('forcaa', 'corpo', 'Força A', 'Pernas, empurrar, puxar. Elástico e parede.', [['marcha', 180], ['agachamento', '10 a 12', s3], ['flexao', '8 a 12', s3], ['remada', '10 a 12', s3], ['ponte', '12', s3], ['prancha', 30, {series: 3, desc: 45}], ['gemeos', '15', s2]], {capa: 'agachamento', fim: 'Força feita. Come proteína na próxima refeição e deixa 48 h até à próxima.'});
ses('forcab', 'corpo', 'Força B', 'Uma perna de cada vez, ombros e costas.', [['marcha', 180], ['afundo', '8 a 10', s3], ['press', '10', s3], ['remada1', '10', s3], ['hinge', '10', s3], ['lateralprancha', 25, s2], ['deadbug', '8 de cada lado', {series: 3, desc: 45}]], {capa: 'afundo', fim: 'Força feita. Deixa 48 h até à próxima.'});
ses('ioga', 'corpo', 'Ioga', 'Fluir devagar, com equilíbrio e descanso no fim.', [['respirar', 60], ['gatovaca', 60], ['cao', 45], ['guerreiro', 30], ['triangulo_yoga', 30], ['arvore', 30], ['cobra', 45], ['crianca', 60], ['ponte', 45], ['isquios', 40], ['savasana', 240]], {capa: 'guerreiro', fim: 'Levanta-te devagar, de lado.'});
ses('pilates', 'corpo', 'Pilates', 'Centro do corpo e controlo.', [['respirar', 45], ['curlup', 45], ['deadbug', 60], ['ponte', 50], ['ladoperna', 40], ['natacao', 30, {series: 2, desc: 20}], ['lateralprancha', 25], ['gatovaca', 45], ['crianca', 45]], {capa: 'deadbug'});
ses('flex', 'corpo', 'Flexibilidade', 'Melhor com o corpo quente, ao fim do dia.', [['gemeosparede', 40], ['flexor', 45], ['isquios', 45], ['cocoras', 45], ['peito', 40], ['ladeira', 30], ['crianca', 60], ['respirar', 60]], {capa: 'isquios'});
ses('aquecer', 'corpo', 'Aquecer antes de jogar', 'Para ténis, futebol, jiu-jitsu e dança.', [['marcha', 45], ['saltitar', 40], ['agachamento', 35], ['afundo', 25], ['ladeira', 15], ['cocoras', 25], ['corrida', 45]], {capa: 'corrida', fim: 'Quente. Vai jogar.'});
ses('pausa', 'corpo', 'Pausa de secretária', 'Quatro minutos entre dois blocos de trabalho.', [['ombros', 25], ['pescoco', 25], ['peito', 25], ['ladeira', 15], ['agachamento', 35], ['marcha', 40]], {capa: 'peito', fim: 'De volta ao trabalho.'});

/* ---------- rosto, couro cabeludo e higiene ---------- */
const ro = (id, nome, tipo, rosto, como, o = {}) => ex(id, nome, tipo, como, {rosto, ...o});
ro('r_testa', 'Sobrancelhas contra os dedos', 'cara', 'testa', ['Dedos por cima das sobrancelhas, a segurar.', 'Tentar levantá-las contra os dedos.', 'Cinco segundos de força, dois de descanso.']);
ro('r_olhos', 'Abrir muito, apertar', 'cara', 'olhos', ['Abrir os olhos sem enrugar a testa.', 'Fechar com força, soltar.', 'Pestanejar no fim.']);
ro('r_macas', 'Maçãs do rosto', 'cara', 'macas', ['Lábios fechados, sorrir para cima.', 'Dedos sentem o músculo a subir.', 'Segurar dez segundos.']);
ro('r_oe', 'O grande, E largo', 'cara', 'oe', ['Um «O» redondo e comprido.', 'Um «E» largo, a mostrar os dentes.', 'Também aquece a voz.']);
ro('r_ar', 'Ar de um lado para o outro', 'cara', 'ar', ['Encher as bochechas de ar.', 'Passar o ar de um lado para o outro.', 'Lábios bem fechados.']);
ro('r_beijo', 'Beijo ao tecto', 'cara', 'beijo', ['Olhar para cima, pescoço comprido.', 'Lábios em bico para o tecto.', 'Sentir a frente do pescoço.'], {erro: 'deixar cair a cabeça para trás. Se houver tonturas, faz a olhar em frente.'});
ro('r_ceu', 'Língua no céu da boca', 'cara', 'ceu', ['Pressionar a língua toda contra o céu da boca.', 'Um dedo por baixo do queixo sente o músculo.', 'Dentes sem apertar.']);
ro('r_leao', 'Leão', 'cara', 'leao', ['Inspirar pelo nariz.', 'Língua fora, olhos abertos, expirar com som.', 'Solta a mandíbula inteira.']);
ro('r_mand', 'Soltar a mandíbula', 'massagem', 'mandibula', ['Dedos no músculo que salta quando mordes.', 'Círculos lentos, boca entreaberta.', 'Pressão agradável, nunca dor.']);
ro('r_temp', 'Têmporas', 'massagem', 'temporas', ['Dois dedos em cada têmpora.', 'Círculos lentos.', 'Olhos fechados.']);
ro('r_couro', 'Couro cabeludo, em cima', 'massagem', 'couro', ['Pontas dos dedos, nunca as unhas.', 'Mexer a pele sobre o osso, sem esfregar o cabelo.', 'Da testa até ao cimo da cabeça.']);
ro('r_nuca', 'Couro cabeludo, lados e nuca', 'massagem', 'nuca', ['Atrás das orelhas e na nuca.', 'Pressionar, esticar a pele, soltar.', 'Ombros em baixo.']);
ro('h_lavar', 'Lavar a cara', 'higiene', 'lavar', ['Água morna, gel suave.', 'Círculos leves, incluindo a linha do cabelo.', 'Secar com toques, sem esfregar.']);
ro('h_creme', 'Hidratar', 'higiene', 'creme', ['Pele ainda húmida.', 'Cara, pescoço e orelhas.', 'De manhã: protector solar FPS 30 ou mais, mesmo no Inverno se fores passar tempo na rua.']);
ro('h_dentes', 'Escovar os dentes', 'higiene', 'dentes', ['Trinta segundos em cada quarto da boca.', 'Escova a 45° para a gengiva, movimentos curtos.', 'Pasta com flúor; cuspir sem bochechar com água.']);
ro('h_fio', 'Fio ou escovilhão', 'higiene', 'fio', ['Abraçar cada dente em forma de C.', 'Entrar por baixo da gengiva, com cuidado.', 'Antes da escova.']);
ses('rmanha', 'rosto', 'Manhã', 'Seis minutos.', [['h_lavar', 40], ['r_couro', 60], ['r_oe', 40], ['r_olhos', 30], ['h_creme', 50], ['h_dentes', 120]], {v: 'manha', capa: 'h_lavar', fim: 'Pronto para sair.'});
ses('rnoite', 'rosto', 'Noite', 'Pescoço, cara, couro cabeludo e dentes.', [['pescoco', 45], ['r_mand', 60], ['r_testa', 40], ['r_macas', 50], ['r_ar', 35], ['r_beijo', 40], ['r_ceu', 35], ['r_leao', 30], ['r_couro', 120], ['r_nuca', 120], ['h_fio', 100], ['h_dentes', 120], ['h_lavar', 45], ['h_creme', 45]], {v: 'noite', capa: 'r_couro', fim: 'Telemóvel fora do quarto, luz baixa. A seguir: ler e dormir.'});
ses('rcara', 'rosto', 'Só a cara', 'Oito exercícios.', [['r_testa', 45], ['r_olhos', 40], ['r_macas', 60], ['r_oe', 45], ['r_ar', 40], ['r_beijo', 45], ['r_ceu', 40], ['r_leao', 40]], {v: 'ex', capa: 'r_macas'});
M.indice.push(() => [...Object.values(S).map(s => ({t: s.nome, s: `Sequência, ${M.minutos(s)} min`, h: s.hash, m: s.mundo})), ...Object.entries(X).map(([id, x]) => ({t: x.nome, s: 'Exercício', h: x.rosto ? `#rosto-ex-${id}` : `#corpo-bib-${id}`, m: x.rosto ? 'rosto' : 'corpo'}))]);
})();
