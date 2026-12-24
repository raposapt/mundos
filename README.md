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
   âmbitos `drive.appdata` e `userinfo.email`. Enquanto a aplicação não for verificada pela
   Google, aparece um ecrã de aviso e há um tecto de 100 pessoas — para uso pessoal chega.
5. Em **APIs e serviços → Biblioteca**, activa a **Google Drive API**.
6. Edita `js/config.js` e põe o identificador do passo 3 entre as aspas. Mais nada muda.

Para também lerem o calendário, acrescenta o âmbito `calendar.readonly` e activa a
**Google Calendar API**. Para o Gmail, conta que a Google exige verificação com auditoria de
segurança paga para ires além de um grupo pequeno — num *fork* teu, só para ti, não precisas.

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
