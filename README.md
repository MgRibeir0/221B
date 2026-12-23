# 221B

![Tabuleiro do 221B: Londres vitoriana vista de cima, com os círculos de movimento desenhados nas ruas e os 15 locais da investigação](public/tabuleiro.webp)

*EN summary: 221B is a digital recreation of the Brazilian deduction board game Scotland Yard (Grow), built for playing in the same room. The TV is the public board, each phone is a private player sheet with clues and notes. A dependency-free TypeScript server runs on Bun or Node, including on a phone through Termux, and talks to the TV and phones over WebSocket on the local network. Playable prototype with one original test case. No cases, text or art from the original game are used.*

Recriação digital do Scotland Yard da Grow, o jogo brasileiro de dedução com casos de Sherlock Holmes, feita para jogar presencialmente, na mesma sala: **a televisão é o tabuleiro público e cada celular é a ficha privada do jogador**. Sem conta, sem instalar nada nos celulares e sem depender de internet durante a partida. Todo mundo entra pelo navegador, na rede Wi-Fi de casa.

## Por que este projeto existe

Eu perdi o meu Scotland Yard físico numa mudança. Minha irmã gosta muito de Sherlock Holmes, e era um jogo que a gente jogava junto, então em vez de só procurar outro exemplar, resolvi recriar o jogo em versão digital para a gente voltar a jogar.

A versão digital resolve dois problemas conhecidos do jogo físico. O livro de pistas depende de ninguém ler a pista do outro nem espiar a solução; aqui, cada celular só recebe a pista do local onde o jogador está, e a solução nunca sai do servidor antes do fim da partida. A caderneta de papel se perde; aqui ela fica no celular, com as pistas coletadas e as anotações de cada um.

O nome 221B é provisório, justamente para não usar a marca do jogo original. Nenhum caso, texto ou arte da Grow é usado aqui: o caso incluído foi escrito do zero, e os próximos serão casos novos ou adaptações de contos clássicos de Holmes, que estão em domínio público.

## Como funciona

- A TV mostra o tabuleiro em tela cheia, os peões de todos, os locais trancados, o caso em investigação e de quem é a vez. É a tela que a sala olha junto.
- O celular de cada jogador mostra só o que é privado: os dados, os destinos da jogada, a pista do local onde ele chegou, a caderneta, a chave mestra e o formulário de acusação. O mapa não aparece no celular. Ver o mapa duas vezes, na TV e na mão, deixava a TV decorativa.
- A entrada é por um código de 4 letras que aparece na TV. Se o celular recarregar a página, ele volta para a mesma partida pelo token guardado no navegador.

## Regras e decisões de design

As regras são fiéis ao jogo original, com adaptações pensadas para jogar em 2 pessoas, no máximo 4:

- Todos começam na Casa de Holmes. Na sua vez, você rola **2 dados de 6 lados** e anda **até a soma**. O dado vira alcance, não obrigação: se o local que você quer está a 6 casas e você tirou 9, você para nele em vez de passar direto. Com um dado só, atravessar a cidade levava rodadas demais só andando, sem investigar nada.
- Ao chegar num dos 15 locais (Museu, Bar, Farmácia, Casa de Penhores, Teatro, Banco, Livraria, Chaveiro, Docas, Hotel, Charutaria, Estação de Carruagens, Scotland Yard, Parque e Casa de Holmes), você lê a pista privada daquele local para o caso atual.
- Você pode **trancar** uma pista importante. Quem chegar lá depois só lê usando a **chave mestra**, e cada jogador tem uma. Você mantém uma tranca por vez.
- Quando souber a solução, volte à Casa de Holmes e apresente a acusação respondendo às perguntas do caso.
- **Sem eliminação.** No original, acusação errada elimina o jogador. Aqui ela fica pública na TV, sem revelar qual parte estava errada, e o jogador perde a próxima rodada. Com 2 jogadores, eliminar alguém acaba com a partida.

## O tabuleiro

A arte do tabuleiro foi gerada para este projeto, inspirada no espírito do tabuleiro clássico: vista aérea de Londres vitoriana, distribuição orgânica dos locais, ruas com diagonais e curvas, pracinha em anel no centro e setinhas vermelhas nas entradas.

Um detalhe que fez diferença: os círculos de movimento estão desenhados na própria arte, e o jogo é calculado sobre eles. As tentativas anteriores desenhavam o mapa em código ou montavam ilustrações em camadas sobre ruas programadas, e o resultado ficava desconexo, com cada camada numa cara. Com os círculos integrados na pintura, o caminho faz parte do tabuleiro, como no jogo físico.

Por baixo da arte existe um grafo explícito em [`public/pontos.json`](public/pontos.json): 98 nós de rua posicionados nos círculos, 120 conexões entre ruas, 15 locais e 19 entradas, cada entrada ligada a um nó próprio diante da porta. Hotel, Parque, Farmácia e Bar têm duas entradas; os outros locais têm uma. A auditoria completa do grafo, com as distâncias a partir da Casa de Holmes, está em [`AUDITORIA_MAPA_JOGAVEL.md`](AUDITORIA_MAPA_JOGAVEL.md). O projeto inclui ainda um editor de pontos ([`public/editor_de_pontos.html`](public/editor_de_pontos.html)) para ajustar nós e conexões na mão quando a arte mudar.

## Como rodar

