# Scotland Yard digital — plano do projeto

Criado em 23/12/2026 a pedido do Matheus. Ele perdeu o jogo físico da Grow
numa mudança e quer recriar a versão digital para jogar com a irmã, que gosta
muito de Sherlock Holmes. TV como tabuleiro, celulares como fichas.

## O jogo (Grow, não o internacional)

Scotland Yard da Grow é um jogo brasileiro de dedução, 2 a 6 jogadores.
Não confundir com o Scotland Yard internacional (perseguição ao Mister X).

- Escolhe-se um caso; um jogador lê a história em voz alta para todos.
- Cada jogador, na sua vez, joga o dado e anda pelo tabuleiro até um local.
- Locais clássicos: museu, bar, farmácia, casa de penhores, teatro, banco,
  livraria, chaveiro, docas, hotel, charutaria, estação de carruagens,
  Scotland Yard, parque e a casa de Holmes (início/fim).
- Em cada local há uma pista numerada (livro de pistas). O jogador lê a
  pista daquele local para o caso atual e anota na caderneta.
- Se a pista for importante, o jogador pode trancá-la. Outro jogador só lê
  pista trancada usando a chave mestra (recurso limitado por jogador).
- Quem julgar ter desvendado volta à casa de Holmes e apresenta a solução
  (assassino, arma, motivo, lugar, conforme o caso pede).
- No original, solução errada elimina o jogador. Adaptação do Matheus
  (23/12/2026): regras fiéis, mas SEM eliminação. Acusação errada fica
  pública na TV, sem revelar qual parte estava errada, e o jogador perde a
  próxima rodada (Matheus, 23/12/2026).

## Por que TV + celulares resolve os problemas do físico

- Livro de pistas depende da ética de ninguém ler pista alheia ou a solução.
  No celular, cada um só recebe a pista do local onde está.
- Caderneta de papel se perde; no celular é privada e persistente.
- A TV é a tela pública: tabuleiro, peões, locais trancados, caso atual,
  turno de quem é. É a tela que a sala olha junto.

## Desenho das telas

