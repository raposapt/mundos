/* dados-musica.js — instrumentos, canto e repertório coral. Textos latinos: liturgia, domínio público. */
(() => {
const M = window.M;
M.blocosEstudo = {
  piano: [['Aquecer', 5, 'Escala da tonalidade da peça, mãos separadas e juntas'], ['Técnica', 10, 'Arpejos ou estudo, a 60% da velocidade'], ['Peça', 20, 'Só os compassos difíceis, mãos separadas, três vezes certas antes de acelerar'], ['Tocar do princípio ao fim', 5, 'Sem parar, mesmo com erros'], ['Leitura à primeira vista', 5, 'Uma peça dois graus abaixo']],
  violino: [['Aquecer', 5, 'Cordas soltas, arco inteiro, som cheio'], ['Mão esquerda', 10, 'Escala numa oitava, afinar com o bordão'], ['Arco', 8, 'Détaché e mudanças de corda ao espelho'], ['Peça', 17, 'Frases curtas, cantar antes de tocar'], ['Do princípio ao fim', 5, 'Sem parar']],
  flauta: [['Notas longas', 8, 'Do Si grave para cima, som centrado'], ['Harmónicos e flexibilidade', 5, 'Mudar de registo só com o ar'], ['Escalas e articulação', 10, 'Simples, depois dupla'], ['Estudo ou peça', 17, 'Respirações marcadas antes de tocar'], ['Do princípio ao fim', 5, 'Sem parar']],
  guitarra: [['Aquecer', 5, 'Cordas soltas com p–i–m–a, devagar, mão solta'], ['Mão direita', 8, 'Arpejos num só acorde, os quatro dedos com o mesmo volume'], ['Mão esquerda', 7, 'Escala numa posição, dedos junto ao traste'], ['Peça', 20, 'Só os compassos difíceis, três vezes certos antes de acelerar'], ['Do princípio ao fim', 5, 'Sem parar, mesmo com erros']],
  violoncelo: [['Aquecer', 5, 'Cordas soltas, arco inteiro, peso do braço'], ['Mão esquerda', 10, 'Escala em 1.ª posição, afinar com o bordão'], ['Arco', 8, 'Détaché e mudanças de corda'], ['Peça', 17, 'Frases curtas, cantar antes de tocar'], ['Do princípio ao fim', 5, 'Sem parar']],
  acordeao: [['Fole', 5, 'Uma nota longa a abrir e a fechar, som sempre igual'], ['Mão direita', 10, 'Escala ou padrão de botões, sem olhar'], ['Mão esquerda', 8, 'Baixo e acorde, curto e regular'], ['Peça', 17, 'Mãos separadas, depois juntas'], ['Do princípio ao fim', 5, 'Sem parar']],
  outro: [['Aquecer', 5, 'Lento e solto'], ['Técnica', 10, 'Um só problema'], ['Peça', 20, 'Os compassos difíceis primeiro'], ['Do princípio ao fim', 5, 'Sem parar']]
};
/* vocalizos: graus da escala em semitons a partir da tónica, com durações em tempos */
M.vocalizos = [
  {id: 'sirene', nome: 'Sirene', silaba: 'vrr… ou ng', n: [0, 7, 0], d: [2, 2, 2], bpm: 60, como: 'Deslizar de baixo para cima e voltar, sem degraus. Lábios a vibrar.'},
  {id: 'cinco', nome: 'Cinco notas', silaba: 'mi-é-á-ó-ú', n: [0, 2, 4, 5, 7, 5, 4, 2, 0], d: [1, 1, 1, 1, 1, 1, 1, 1, 2], bpm: 132, como: 'Legato, mesma cor em todas as vogais.'},
  {id: 'arpejo', nome: 'Arpejo', silaba: 'já-há-há', n: [0, 4, 7, 12, 7, 4, 0], d: [1, 1, 1, 2, 1, 1, 2], bpm: 116, como: 'Pensar para baixo quando a voz sobe.'},
  {id: 'staccato', nome: 'Staccato', silaba: 'ha ha ha', n: [0, 4, 7, 4, 0], d: [1, 1, 1, 1, 2], bpm: 132, como: 'Um impulso da barriga em cada nota.'},
  {id: 'nona', nome: 'Escala até à nona', silaba: 'nó', n: [0, 2, 4, 5, 7, 9, 11, 12, 14, 12, 11, 9, 7, 5, 4, 2, 0], d: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 3], bpm: 220, como: 'Uma só respiração. Se não chegar, acelera; não empurres.'},
  {id: 'melisma', nome: 'Agilidade para o Kyrie', silaba: 'á', n: [0, 2, 4, 2, 4, 5, 7, 5, 7, 9, 7, 5, 4, 5, 2, 4, 0], d: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 3], bpm: 240, como: 'Leve, a pensar em grupos de quatro. Começa a metade da velocidade.'}
];
M.vozes = {baixo: ['Baixo', 40, 60], baritono: ['Barítono', 43, 64], tenor: ['Tenor', 47, 67], contralto: ['Contralto', 53, 72], soprano: ['Soprano', 58, 79]};
/* Requiem de Mozart, K. 626, na versão completada por Süssmayr */
M.requiem = [
  ['Introitus: Requiem æternam', 'Adagio, ré menor', 'coro e soprano solo', [['Requiem æternam dona eis, Domine', 'Dai-lhes, Senhor, o descanso eterno'], ['et lux perpetua luceat eis', 'e que a luz perpétua os ilumine'], ['exaudi orationem meam', 'ouvi a minha oração']], 'Entradas em imitação: contar os compassos e não esperar pelo naipe ao lado.'],
  ['Kyrie', 'Allegro, ré menor', 'coro', [['Kyrie eleison', 'Senhor, tende piedade'], ['Christe eleison', 'Cristo, tende piedade']], 'Fuga dupla. Os melismas do «Christe» pedem trabalho lento, em grupos de quatro.'],
  ['Dies iræ', 'Allegro assai, ré menor', 'coro', [['Dies iræ, dies illa', 'Dia de ira, aquele dia'], ['solvet sæclum in favilla', 'que reduzirá o mundo a cinzas'], ['quantus tremor est futurus', 'quanto terror haverá']], 'Consoantes antes do tempo. A energia vem do texto, não do volume.'],
  ['Tuba mirum', 'Andante, si bemol maior', 'solistas', [['Tuba mirum spargens sonum', 'A trombeta, espalhando um som admirável']], 'O coro não canta: seguir a partitura e respirar.'],
  ['Rex tremendæ', 'Grave, sol menor', 'coro', [['Rex tremendæ majestatis', 'Rei de tremenda majestade'], ['salva me, fons pietatis', 'salvai-me, fonte de piedade']], 'Ritmo pontuado bem curto; o «salva me» é um sussurro com apoio.'],
  ['Recordare', 'fá maior', 'solistas', [['Recordare, Jesu pie', 'Recordai-vos, piedoso Jesus']], 'O coro não canta.'],
  ['Confutatis', 'Andante, lá menor', 'coro', [['Confutatis maledictis, flammis acribus addictis', 'Condenados os malditos, entregues às chamas'], ['voca me cum benedictis', 'chamai-me com os benditos'], ['oro supplex et acclinis', 'rezo, suplicante e prostrado']], 'As modulações do «Oro supplex» descem: ouvir o baixo para não desafinar.'],
  ['Lacrimosa', 'Larghetto, ré menor, 12/8', 'coro', [['Lacrimosa dies illa', 'Dia de lágrimas, aquele'], ['qua resurget ex favilla', 'em que ressurgirá das cinzas'], ['dona eis requiem. Amen', 'dai-lhes o descanso. Ámen']], 'Grande crescendo cromático em «judicandus homo reus»: guardar ar.'],
  ['Domine Jesu', 'Andante con moto, sol menor', 'coro e solistas', [['Domine Jesu Christe, rex gloriæ', 'Senhor Jesus Cristo, rei da glória'], ['quam olim Abrahæ promisisti', 'que outrora prometestes a Abraão']], 'A fuga «Quam olim» é rápida: decorar o texto a falar, em ritmo.'],
  ['Hostias', 'Andante, mi bemol maior', 'coro', [['Hostias et preces tibi, Domine, laudis offerimus', 'Sacrifícios e preces vos oferecemos, Senhor, em louvor']], 'Homofónico: cantar como uma só voz. Volta a fuga «Quam olim».'],
  ['Sanctus', 'Adagio, ré maior', 'coro', [['Sanctus, Dominus Deus Sabaoth', 'Santo, Senhor Deus dos Exércitos'], ['pleni sunt cæli et terra gloria tua', 'os céus e a terra estão cheios da vossa glória'], ['Hosanna in excelsis', 'Hossana nas alturas']], 'Hosanna leve, quase a dançar.'],
  ['Benedictus', 'Andante, si bemol maior', 'solistas, coro no fim', [['Benedictus qui venit in nomine Domini', 'Bendito o que vem em nome do Senhor']], 'O coro só entra no Hosanna: levantar a tempo.'],
  ['Agnus Dei', 'Larghetto, ré menor', 'coro', [['Agnus Dei, qui tollis peccata mundi', 'Cordeiro de Deus, que tirais o pecado do mundo'], ['dona eis requiem sempiternam', 'dai-lhes o descanso eterno']], 'Os pianos súbitos do «dona eis requiem» são o que o público recorda.'],
  ['Communio: Lux æterna', 'Adagio e Allegro', 'coro e soprano solo', [['Lux æterna luceat eis, Domine', 'Que a luz eterna os ilumine, Senhor'], ['cum sanctis tuis in æternum', 'com os vossos santos, para sempre']], 'É a música do Introitus e do Kyrie com outro texto: estuda-se em metade do tempo.']
].map(([n, and, quem, txt, dica], i) => ({id: 'req' + (i + 1), n: i + 1, nome: n, and, quem, txt, dica}));
M.latim = ['c antes de e, i, æ, œ lê-se «tch»: cælis → tchélis', 'g antes de e e i lê-se «dj»: genitor → djénitor', 'ti seguido de vogal lê-se «tsi»: gratia → grátsia', 'h não se lê, excepto em mihi e nihil: «miki», «nikil»', 'æ e œ lêem-se «é» aberto', 'r sempre vibrante, nunca à francesa', 'u é sempre «u»: requiem → rékuiem'];
M.indice.push(...M.requiem.map(r => ({t: `Requiem: ${r.nome}`, s: r.and, h: `#coro-repertorio-${r.id}`, m: 'coro'})), ...M.vocalizos.map(v => ({t: `Vocalizo: ${v.nome}`, s: v.silaba, h: `#coro-vocalizos-${v.id}`, m: 'coro'})), {t: 'Metrónomo', s: 'E bordão para afinar', h: '#instrumentos-metro', m: 'instrumentos'});
})();