O servidor não tem dependências para instalar e roda em dois lugares, à escolha: no PC, com Bun, ou no celular, pelo Termux. Nos dois casos ele sobe na porta 2212 e imprime os endereços prontos para digitar na TV e nos celulares.

### No celular, pelo Termux

É o caminho pensado para a sala sem ligar o PC: um celular é o servidor, a TV mostra o tabuleiro e todo mundo joga pelo navegador, inclusive o celular que está servindo.

```bash
pkg install nodejs   # uma vez só
cd ~/storage/downloads/221B
node servidor.js
```

O `servidor.js` da raiz é o servidor já compilado para JavaScript puro, então roda em qualquer Node razoável do Termux, sem etapa de build. Depois de mexer no código, regenere com `bun run build:celular`.

Um cuidado real de quem roda servidor em celular: o Android pode matar o processo em segundo plano no meio da partida, e como o estado fica em memória, a partida cai junto. Deixe o Termux com bateria sem restrição nas configurações do aparelho e não feche a sessão durante o jogo.

### No PC, com Bun

```bash
bun run start
```

### Na TV e nos celulares

1. Na TV, abra o navegador e digite o endereço que o servidor imprimiu, no formato `http://<IP-do-servidor>:2212/tv`. A TV mostra o código da partida.
2. Nos celulares, abra `http://<IP-do-servidor>:2212/jogar`, digite o código, o nome e escolha a cor do peão.
3. Quem está com o controle da TV escolhe o caso, lê a história em voz alta para a sala e começa a investigação.

A visão da TV foi escrita para o navegador de uma Samsung de 2019 com Tizen: JavaScript e CSS conservadores, layout para 1920×1080, fontes grandes para leitura do sofá e só botões grandes de anfitrião, sem depender de hover ou toque. As correções feitas para esse navegador, como não depender de `URLSearchParams` e não ficar em tela preta enquanto carrega, estão registradas em [`TV_DIAGNOSTICO.md`](TV_DIAGNOSTICO.md). Se o navegador da TV não colaborar, espelhar a tela de um notebook ou ligar por HDMI também funciona, e os celulares continuam entrando pelo IP.

Para testar sozinho: suba o servidor, abra `/tv` numa aba e `/jogar` em duas janelas anônimas separadas, com nomes diferentes.

## Arquitetura

Um servidor único em TypeScript, sem dependências externas, com o mesmo motor de regras rodando em Bun no PC e em Node no celular.

```
src/map.ts             carrega o grafo de public/pontos.json sobre a arte
src/cases.ts           casos originais; a solução nunca vai ao cliente
src/game.ts            motor e regras, sempre validadas no servidor
src/hub.ts             partidas e roteamento das mensagens
src/server.ts          servidor Bun: páginas /tv e /jogar, WebSocket
src/server-node.ts     servidor Node para o celular, sem dependências
src/websocket-node.ts  WebSocket RFC 6455 mínimo para o Node
servidor.js            servidor Node compilado: node servidor.js
public/tabuleiro.webp  a arte do tabuleiro, 1920×1080
public/pontos.json     nós, conexões e entradas do grafo
public/board.js        tabuleiro da TV: peões, destinos, cadeados
public/editor_de_pontos.html  editor visual do grafo
public/                front sem build; a ficha do celular não carrega mapa
tests/                 testes das regras, rodam em Bun e Node
scripts/               teste de fumaça com clientes WebSocket reais
PLANO.md               plano do projeto e decisões tomadas
```

Decisões que valem registrar:

- **Regras no servidor.** O cliente nunca recebe uma pista que não pode ver, nem a solução antes do fim. Movimento, tranca, chave e acusação são validados no servidor, não no navegador de cada um.
- **Estado em memória.** Reiniciar o servidor encerra as partidas. Para um jogo de sala, que dura uma noite, persistência seria complexidade sem uso.
- **Tempo real por WebSocket**, com implementação própria e mínima para o Node, já que o projeto não usa dependências. No Bun, o WebSocket é o nativo.
- **Reconexão por token.** O celular guarda um token no navegador e volta para a mesma partida se a página recarregar ou a conexão cair.

## Testes

```bash
bun test           # regras: movimento, tranca e chave, acusação e
                   # penalidade, privacidade de pista, lobby
bun run test:node  # os mesmos 16 testes no Node
bun run smoke      # servidor Bun real, TV e 2 jogadores simulados por
                   # WebSocket até a acusação errada e a vitória
bun run smoke:node # o mesmo contra o servidor Node compilado
```

São 16 testes automatizados e um teste de fumaça de ponta a ponta, verdes nos dois runtimes.

## Estado atual e próximos passos

É um **protótipo jogável**, com um caso de teste escrito do zero. O teste na TV real está em andamento. Ainda não é um jogo pronto para distribuir, e o nome final do projeto continua em aberto.

Próximos passos, nesta ordem:

1. Confirmar a partida completa na TV e nos celulares reais, na sala.
2. Biblioteca de casos: meta inicial de 5 casos, entre novos e clássicos de Holmes adaptados, com seleção por dificuldade.
3. Polimento: QR code na TV para entrar sem digitar endereço, som ambiente opcional, histórico de partidas e modo espectador.

O plano completo, com as decisões tomadas e o que foi descartado no caminho, está em [`PLANO.md`](PLANO.md).

## Licença

MIT. Veja o arquivo [LICENSE](LICENSE).

Projeto pessoal, sem relação com a Grow. Scotland Yard é um jogo da Grow; esta é uma recriação digital feita por um fã, com casos, textos e arte próprios.
