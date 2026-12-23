# Auditoria do mapa jogável — 221B

- Arte normalizada: 1920 × 1080 (`public/tabuleiro.webp`).
- Nós de rua: 98, posicionados nos círculos de movimento da arte.
- Conexões entre ruas: 120.
- Locais: 15; conexões de entrada: 19; grafo total conectado.
- Nós totais no motor: 113 (98 ruas + 15 locais).
- Todos os 98 nós de rua alcançáveis a partir da Casa de Holmes.
- Os 16 testes automatizados passaram.
- Servidor Node existente iniciado e validado por WebSocket: 98 nós, 15 locais e 139 arestas totais (120 de rua + 19 de entrada).

## Entradas por local

| Local | Entradas |
|---|---:|
| Museu | 1 |
| Casa de Penhores | 1 |
| Teatro | 1 |
| Banco | 1 |
| Hotel | 2 |
| Parque | 2 |
| Livraria | 1 |
| Charutaria | 1 |
| Farmácia | 2 |
| Chaveiro | 1 |
| Bar | 2 |
| Casa de Holmes | 1 |
| Docas | 1 |
| Estação de Carruagens | 1 |
| Scotland Yard | 1 |

Entradas duplas somente no Hotel, Parque, Farmácia e Bar. Casa de Holmes tem uma única entrada frontal. Cada entrada está ligada a um nó de rua próprio.

## Distâncias mínimas a partir da Casa de Holmes

| Local | Casas |
|---|---:|
| Museu | 21 |
| Casa de Penhores | 17 |
| Teatro | 14 |
| Banco | 12 |
| Hotel | 10 |
| Parque | 16 |
| Livraria | 18 |
| Charutaria | 14 |
| Farmácia | 9 |
| Chaveiro | 14 |
| Bar | 7 |
| Casa de Holmes | 0 |
| Docas | 17 |
| Estação de Carruagens | 11 |
| Scotland Yard | 7 |

As distâncias são calculadas pelo grafo atual e podem mudar se o editor alterar conexões.
