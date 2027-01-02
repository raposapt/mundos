# Mundos

Um painel de controlo pessoal: uma fachada de janelas, cada janela um mundo (agenda, corpo,
desporto, música, línguas, estudo, casa, roupa), e uma porta que mostra o que vem a seguir no dia.
Página única, sem framework, sem servidor.

## Três maneiras de o usar

**1. Um ficheiro, no teu computador.** Abre `Mundos.html` com dois cliques. Guarda tudo nesse
browser, nesse aparelho. Não precisa de internet nem de conta.

**2. O teu site.** Publicado no GitHub Pages, abre sem login e guarda tudo no aparelho. Quem quiser
liga serviços em *Definições → Ligações*, cada um à sua escolha e tantos quantos quiser (ver em baixo).

**3. Dentro do Claude**, como artefacto, onde ganha os conectores (Google Agenda, Gmail, Drive,
artigos) e a IA dentro da página.

## Publicar a tua cópia (uns dez minutos)

1. Faz um *fork* deste repositório para a tua conta.
2. **Settings → Pages →** origem: a tua ramificação principal, pasta `/ (root)`. Ao fim de um
   minuto o site está em `https://<a-tua-conta>.github.io/mundos/`.
3. Está pronto a usar. Para ligar a Google, abre *Definições → Ligações* no teu site: os passos para
   criar o identificador estão lá, com os endereços já escritos para copiar. É do tipo **Externo**,
   **em produção**. Podes colá-lo em cada aparelho ou pô-lo em `js/config.js`, que serve para todos.

## Ligações

Tudo é opcional, e cada autorização só se pede quando se liga essa coisa.

| Para quê | Serviços | Quantos |
|---|---|---|
| Calendários | Google (várias contas), Outlook e Hotmail (só ler), Nextcloud | todos juntos na mesma agenda, sem repetir compromissos |
| Vendas da Vinted e da OLX | Gmail, Outlook e Hotmail (ler; arquivar, se quiseres) | o e-mail de cada loja |
| Dados do Mundos | este aparelho, Google Drive (pasta escondida), Nextcloud, um repositório privado do GitHub | um por omissão, e outro para cada lista que quiseres (filmes, leitura, música, roupa, investigação, cozinha, casa) |
| Ficheiros | Google Drive, Nextcloud | uma drive por tipo: partituras, música, artigos, livros |
| Assistente | Gemini, OpenAI, Claude (com chave), OpenRouter (com login), Ollama | vários, um principal |
| Artigos | Europe PMC, sem conta; Zotero, só de leitura | cada projecto com as suas colecções |

- As chaves, senhas e tokens ficam **só no aparelho**, fora da cópia de segurança e da casa dos dados.
- A Google não dá chaves duradouras a um site sem servidor: a autorização renova-se sozinha enquanto a
  conta estiver aberta no browser, e às vezes pede um toque.
- O Nextcloud precisa da aplicação **WebAppPassword**, com o endereço do teu site autorizado.
- O Outlook precisa de um registo no Microsoft Entra, que pede um directório do Azure.
- O Ollama precisa de `OLLAMA_ORIGINS` com o endereço do teu site.
- A agenda da página inicial mostra só o **dia**, em blocos, com os dois dias seguintes por baixo no computador (`js/porta.js`). Recolhe-se para uma tira ao lado, e os mundos ficam com o espaço. *Calendário* abre um
  painel largo por cima da página; minimiza-se no botão, com Esc, tocando fora, puxando a barra para baixo ou com o «voltar» do browser.
- As animações estão em `js/magia.js` e `css/magia.css`. Quem pede menos movimento no aparelho não as vê.
- O calendário abre-se pelo ícone do cimo ou pela agenda da página inicial: por **semana**, **mês** ou **ano**. As setas do
  teclado andam para trás e para a frente, S, M e A mudam de vista e H volta a hoje. A rotina do plano semanal pode
  esconder-se, e um toque num dia mostra-o por inteiro. No mês, cada dia traz tudo o que tem e desliza por dentro. No mês e no
  ano as cores são os tipos (o mundo de cada coisa ou, sem mundo, o calendário), com legenda; tocar num tipo mostra só esse. O
  tipo de um compromisso muda-se ao abri-lo. O código está em `js/calendario.js`.
