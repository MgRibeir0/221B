# Correção de carregamento na TV (Samsung Tizen)

## O que foi corrigido

- A página da TV agora mostra uma tela de inicialização imediatamente, em vez de ficar preta enquanto espera o servidor.
- Removida a dependência de `URLSearchParams` na página da TV, usando um parser de query string compatível com navegadores Tizen mais antigos.
- A conexão WebSocket agora mantém mensagens enviadas antes da conexão abrir, informa erros e não depende de `addEventListener(..., { once: true })`.
- Os arquivos HTML, CSS e JavaScript são servidos com `Cache-Control: no-store`, evitando que a TV continue usando scripts antigos em cache.
- `/pontos.json` agora também é servido para diagnóstico.
- O servidor continua servindo o mapa e o estado da partida pelo WebSocket.

## Como testar na TV

1. Extraia o ZIP completo em uma pasta.
2. Na pasta `scotland-yard`, execute `node servidor.js` (ou `npm run start:node`).
3. Confirme no terminal o endereço `http://IP-DO-COMPUTADOR:2212/tv`.
4. Abra esse endereço no navegador da TV. Computador e TV precisam estar na mesma rede local.
5. Se a TV já tinha aberto a versão anterior, feche a aba/navegador completamente e abra o endereço novamente.

## Diagnóstico rápido

- `http://IP:2212/tv` deve mostrar a página da TV.
- `http://IP:2212/tv.js` deve retornar JavaScript.
- `http://IP:2212/tabuleiro.webp` deve mostrar a imagem do tabuleiro.
- `http://IP:2212/pontos.json` deve retornar o grafo JSON.

A página agora exibe uma mensagem explicativa se o WebSocket não conseguir conectar, em vez de permanecer vazia.
