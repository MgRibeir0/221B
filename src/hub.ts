// Lógica de transporte compartilhada entre Bun e Node: partidas em memória,
// roteamento das mensagens WebSocket e broadcast de estado.
// O motor de regras fica em game.ts; aqui só entra e sai JSON.

import { Game, GameError, type Player } from "./game.ts";

export interface ClientData {
  role: "tv" | "player" | null;
  code: string | null;
  playerId: string | null;
}

/** Conexão mínima que cada runtime (Bun/Node) adapta para o hub. */
export interface ClientConn {
  data: ClientData;
  send(text: string): void;
}

/** Rotas estáticas servidas pelos dois servidores: caminho -> [arquivo, tipo]. */
export const STATIC_ROUTES: Record<string, [string, string]> = {
  "/": ["tv.html", "text/html; charset=utf-8"],
  "/tv": ["tv.html", "text/html; charset=utf-8"],
  "/jogar": ["jogar.html", "text/html; charset=utf-8"],
  "/style.css": ["style.css", "text/css; charset=utf-8"],
  "/common.js": ["common.js", "text/javascript; charset=utf-8"],
  "/board.js": ["board.js", "text/javascript; charset=utf-8"],
  "/tv.js": ["tv.js", "text/javascript; charset=utf-8"],
  "/jogar.js": ["jogar.js", "text/javascript; charset=utf-8"],
  // A referência aprovada é o próprio tabuleiro (public/tabuleiro.webp),
  // servida localmente: o jogo não depende de internet na hora de jogar.
  "/tabuleiro.webp": ["tabuleiro.webp", "image/webp"],
  "/pontos.json": ["pontos.json", "application/json; charset=utf-8"],
};

export class Hub {
  games = new Map<string, Game>();
  clients = new Set<ClientConn>();

  connect(client: ClientConn) {
    this.clients.add(client);
  }

  disconnect(client: ClientConn) {
    this.clients.delete(client);
    const game = client.data.code ? this.games.get(client.data.code) : undefined;
    if (game && client.data.playerId) {
      const player = game.players.find((p) => p.id === client.data.playerId);
      // Só marca desconectado se não houver outra conexão do mesmo jogador.
      const stillConnected = [...this.clients].some(
        (c) => c.data.code === game.code && c.data.playerId === client.data.playerId,
      );
      if (player && !stillConnected) {
        player.connected = false;
        this.broadcast(game);
      }
    }
  }

  private newCode(): string {
    const letters = "ABCDEFGHJKMNPQRSTUVWXYZ";
    let code = "";
    do {
      code = Array.from({ length: 4 }, () => letters[Math.floor(Math.random() * letters.length)]).join("");
    } while (this.games.has(code));
    return code;
  }

  private send(client: ClientConn, msg: unknown) {
    client.send(JSON.stringify(msg));
  }

  private broadcast(game: Game) {
    const pub = game.publicState();
    for (const client of this.clients) {
      if (client.data.code !== game.code) continue;
      let you = null;
      if (client.data.role === "player" && client.data.playerId) {
        const player = game.players.find((p) => p.id === client.data.playerId);
        if (player) you = game.privateState(player);
      }
      this.send(client, { type: "state", public: pub, you });
    }
  }

  message(client: ClientConn, raw: string) {
    let msg: any;
    try {
      msg = JSON.parse(raw);
    } catch {
      return this.send(client, { type: "error", message: "Mensagem inválida." });
    }
    try {
      switch (msg.type) {
        case "tv_create": {
          const code = this.newCode();
          const game = new Game(code);
          this.games.set(code, game);
          client.data = { role: "tv", code, playerId: null };
          this.broadcast(game);
          break;
        }
        case "tv_join": {
          const game = this.games.get(String(msg.code ?? "").toUpperCase());
          if (!game) throw new GameError("Partida não encontrada. Confira o código.");
          client.data = { role: "tv", code: game.code, playerId: null };
          this.broadcast(game);
          break;
        }
        case "join": {
          const game = this.games.get(String(msg.code ?? "").toUpperCase());
          if (!game) throw new GameError("Partida não encontrada. Confira o código da TV.");
          const player: Player = game.addPlayer(msg.name ?? "", msg.color, msg.token);
          client.data = { role: "player", code: game.code, playerId: player.id };
          this.broadcast(game);
          break;
        }
        default: {
          const game = client.data.code ? this.games.get(client.data.code) : undefined;
          if (!game) throw new GameError("Você não está numa partida.");
          const isTv = client.data.role === "tv";
          const playerId = client.data.playerId ?? "";
          switch (msg.type) {
            case "host_select_case":
              if (!isTv) throw new GameError("Só a TV escolhe o caso.");
              game.selectCase(msg.caseId);
              break;
            case "host_start_briefing":
              if (!isTv) throw new GameError("Só a TV começa a partida.");
              game.startBriefing();
              break;
            case "host_begin":
              if (!isTv) throw new GameError("Só a TV começa a investigação.");
              game.beginInvestigation();
              break;
            case "host_reset":
              if (!isTv) throw new GameError("Só a TV reinicia a partida.");
              game.reset();
              break;
            case "roll":
              game.rollDice(playerId);
              break;
            case "move":
              game.move(playerId, msg.nodeId);
              break;
            case "lock":
              game.decideLock(playerId, Boolean(msg.lock));
              break;
            case "use_key":
              game.decideKey(playerId, Boolean(msg.use));
              break;
            case "pass":
              game.pass(playerId);
              break;
            case "accuse":
              game.accuse(playerId, msg.answers ?? {});
              break;
            default:
              throw new GameError("Ação desconhecida.");
          }
          this.broadcast(game);
        }
      }
    } catch (err) {
      this.send(client, {
        type: "error",
        message: err instanceof GameError ? err.message : "Erro inesperado no servidor.",
      });
    }
  }
}