- O serviço de cada coisa escolhe-se sempre no mesmo ecrã: em *Os teus serviços*, na página inicial, ou ao
  fundo de cada mundo. Pode mudar-se quando se quiser, e o que já lá estava vai junto.
- As assinaturas do ChatGPT, do Claude e do Gemini não respondem dentro de outros sites. Pode escolher-se uma
  delas (ou o HuggingChat, ou o Mistral) como assistente: a pergunta abre na conta da pessoa, já escrita ou
  copiada. O que o Mundos faz sozinho, como escolher a roupa, precisa de um assistente que responda aqui.

A casa dos dados guarda fatias em JSON, e cada registo traz a hora em que mudou: ganha o mais recente e,
se dois aparelhos mexeram na mesma coisa sem se verem, juntam-se os dois. Cada lista tem a sua fatia. Ao mudá-la de
sítio, vai para o novo tudo o que há no aparelho, junta-se ao que lá houver, e no antigo fica uma cópia que deixa de mudar.
A escolha de cada lista acompanha-te; num aparelho novo só tens de entrar na conta.

## Falar com o Mundos

O ponto no canto de baixo abre uma conversa por voz: diz o que há na agenda e por fazer, aponta tarefas, marca como feito, junta
compras, filmes e livros, e abre páginas. Não apaga nada, e cada coisa que faz pode desfazer-se ali mesmo. Também se pode escrever.

- **Em directo**, com o Gemini Live (`gemini-4-live`) e a chave do Gemini de cada um. Pode-se interromper a meio. Tem escalão gratuito, em que a
  Google pode usar a conversa para melhorar os produtos dela; com facturação, paga-se ao minuto. O som vai do browser directamente para a Google.
- **À vez**, com qualquer assistente que responda aqui. O browser passa a voz a texto e lê a resposta. Dentro do Claude é assim, com o Claude.

O microfone só liga com um toque e desliga-se ao fim de um minuto sem ninguém falar. O que foi dito não fica guardado. A OpenAI pede um servidor
para a voz em directo e não tem interface para o Dot, por isso não estão aqui. O código está em `js/directo.js`; as ferramentas são a lista `FER`.

## Partituras

O separador **Partituras**, em Instrumentos e em Voz e coro, abre PDF, gravações e imagens
dentro da própria página, com o cabeçalho do Mundos sempre à vista: vira páginas com o teclado,
com um pedal ou com o dedo, corta as margens brancas, lembra-se da página onde ficaste, tem
metrónomo, e toca as gravações da mesma pasta mais devagar e em repetição A–B. Os livros têm
índice, e podes juntar-lhe páginas.

Nos Instrumentos, os seis (guitarra, piano, violino, violoncelo, flauta e acordeão) estão sempre
à vista no topo, em todos os separadores, e a escolha vale para todos. Cada um mostra o que há
livre para ele mesmo sem ficheiros teus: a Mutopia por compositor, com estudos por onde começar na
guitarra, e o IMSLP.

Escreve-se uma vez na caixa de procura e aparece o que há em cada sítio, para escolheres onde
abrir:

- **As tuas.** No Chrome ou no Edge do computador, *Ligar a pasta do computador* lê uma pasta
  tua sem copiar nada. Em qualquer aparelho, junta ficheiros com o botão, largando-os na página,
  ou, com o site instalado no Android, pelo menu *Partilhar*. *Levar para os outros aparelhos*
  põe-nas na drive que escolheres em Ligações.
