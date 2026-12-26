# Plano do Mundos

Faz uma fase de cada vez, publica na app e no site, e pára no fim de cada uma para eu
experimentar. Guarda este plano no repositório como PLANO.md e risca o que for ficando feito.

## Decisões

- Há um só código. A casa do Mundos vai ser o site do GitHub. A app do Claude continua a
  funcionar até lá: não apagues nada dela nem mexas em estado/brief.
- O site abre sempre sem login. Contas e serviços são opcionais. Ainda não vou criar o ID da
  Google: fica para a fase 2.
- No repositório, que é público, entra só código: nenhum ficheiro meu.

## Fase 0. Guitarra, um dos meus instrumentos principais

- ~~Põe os seis instrumentos sempre à vista no topo de Instrumentos, em todos os separadores,
  com a guitarra em primeiro. Hoje escolhem-se num menu pequeno, e o mundo abre em Partituras,
  onde ela não aparece.~~
- ~~Em Partituras, mostra os seis mesmo sem ficheiros meus. Na guitarra, propõe as 405 peças da
  Mutopia e a procura no IMSLP.~~
- ~~Compara com o site original do ChatGPT (está nas Ligações) e diz-me se falta alguma coisa da
  guitarra. Aqui há 11 aulas e 8 graus.~~

## Antes da fase 1: sons e Pauta

- ~~Vários sons para afinar e para tocar os exercícios. Por omissão, o do instrumento da página.~~
- ~~A pauta que toca e mostra os dedos em qualquer instrumento, com as posições de todas as notas,
  escalas, arpejos e acordes.~~

## Fase 1. Dossiers: um só mecanismo para todos os mundos

- ~~Cada coisa existe uma vez na biblioteca. Um dossier é uma lista ordenada que aponta para
  coisas. A mesma pode estar em vários, sem cópias, e tirá-la de um não a apaga.~~
- ~~Cada entrada pode ter páginas (de–até), tom e uma nota, só naquele dossier. Usa os índices dos
  livros que já fizeste, para juntar uma só peça de um livro.~~
- ~~Nas partituras usa o id da estante (E.id), igual em todos os aparelhos.~~
- ~~Instrumentos e Voz e coro: «Espectáculos». Criar, ordenar, duplicar, arquivar, e passar de uma
  peça para a seguinte sem sair do leitor.~~
- ~~«Levar para o palco»: E.guardaAqui em todas as peças, com aviso se faltar alguma.~~
- ~~Agenda: um compromisso ou uma série pode abrir um dossier.~~
- ~~Coro: troca o concerto único (cfg «concerto») e o Requiem fixo de dados-musica.js por
  espectáculos, sem perder o que já marquei.~~
- ~~Livros, filmes e música: o mesmo, com o nome «Listas».~~

## Depois da fase 1: brief da manhã no site

- ~~O site mostra o brief, lido de um repositório privado meu. Nada pessoal no repositório público.~~
- ~~Criar o repositório privado e a chave, e pôr a tarefa da manhã a escrever também lá.~~
- ~~Guardar os briefs anteriores, um ficheiro por dia, e vê-los de dia em dia, pelo calendário ou por palavras.~~

## Fase 2. Ligações (Definições → Ligações)

- ~~Cada pessoa decide quantos fornecedores liga e para quê: calendários, dados do Mundos,
  ficheiros por tipo, assistente. Em cada linha pode ter vários ligados e alternar o activo.
  Nos calendários ficam activos os que quiser, juntos; nos dados do Mundos só um de cada vez.~~
- ~~Primeiro tira o ecrã «Entrar com a conta Google» (M.nuvem.entrada), que aparece mal haja ID.~~
  Só depois me guias, passo a passo, a criar o ID: tipo Externo, em produção.
- ~~Pede cada autorização só quando a pessoa liga essa coisa.~~
- ~~Drive principal, uma: guarda o plano, os mundos, os registos e a ficha de cada coisa. Este
  aparelho por omissão, ou Google Drive. Ao mudar, copia tudo.~~
- ~~Drives de conteúdos, várias: guardam os ficheiros. Uma por omissão, e cada tipo pode ter a
  sua: artigos, partituras, livros, filmes, música. Mudar só conta para ficheiros novos. Os
  filmes só têm ficha e abrem no Plex ou no Jellyfin.~~
- ~~Calendários, vários, com várias contas Google na mesma agenda, sem repetir compromissos.
  Escreve só no calendário escolhido.~~
- ~~Chaves, senhas e tokens ficam só no aparelho, fora do prefixo «mundos1:», para não irem na
  cópia de segurança.~~
- No fim, passa os meus dados e partituras da app para o site. (Os dados estão prontos a trazer, num
  botão em Ligações. As partituras levam-se da pasta do computador depois de escolhida a drive.)

- ~~Cada lista pode ter a sua casa: Google Drive, Nextcloud ou GitHub. O Google Drive é a escolha de partida, para tudo.~~
  O OneDrive fica para depois.
- ~~Um ecrã só para escolher o serviço de cada coisa, como o do Firefox para o assistente: dados, agenda,
  assistente, ficheiros, listas. Abre-se também na página inicial e ao fundo de cada mundo.~~

## Fase 3. Assistente e investigação

- ~~Assistentes: vários ligados, um principal. Gemini, OpenAI e Claude com chave própria,
  OpenRouter com login PKCE, Ollama local.~~
- ~~Um artigo pode estar em vários projectos. Zotero só de leitura, com chave de API, e cada
  projecto ligado a uma ou mais colecções.~~
- ~~Procura de artigos no site pelo Europe PMC, sem login.~~
- ~~«Como chegar» nos compromissos com local, por Maps URL.~~

## Fase 4. Mais tarde

- ~~Nextcloud, quando o NAS estiver pronto (precisa da app WebAppPassword).~~
- ~~Calendário do Outlook/Hotmail por Microsoft Graph, com Calendars.Read.~~
- ~~Escrever na partitura: lápis, marcador e texto, à parte do PDF.~~
- ~~Abrir e tocar MusicXML e Guitar Pro com o alphaTab. Sem editor: isso fica no MuseScore.~~

- ~~Mundo Casa: tarefas que se repetem, contas, arranjos e garantias.~~
- ~~Várias listas por tipo, e de qualquer coisa. Cada uma pode ter o seu ficheiro e partilhar-se com outras pessoas.~~
- ~~Procurar filmes e livros pelo nome, com capa, e juntar com um toque. Sem chaves.~~
- ~~Sugestões de filmes, séries e livros com mais procura, e parecidos com os que já tenho.~~

Feito quer dizer que está no site e passou nas provas com serviços a fingir. Google, Outlook, Nextcloud,
Zotero e os assistentes ainda não foram experimentados com contas verdadeiras.

## No código

Cada fornecedor é uma peça com as mesmas funções, por uso: `agenda`, `dados`, `ficheiros`, `ia` e
`artigos`. Estão em js/f-*.js e registam-se com M.lig.fornecedor (js/ligacoes.js). A casa dos dados
está em js/casa.js, as drives por tipo em js/drives.js, e a página em js/m-ligacoes.js.
