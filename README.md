# Mundos

Um painel de controlo pessoal: uma fachada de janelas, cada janela um mundo (agenda, corpo,
desporto, música, línguas, estudo, casa), e uma porta que mostra o que vem a seguir no dia.
Página única, sem framework, sem servidor.

## Três maneiras de o usar

**1. Um ficheiro, no teu computador.** Abre `Mundos.html` com dois cliques. Guarda tudo nesse
browser, nesse aparelho. Não precisa de internet nem de conta.

**2. O teu site, com a tua conta Google.** Publicado no GitHub Pages, cada pessoa entra com a
conta dela e os mundos dela ficam numa pasta escondida da Drive dela
(`appDataFolder`): uma pasta que só esta aplicação consegue ler, que não aparece na Drive e que
ninguém mais vê — nem quem publicou o site. É o que faz os mundos seguirem do computador para o
telemóvel.

**3. Dentro do Claude**, como artefacto, onde ganha os conectores (Google Agenda, Gmail, Drive,
artigos) e a IA dentro da página.

## Publicar a tua cópia (uns dez minutos)

1. Faz um *fork* deste repositório para a tua conta.
2. **Settings → Pages →** origem: a tua ramificação principal, pasta `/ (root)`. Ao fim de um
   minuto o site está em `https://<a-tua-conta>.github.io/mundos/`.
3. Vai a <https://console.cloud.google.com/>, cria um projecto e, em **APIs e serviços →
   Credenciais**, cria um **ID de cliente OAuth** do tipo *Aplicação Web*. Em **Origens
   JavaScript autorizadas** põe só o domínio, sem caminho nem barra no fim —
   `https://<a-tua-conta>.github.io`, e não o endereço completo do site. Uma origem é o
   protocolo mais o domínio; com `/mundos/` ao fim, a Google recusa.
4. No ecrã de consentimento, escolhe **Externo**, preenche nome e email, e acrescenta os
   âmbitos `drive.appdata`, `drive.file` e `userinfo.email`. São todos dos que a Google
   classifica como não sensíveis: o ecrã de «aplicação não verificada» e o tecto de 100
   pessoas são para os âmbitos sensíveis e restritos, por isso não deves dar com eles. Passa a
   aplicação de *Teste* para *Em produção* quando a quiseres dar a outras pessoas.
5. Em **APIs e serviços → Biblioteca**, activa a **Google Drive API**.
6. Edita `js/config.js` e põe o identificador do passo 3 entre as aspas. Mais nada muda.

Para também lerem o calendário, acrescenta o âmbito `calendar.readonly` e activa a
**Google Calendar API**. Para o Gmail, conta que a Google exige verificação com auditoria de
segurança paga para ires além de um grupo pequeno — num *fork* teu, só para ti, não precisas.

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
  ou, com o site instalado no Android, pelo menu *Partilhar*. Com conta Google, *Levar para os
  outros aparelhos* põe-nas numa pasta «Mundos, partituras» da tua Drive.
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

## Brief da manhã

O brief traz coisas pessoais, por isso nunca entra neste repositório. O site lê-o de `brief.json`,
num repositório **privado** teu, com uma chave do GitHub que só lê esse repositório. Liga-se em
*Definições → Brief da manhã*, em cada aparelho; a chave fica só no aparelho. O ficheiro tem
`dia`, `titulo`, `actos`, `atencao`, `resolvido`, `seccoes` e `gerado`, só em texto.
Os anteriores ficam em `briefs/AAAA-MM-DD.json` e abrem na mesma janela: setas, calendário ou procura.

## Espectáculos e listas

Um **espectáculo**, em Instrumentos ou em Voz e coro, é uma lista ordenada que aponta para as tuas
partituras: cada uma existe uma vez só e pode estar em vários. Em cada entrada escolhes as páginas
(ou uma peça do índice do livro), o tom e uma nota, só para aquele espectáculo. No leitor passas de
uma peça para a seguinte, com o dedo, o teclado ou um pedal. *Levar para o palco* guarda tudo no
aparelho e avisa do que faltar, e um compromisso da agenda, ou a série toda, pode abrir o
espectáculo certo. Nos filmes, nos livros e na música para ouvir, o mesmo chama-se **listas**.
O código está em `js/dossiers.js`; outro mundo ganha dossiers com uma linha em `MUNDO`.

## Pauta e sons

Em Instrumentos, a **Pauta** toca e mostra os dedos nos seis instrumentos: peças, exercícios,
escalas, arpejos, acordes e todas as notas, uma a uma. As dedilhações são calculadas em
`js/dedos.js`; podes escolher outra em cada nota. O som é o do próprio instrumento, e troca-se em
cada página (dez timbres), tal como o lá de referência, de 415 a 446 Hz. Cada timbre
(`js/som-*.js`) só se descarrega quando se usa, e depois toca sem rede.

## Tempo

No painel, ao lado da hora, um cartão por cidade que se desliza com o dedo: temperatura em graus Celsius, índice UV e
qualidade do ar, cada uma com a luz da hora que lá é. Tocar num cartão abre as próximas horas, os
próximos dias e os poluentes. As cidades e o serviço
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

Nunca no repositório. O repositório tem só código, é público, e cada gravação seria uma
alteração registada para sempre. Os dados de cada pessoa ficam na conta dela: na Drive, se usar
a conta Google; no browser, se escolher «continuar sem conta». Quem publica o site não recebe,
não guarda e não consegue ler nada de ninguém — não há servidor pelo meio: o browser fala
directamente com a Google.

Nas Definições há **Guardar cópia** e **Repor de um ficheiro**, para levares tudo de uma
instalação para outra, e **Semana em .ics**, para pores os teus blocos em qualquer calendário.

## Créditos

As pautas são desenhadas pelo [abcjs](https://abcjs.net) 6.5.2 (licença MIT, © 2009-2024 Paul
Rosen e Gregory Dyke) — ver `js/abcjs_basic.LICENSE.txt`.

Os PDF são desenhados pelo [pdf.js](https://mozilla.github.io/pdf.js/) 4.10.38 (licença
Apache-2.0, © Mozilla Foundation) — ver `js/pdfjs.LICENSE.txt`.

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