- **Mutopia.** A procura inclui o índice do [Mutopia Project](https://www.mutopiaproject.org/),
  com cerca de 2100 peças em domínio público ou Creative Commons, que abrem logo no leitor. A
  licença e quem fez a edição aparecem no fundo de cada uma.
- **IMSLP.** As obras e as edições aparecem na própria página, pedidas à interface pública do
  IMSLP (`api.php`) numa moldura isolada, sem acesso ao que está guardado aqui. O PDF descarrega-se
  na página do IMSLP, com os avisos deles, e depois junta-se às tuas.
- **FluteTunes, MuseScore e outros.** Abrem à parte. As condições de uso da FluteTunes não deixam
  mostrá-la dentro de outro site.

Este repositório não tem partituras nenhumas, nem deve ter. As de cada pessoa ficam na pasta,
no aparelho ou na Drive dela.

**Escrever na folha.** O lápis no cimo do leitor abre lápis, marcador, texto e borracha. O PDF não muda:
o que escreves guarda-se à parte, página a página, e segue para os outros aparelhos com os teus dados.

**MusicXML e Guitar Pro** (`.musicxml`, `.mxl`, `.gp`, `.gp3` a `.gp5`, `.gpx`) abrem com som, cursor,
velocidade, repetição e tablatura. Para escrever música usa o MuseScore e exporta de lá.

## Brief da manhã

O brief traz coisas pessoais, por isso nunca entra neste repositório. O site lê-o de `brief.json`,
num repositório **privado** teu, com uma chave do GitHub que só lê esse repositório. Liga-se em
*Definições → Ligações → Brief da manhã*, em cada aparelho; a chave fica só no aparelho. O ficheiro tem
`dia`, `titulo`, `actos`, `atencao`, `resolvido`, `seccoes` e `gerado`, só em texto.
Os anteriores ficam em `briefs/AAAA-MM-DD.json` e abrem na mesma janela: setas, calendário ou procura.

## Listas

O ícone das listas, no topo, junta todas: de filmes, de livros, de música e do que quiseres. *Nova lista* pede o nome e
onde fica. Uma lista pode ter um ficheiro só dela na Google Drive, no Nextcloud ou no GitHub, e só assim se partilha:
quem dá acesso é o serviço, e o convite diz ao Mundos da outra pessoa onde está o ficheiro. As mudanças juntam-se
entrada a entrada. O ficheiro não leva o que já viste ou leste, nem as outras listas.

- **Google Drive:** convida-se pelo e-mail, dentro do Mundos. Precisa do ID de cliente, da Google Drive API e da Google
  Picker API activadas. Quem recebe escolhe o ficheiro uma vez, numa janela da Google.
- **Nextcloud:** partilha-se na página do Nextcloud, com contas da mesma nuvem.
- **GitHub:** um repositório privado para cada lista. Quem recebe precisa de uma chave clássica com «repo».

A procura com capas usa a Wikidata e a Wikipédia para filmes e séries e a Open Library para livros, sem chaves. O código
está em `js/listas.js`, `js/partilha.js` e `js/catalogo.js`.

## Sugestões

*Cinema → Sugestões* e *Leitura → Sugestões* mostram o que está com mais procura, para juntar com um toque. Sem chaves: os
filmes e as séries são os artigos mais lidos da Wikipédia inglesa na véspera, com o nome em português da Wikidata; os livros são os
mais procurados da semana na Open Library que têm edição em português. A lista é igual para toda a gente e renova-se uma vez
por dia, no browser de cada um. *Por gostares de…* traz outros do mesmo realizador ou autor, e *Escolhidos para ti* pergunta
ao assistente. O IMDb, o Rotten Tomatoes e a Wook não têm uma interface aberta sem chave: há ligação para o JustWatch e para
a Wook. Dentro do Claude, é ele que procura na Web, no máximo uma vez por semana. O código está em `js/sugestoes.js`.

## Espectáculos e listas

Um **espectáculo**, em Instrumentos ou em Voz e coro, é uma lista ordenada que aponta para as tuas
partituras: cada uma existe uma vez só e pode estar em vários. Em cada entrada escolhes as páginas
(ou uma peça do índice do livro), o tom e uma nota, só para aquele espectáculo. No leitor passas de
uma peça para a seguinte, com o dedo, o teclado ou um pedal. *Levar para o palco* guarda tudo no
aparelho e avisa do que faltar, e um compromisso da agenda, ou a série toda, pode abrir o
espectáculo certo. Nos filmes, nos livros e na música para ouvir, o mesmo chama-se **listas**.
O código está em `js/dossiers.js`; outro mundo ganha dossiers com uma linha em `MUNDO`.

## Roupa

*Inventário* (`js/m-inventario.js`) conta as peças por tipo, cor e tempo, soma o que custaram e o que valem, diz o que vender
ou largar e o que falta, e mostra o custo por cada vez que se vestiu. Tocar no nome de uma peça abre a ficha. O inventário traz-se
e leva-se em CSV; trazer a mesma folha outra vez actualiza as peças, sem as repetir. Cada peça pode ter uma miniatura (até 200 px),
que se junta na ficha ou vem na coluna `miniatura` da folha, como `data:image/jpeg;base64,…`. As peças ficam nos dados da pessoa, nunca
neste repositório.

No site, o *Guarda-roupa* tem um **+** e um botão da câmara (`js/fotos-roupa.js`) que mandam fotografias para um programa no NAS de casa
(`POST http://<NAS>:30815/foto`, com o cabeçalho `X-Mundos`), que lhes dá o nome e as arruma. O endereço do NAS fica só no aparelho.
Como o site é https e o NAS não, precisa de um browser com acesso à rede local (Chrome 142 ou mais recente), que pede licença da
primeira vez; nos outros há uma ligação para a página do próprio NAS. Com o endereço posto, as imagens que chegam pelo «Partilhar»
do telemóvel também podem ir para lá. As dúvidas que o Gemini tiver sobre cada peça aparecem no mesmo cartão (`GET /estado`) e respondem-se
a escrever ou a falar com o ponto, que ganha três ferramentas para isso; a resposta vai para o NAS (`POST /resposta`), que corrige a ficha.

O uso regista-se de três maneiras (`js/roupa-uso.js`): *Vou vestir isto* na sugestão do dia, *O que vesti hoje* (também para ontem), e o visto ao
lado de cada peça. Daí saem o custo por cada vez, com os arranjos, e a *Roupa parada* há 90, 180 ou 365 dias; sem uso registado, conta-se
desde o dia em que a peça entrou, e nos 90 e 180 dias o que está fora de época não conta. A *Lavandaria* junta o que está para lavar e em
arranjo, que não entra na sugestão do dia, e propõe lavar ao fim de umas tantas vezes, que se mudam em cada ficha. Em *Malas*, o
assistente ou a pessoa escolhem as peças para uma viagem e riscam-se à medida que entram; no regresso, passam para lavar. O assistente recebe as
peças, o destino, as datas e o que se escrever; a previsão só se usa se chegar a todos os dias da viagem.

Botões para a Vinted e a OLX, listas do que queres comprar e vender, e o teu guarda-roupa. Com pelo menos
três peças registadas, a cidade escolhida e um assistente ligado, o Mundos propõe um conjunto por dia, também
na página inicial. No site, a previsão vem dos serviços do cartão do tempo, que recebem só a cidade; o assistente
recebe as peças, o tempo e a agenda do dia. Dentro do Claude, a previsão vem de uma pesquisa na Web.

Em *Vender*, escreves o e-mail que usas em cada loja e liga-lo ali mesmo. O Mundos pode ler no Gmail, no Hotmail
e no Outlook os e-mails de venda e de envio da Vinted e da OLX (`js/vendas.js`). Uma
venda marca a peça como vendida, se só houver uma peça possível, e fica no cimo da agenda até seguir. O prazo é o do
e-mail; na Vinted, se não vier escrito, contam-se cinco dias úteis e diz-se que é calculado. Para as vendas o
correio só se lê, e ficam guardados apenas o nome da peça, a loja, as datas e o identificador do e-mail.

Quem recebe a publicidade destas lojas pode ligar as *Novidades das lojas*, que é uma opção à parte e pede outra
autorização. As que falam de taxas, descontos, portes, regras ou de uma peça da lista *Comprar* aparecem ali; as
outras são arquivadas. Só se arquiva o que é publicidade à vista: mensagens, compras, pagamentos e avisos da conta
nunca se mexem. Nada se apaga, e cada uma pode voltar à caixa de entrada. Destas fica guardado o assunto, 30 dias.

No site, o Gmail precisa da Gmail API activada no projecto da Google, e o Hotmail do registo no Microsoft Entra; a autorização abrange o correio todo, embora o
Mundos só peça os e-mails destas duas lojas.

## Casa

Quatro listas: **tarefas** que se repetem, cada uma com o seu ritmo; **contas**, com a data do próximo pagamento;
**arranjos** por fazer; e **garantias** do que se comprou. *Hoje* junta o que é para agora. Uma conta por débito
directo passa sozinha para a data seguinte. A lista de compras é a mesma da Cozinha. O código está em
`js/m-lar.js`, e cada linha é um registo `itens/lar-…`; `js/casa.js` é outra coisa, a casa dos dados.

## Organizar o dia

**Apontar**, no cimo de todas as páginas (tecla N, ou o atalho do ícone no telemóvel), recebe uma frase escrita ou ditada, como «ligar ao canalizador sexta», e
mostra o mundo, o dia e a hora que percebeu, para corrigir antes de guardar. Percebe-se no próprio aparelho, sem assistente; o ditado é o do browser. O que é da Casa fica nas
listas da Casa, o que tem hora vai para a agenda, e «comprar…» vai para a lista de compras. O calendário externo não muda.

**Por fazer**, ao lado da agenda, junta as tarefas e contas da Casa, o que foi apontado nos outros mundos, as prioridades da semana e o próximo passo de cada
projecto. O relógio de cada linha **encaixa-a no tempo livre**: diz-se quanto demora e aparecem espaços vagos das duas semanas seguintes, entre as 8:30 e as 22:00 (telefonemas, das 9 às 19).

**Revisão da semana** (`#revisao`) aparece ao domingo e à segunda: o que ficou feito, o que passa e até três prioridades. **Modo foco** (`#foco`) é um temporizador ligado a uma
tarefa ou a um bloco; o tempo medido, e os blocos dados por feitos, vêem-se ao lado do planeado, mundo a mundo. O código está em `js/tarefas.js` e `js/foco.js`; outras partes
do Mundos criam tarefas com `M.captura.junta({nome, mundo, dia, hora, min})`.

## Filmes, livros, cozinha e vídeo

Nas **séries** guardas a temporada e o episódio, e nos filmes a meio o minuto; o que estás a ver aparece em
*Cinema → Hoje*. Os **livros** por ler juntam-se por prioridade. Um jantar marcado como **marmita** no menu da semana
abre com as doses a dobrar e aparece como almoço do dia seguinte. Em cada técnica de ténis, jiu-jitsu e dança podes
guardar **excertos de vídeo**: endereço, começo e duração. No site tocam na página (YouTube ou ficheiro); dentro do
Claude abrem no YouTube, já no ponto.

As ligações de cada mundo aceitam também `obsidian://open` e `zotero://select`, que abrem o programa no computador.

## Batidos

*Cozinha → Batidos* junta smoothies, milkshakes e batidos da época, com as quantidades para dois copos. O de hoje, também na
página inicial e em *Cozinha → Hoje*, é escolhido entre os que têm toda a fruta na época em Portugal; *Outro* passa ao seguinte. Os meses de cada
fruta estão em `M.epocas` e as receitas em `M.batidos`, em `js/dados-casa.js`. São datas aproximadas.

## Pauta e sons

Em Instrumentos, a **Pauta** toca e mostra os dedos nos seis instrumentos: peças, exercícios,
escalas, arpejos, acordes e todas as notas, uma a uma. As dedilhações são calculadas em
`js/dedos.js`; podes escolher outra em cada nota. O som é o do próprio instrumento, e troca-se em
cada página (dez timbres), tal como o lá de referência, de 415 a 446 Hz. Cada timbre
(`js/som-*.js`) só se descarrega quando se usa, e depois toca sem rede.

## Tempo

No cimo do painel, um só cartão de ponta a ponta: a aguarela do farol, com a luz e o céu da hora que lá é, e por cima
dela a hora, a data, o tempo de agora, as horas, hoje e os 6 dias seguintes (céu, máxima a laranja ou bordeaux, mínima a azul e UV máximo) e o ar de
hoje, com as partículas e a cor do nível de cada um no índice europeu. As horas ficam sempre no cimo e vêem-se de 3 em 3, menos de cada vez se houver pouca largura; as do meio abrem-se com o rato em cima, um toque ou o teclado, e
anda-se nelas com a roda, a arrastar ou com o dedo. Fora das horas, desliza-se de cidade em cidade, e um toque abre as
próximas 24 horas e o resto do pormenor. Dentro do Claude a página não chega
aos serviços de tempo: há uma cidade só, e a previsão vem de uma pesquisa na Web, refeita no máximo de 6 em 6 horas.
No site, as cidades e o serviço
escolhem-se em *Editar*, dentro de cada cidade, ou nas Definições: Open-Meteo e MET Norway, sem
conta; OpenWeather, WeatherAPI.com e AccuWeather, com a chave de cada pessoa, que fica só no
aparelho dela. Os pedidos saem do browser de cada um: quem publica o site não faz pedidos por
ninguém. **Nunca ponhas uma chave tua no código.** Dados do [Open-Meteo](https://open-meteo.com/) e do
[MET Norway](https://api.met.no/) (CC BY 4.0; ar: CAMS).

## Instalar e usar sem rede

No telemóvel, no tablet e no computador, o site instala-se como aplicação (*Definições →
Instalar como aplicação*, ou o menu do browser). Depois da primeira visita abre sem rede, com
as partituras que tiveres guardado no aparelho.

## Onde ficam os dados

Nunca neste repositório, que tem só código e é público. Os dados de cada pessoa ficam no aparelho dela ou
na casa que ela escolher. Quem publica o site não recebe, não guarda e não consegue ler nada de ninguém:
não há servidor pelo meio, o browser fala directamente com cada serviço.

Nas Definições há **Guardar cópia** e **Repor de um ficheiro**, para levares tudo de uma
instalação para outra (repor junta o que falta, sem apagar nem repetir; também se pode pôr a cópia por cima), e **Semana em .ics**, para pores os teus blocos em qualquer calendário.

## Créditos

As pautas são desenhadas pelo [abcjs](https://abcjs.net) 6.5.2 (licença MIT, © 2009-2024 Paul
Rosen e Gregory Dyke) — ver `js/abcjs_basic.LICENSE.txt`.

Os PDF são desenhados pelo [pdf.js](https://mozilla.github.io/pdf.js/) 4.10.38 (licença
Apache-2.0, © Mozilla Foundation) — ver `js/pdfjs.LICENSE.txt`.

MusicXML e Guitar Pro são desenhados e tocados pelo [alphaTab](https://alphatab.net) 1.9.0 (MPL-2.0,
© Daniel Kuschny e colaboradores), com a letra Bravura (SIL OFL 1.1, © Steinberg) e os sons Sonivox
(Apache-2.0). Está em `libs/`, sem alterações, e o crédito que ele põe na folha tem de ficar à vista.

Os desenhos dos serviços vêm do [Simple Icons](https://simpleicons.org) (CC0); as marcas são de quem são.

Os artigos vêm do [Europe PMC](https://europepmc.org).

O índice de partituras em `js/dados-mutopia.js` foi feito a partir dos cabeçalhos dos ficheiros
do Mutopia Project; cada peça tem a sua licença, indicada no leitor.

Os sons dos instrumentos são gravações reduzidas e convertidas para `js/som-*.js`:

- guitarra (nylon) e violoncelo: Freesound, de *quartertone* e *flcellogrl*, pela colecção
  [tonejs-instruments](https://github.com/nbrosowsky/tonejs-instruments), CC BY 3.0;
- guitarra de aço: University of Iowa Electronic Music Studios, pela mesma colecção;
- piano: Salamander Grand Piano, de Alexander Holm, CC BY 3.0;
- violino e flauta: VSCO 2 Community Edition, de Versilian Studios, CC0;
- acordeão, vozes e órgão: FluidR3 GM, de Frank Wen, por
  [midi-js-soundfonts](https://github.com/gleitz/midi-js-soundfonts).

A tabela de dedos da flauta foi conferida com o
[Woodwind Fingering Guide](https://www.wfg.woodwind.org/), de Timothy Reichard.