### TV (tabuleiro)
- Tabuleiro propriamente dito, inspirado no original da Grow e mais
  bonito: vista aérea reta, distribuição orgânica, casas bem definidas,
  setinhas vermelhas nas entradas, faixa de título no topo. Referência
  visual aprovada em `tabuleiro-referencia.webp`. Rejeitado pelo Matheus:
  pintura bonita pouco funcional, blocos padrão em fileiras iguais, o
  tabuleiro em SVG chapado ("olha a diferença do que você renderizou e o
  que você tinha enviado como referência") e o tabuleiro montado em
  camadas com ilustrações geradas dos locais e ruas diagonais/curvas
  programadas ("Está tudo desconexo"). Decisão final dele (23/12/2026):
  "Não podemos apenas usar a referência como tabuleiro e então fazer
  cálculos para adaptar o movimento dos peoes?" Sim: a pintura aprovada
  é o tabuleiro em tela cheia na TV (`public/tabuleiro.webp`, 1920×1080) e o jogo é mapeado sobre ela — 98 nós de rua em
  coordenadas da imagem, seguindo as ruas pintadas (avenidas, diagonais,
  curvas, pracinha em anel, cais das Docas), entradas nas setinhas
  vermelhas (alguns locais com mais de uma entrada), marcadores de pedra
  discretos e bem definidos por cima, sem duplicar placas nem setinhas.
  As ilustrações soltas dos locais saíram do pacote. O grafo final fica em `public/pontos.json` (98 nós de rua, 120 conexões e 15 locais); entradas múltiplas só no Hotel, Parque, Farmácia e Bar (duas cada). Museu, Casa de Penhores, Teatro, Banco, Livraria, Charutaria, Chaveiro, Casa de Holmes, Docas, Estação de Carruagens e Scotland Yard têm uma entrada cada. Cada entrada usa um nó próprio imediatamente à frente da porta; Casa de Holmes tem somente a entrada frontal. Distâncias recalculadas da Casa de Holmes: Bar/Scotland Yard 7,
  Farmácia 9, Hotel 10, Carruagens 11, Banco 12, Teatro/Charutaria/
  Chaveiro 14, Parque 16, Docas/Penhores 17, Livraria 18, Museu 21. A interface da partida (vez, dados, caso,
  diário) entra em painéis discretos nas bordas, sem cobrir a cidade.
- Peões cônicos de todos os jogadores, andando casa a casa; destinos da
  jogada acendem no tabuleiro; dados rolam na TV como momento de palco.
- Locais trancados marcados com cadeado e cor de quem trancou.
- Painel lateral: caso em investigação, perguntas a responder, turno atual.
- Momentos de palco: leitura do caso, dados, acusação, revelação.

### Celular (ficha, SEM mapa)
- O mapa não aparece no celular (Matheus, 23/12/2026: ver o mapa 2x era
  esquisito). A ficha mostra só o privado.
- Entrada por código, sem instalar nada, no navegador.
- Sua vez: jogar os 2 dados de 6 e escolher o destino numa lista tocável
  (locais primeiro, ruas agrupadas com distância e direção), andando até
  a soma. O peão anda na TV para todos verem.
- Ao chegar num local: pista privada daquele local, opção de trancar.
- Caderneta: pistas coletadas, anotações livres, suspeitos e hipóteses.
- Chave mestra: usar para ler pista trancada por outro.
- Acusação: só na casa de Holmes, formulário com as perguntas do caso.

## Casos: decisão do Matheus (23/12/2026)

Um pouco dos dois:
- Casos novos escritos por nós, no espírito do jogo.
- Casos clássicos de Sherlock Holmes adaptados (domínio público).
- Os casos da Grow são conteúdo dela e o físico foi perdido; não copiar.
- Começar com poucos casos bem feitos (meta inicial: 5) e crescer a
  biblioteca. Caso bom é o que faz o jogo funcionar.

Estrutura de um caso (dados):
- Título, história de abertura (lida para todos), perguntas a responder.
- Pista para cada local (texto, algumas são ruído/red herring, algumas
  essenciais, algumas só fazem sentido combinadas).
- Solução estruturada para conferência automática da acusação.
- Dificuldade e tempo estimado.

## Arquitetura proposta

- Servidor único com estado da partida em memória e tempo real (WebSocket).
  A TV e os celulares são clientes web do mesmo servidor.
- Regras no servidor: movimento válido, alcance do dado, trancas, chaves,
  eliminação. Cliente nunca recebe pista que não pode ver.
- Stack sugerida: TypeScript, servidor leve (Bun ou Node) com WebSocket,
  front em React/Vite, mapa em SVG desenhado à mão para escalar na TV.
- Hospedagem: partida só presencial, na mesma sala (decisão do Matheus,
  23/12/2026). Servidor roda na rede local, sem conta, sem internet
  obrigatória. Entrada por código/QR na TV.

## Fases

1. Protótipo jogável: mapa simples, 1 caso de teste, TV + 2 celulares,
   movimento, pista, tranca, chave, acusação. (feito, aprovado pelo
   Matheus em 23/12/2026)
2. Visual: tabuleiro de verdade na TV, ficha sem mapa no celular, 2 dados
   de 6 até a soma, animações de dado e peão. (feito em 23/12/2026 e
   refeito no mesmo dia até a decisão final do Matheus: a referência
   aprovada é o tabuleiro, com o movimento calculado sobre ela; som
   ambiente e QR code seguem opcionais)
3. Biblioteca: 5 casos (novos + clássicos adaptados), seleção de caso,
   dificuldade.
4. Polimento: reconexão de celular, modo espectador, histórico de partidas,
   casos novos sob demanda.

## Decisões tomadas

- Casos: um pouco dos dois, novos + clássicos do Holmes adaptados
  (Matheus, 23/12/2026).
- Partida só presencial, na mesma sala (Matheus, 23/12/2026).
- Regras fiéis à Grow, mas sem eliminação: acusação errada pública na TV
  e perde a próxima rodada (Matheus, 23/12/2026).
- Jogadores na prática: normalmente 2, no máximo 4 (Matheus, 23/12/2026).
  Calibrar mapa, trancas e ritmo para 2–4; o motor aceita 2–6.
- Fase 2 visual (Matheus, 23/12/2026): TV é o tabuleiro, celular é a
  ficha SEM mapa, destinos como lista tocável; tabuleiro inspirado no
  original, vista aérea, distribuição orgânica, casas bem definidas,
  setinhas vermelhas; dado trocado para 2 dados de 6, movimento até a
  soma, para a partida não ficar demorada.
- Ilustrações geradas dos 15 locais montando o tabuleiro (Matheus,
  23/12/2026) — superado no mesmo dia: ficou "tudo desconexo".
- Mapa com ruas diagonais e curvas programadas (Matheus, 23/12/2026) —
  também superado no mesmo dia, pelo mesmo motivo.
- A referência aprovada é o tabuleiro, com movimento calculado sobre ela
  (Matheus, 23/12/2026): pintura em tela cheia, casas mapeadas nas ruas
  pintadas, entradas nas setinhas, marcadores discretos por cima.
- Servidor pode rodar no celular dele via Termux (Node, comando único
  `node servidor.js`), além do PC com Bun (Matheus, 23/12/2026). O celular
  que serve também joga pelo navegador. Cuidado HyperOS: Termux com
  bateria sem restrição para o sistema não matar o processo no meio da
  partida.

## Perguntas em aberto para o Matheus

- TV do Matheus:
  Samsung UN50RU7100GXZD, 50" 4K, Tizen 2019, com navegador web, Wi-Fi e
  espelhamento (informado por ele em 23/12/2026). O tabuleiro abre no
  navegador da própria TV; alternativa é espelhar ou HDMI.
- Nome do projeto (evitar marca da Grow se um dia for público).
