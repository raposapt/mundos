/* dados-espacos.js — exemplos de espaços para cada divisão da casa. As imagens estão em imagens/casa.
   f fotografias [ficheiro, o que mostra, página de origem; sem página, é uma imagem criada por IA]
   corpo, mente, uso, muda: o que faz a divisão resultar · tapete: que fibra pôr no chão · passo: por onde começar */
(() => {
const N = 'https://negativespace.co/';
window.M.espacos = [
  {id: 'entrada', nome: 'Entrada', ideia: 'Pousar tudo, descalçar e já estar em casa.',
    f: [['entrada', 'Banco estreito com sapatos por baixo, cabides de madeira e uma passadeira']],
    corpo: 'Banco para te sentares a descalçar. Os sapatos ficam aqui, e o pó da rua também.', mente: 'Um sítio certo para chaves, saco e casaco. Menos coisas à procura de manhã.',
    uso: 'Só o que sai e entra todos os dias. O resto dos casacos vai para o armário.', muda: 'Cabides a duas alturas e um banco que também serve à mesa.',
    tapete: 'Coco do lado de fora. Dentro, passadeira de lã de tecido plano ou de sisal, com antiderrapante de borracha natural.', passo: 'Põe um cabide para cada pessoa e tira daqui tudo o que não usaste esta semana.'},
  {id: 'sala', nome: 'Sala', ideia: 'Um centro livre, para conversar, tocar ou esticar as costas.',
    f: [['sala', 'Sala com tapete de lã, bancos leves, plantas e um só quadro forte'], ['sofa', 'Sofá pequeno junto à janela', N + 'couch-furniture-sofa/'], ['estante', 'Três objectos escolhidos e uma planta', N + 'plant-home-houseplant/']],
    corpo: 'Chão livre para te mexeres e luz do dia onde te sentas mais.', mente: 'Duas ou três luzes baixas ao serão, em vez de uma forte no tecto.',
    uso: 'Mostra poucas coisas de que gostas mesmo e fecha o resto em armários.', muda: 'Bancos leves em vez de uma mesa pesada: arrumam-se num minuto.',
    tapete: 'Lã, grande o bastante para os pés da frente do sofá ficarem em cima.', passo: 'Tira a mesa de centro durante uma semana e vê se faz falta.'},
  {id: 'quarto', nome: 'Quarto', ideia: 'Escuro, fresco, calado e quase vazio.',
    f: [['quarto', 'Cama de madeira, linho branco e um candeeiro pequeno', N + 'bedroom-lamp/']],
    corpo: 'Janela aberta uns minutos de manhã, roupa de cama de algodão ou linho, e escuro a sério à noite.', mente: 'Sem secretária à vista. O telemóvel carrega noutra divisão.',
    uso: 'Mesa de cabeceira com luz quente, livro e água. Mais nada.', muda: 'Cortina leve e outra opaca: a mesma janela serve de dia e de noite.',
    tapete: 'Lã sem tingir ou algodão lavável, dos dois lados da cama. Com alergia ao pó, só algodão que vá à máquina, ou nenhum.', passo: 'Tira do quarto tudo o que não é dormir, vestir ou ler.'},
  {id: 'cozinha', nome: 'Cozinha', ideia: 'O que usas todos os dias à mão, a bancada livre.',
    f: [['cozinha', 'Prateleira aberta com o que se usa e uma cor viva', N + 'kitchen-bread-pots-pans/']],
    corpo: 'Exaustor ligado sempre que há lume, e a fruta à vista.', mente: 'Bancada vazia à noite: de manhã começa-se do zero.',
    uso: 'O que é de cada tarefa, junto: facas ao pé da tábua, tachos ao pé do fogão.', muda: 'Um varão com ganchos muda de uso sem fazer furos novos.',
    tapete: 'Só se fizer falta em frente ao lava-loiça: algodão lavável, com antiderrapante.', passo: 'Escolhe os dez utensílios que usas mesmo e guarda os outros numa caixa durante um mês.'},
  {id: 'jantar', nome: 'Mesa', ideia: 'Uma mesa boa que serve para tudo.',
    f: [['jantar', 'Mesa de madeira antiga junto à janela', N + 'dining-room-interior/']],
    corpo: 'Junto à janela, para comer com luz do dia.', mente: 'Comer à mesa, sem ecrã. Uma luz baixa por cima junta as pessoas.',
    uso: 'Madeira maciça e usada aguenta riscos, e já largou há muito os cheiros do verniz.', muda: 'Come-se, trabalha-se e joga-se aqui, se houver um cesto para levantar tudo de uma vez.',
    tapete: 'Melhor sem tapete. Se quiseres, tecido plano, 60 cm maior do que a mesa de cada lado.', passo: 'Deixa a mesa vazia hoje, antes de te deitares.'},
  {id: 'banho', nome: 'Casa de banho', ideia: 'Seca depressa e limpa-se em cinco minutos.',
    f: [['banho', 'Duche sem degrau, azulejo verde e um banco de madeira']],
    corpo: 'Abrir a janela ou ligar o extractor depois do duche, contra o bolor. Duche sem degrau, se fizeres obras.', mente: 'Poucos frascos à vista, luz quente à noite.',
    uso: 'Toalhas penduradas e abertas, para secarem entre usos.', muda: 'Um banco de madeira serve para sentar, pousar a roupa e apoiar o pé.',
    tapete: 'Algodão, lavado todas as semanas e pendurado a secar. Lã e juta aqui não: ganham bolor.', passo: 'Deita fora o que passou do prazo e deixa à vista só o de todos os dias.'},
  {id: 'trabalho', nome: 'Trabalho', ideia: 'Um canto que se abre de manhã e se fecha ao fim do dia.',
    f: [['escritorio', 'Secretária clara junto a uma janela grande', N + 'home-office-interior-nobody/'], ['secretaria', 'Mesa de cavaletes, uma cadeira e uma parede vazia', N + 'minimal-desk-office-chair/']],
    corpo: 'Janela de lado, para o ecrã não ter reflexos. Ecrã à altura dos olhos e pés no chão.', mente: 'Longe para olhar: uma janela ou uma parede calma.',
    uso: 'Em cima da mesa, só o trabalho de agora.', muda: 'Mesa de cavaletes, que se desmonta quando a divisão é precisa para outra coisa.',
    tapete: 'Tecido plano, fino, para a cadeira andar bem.', passo: 'Ao acabar o dia, guarda o computador numa gaveta.'},
  {id: 'ler', nome: 'Canto de ler', ideia: 'Um sítio pequeno que só serve para parar.',
    f: [['ler', 'Livros e uma planta junto à janela', N + 'books-interior-home/']],
    corpo: 'Costas e braços apoiados, luz a vir de lado.', mente: 'Fora da passagem e sem tomada para o telemóvel.',
    uso: 'Cadeira, candeeiro, sítio para a chávena. Três coisas bastam.', muda: 'Uma cadeira leve segue o sol pela casa.',
    tapete: 'Uma pele de ovelha ou um tapete pequeno de lã chega para marcar o sítio.', passo: 'Leva uma cadeira para a melhor janela da casa e deixa lá um livro.'},
  {id: 'varanda', nome: 'Varanda', ideia: 'Um bocado de verde e de ar todos os dias.',
    f: [['varanda', 'Vasos de barro e trepadeiras numa prateleira', N + 'potted-plants-shelf/'], ['vista', 'Porta larga aberta para o verde', N + 'house-interior-design/'], ['suculentas', 'Suculentas em madeira aproveitada', N + 'house-plant-cactus/']],
    corpo: 'Luz do dia logo de manhã, mesmo que seja só o tempo do café.', mente: 'Cuidar de plantas dá um ritmo calmo aos dias.',
    uso: 'Ervas de cozinha perto da porta, e um regador que fique lá fora.', muda: 'Mesa e cadeiras de dobrar, e vasos com rodas.',
    tapete: 'Fibras naturais apodrecem à chuva. Se for coberta, sisal ou juta; se não, deixa o chão nu.', passo: 'Começa por três vasos: hortelã, alecrim e uma trepadeira.'}
];
/* que fibra escolher, da que convém mais à que convém menos */
M.fibras = [
  ['Lã', 'Sala, quarto e entrada', 'Dura décadas, isola e aspira-se bem. Procura sem tratamento antitraça e sem base colada.'],
  ['Algodão', 'Quarto, cozinha e casa de banho', 'Vai à máquina. É o melhor para quem tem alergia ao pó.'],
  ['Sisal e coco', 'Entrada e corredor', 'Aguentam muito, mas arranham os pés descalços e mancham com água.'],
  ['Juta', 'Sala e quarto secos', 'Macia e barata. Larga fibras e não gosta de humidade.'],
  ['Polipropileno, poliéster, base de PVC', 'Evitar em novo', 'Largam microfibras, e a base e a cola são de onde costumam vir os cheiros.']
];
})();
