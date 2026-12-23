// Motor do jogo: estado da partida e regras validadas no servidor.
// Nenhuma pista ou solução sai daqui para quem não pode vê-la:
// publicState() nunca contém texto de pista nem a solução (antes do fim),
// e privateState() só entrega pistas já coletadas por aquele jogador.

import { LOCATIONS, MAP, isLocation, locationName, nearestLocationName, nodeById, pathBetween, reachableNodes, reachableWithDistance } from "./map.ts";
import { CASES, caseById, type GameCase } from "./cases.ts";

export const PLAYER_COLORS = [
  "#b03a2e", // vermelho
  "#2471a3", // azul
  "#229954", // verde
  "#b7950b", // dourado
  "#7d3c98", // roxo
  "#ca6f1e", // laranja
];

export type Phase = "lobby" | "briefing" | "playing" | "finished";
export type TurnPhase = "roll" | "move" | "clue" | "key" | "accuse" | "done";

export interface Player {
  id: string;
  token: string;
  name: string;
  color: string;
  position: string;
  keys: number;
  skipNext: boolean;
  connected: boolean;
  collectedClues: string[]; // ids de locais cujas pistas já leu
}

export interface LogEntry {
  at: number;
  text: string;
  kind: "info" | "turn" | "lock" | "key" | "accusation" | "win";
}

export interface Accusation {
  playerId: string;
  playerName: string;
  answers: Record<string, string>;
  correct: boolean;
  at: number;
}

export class GameError extends Error {}

let nextId = 1;
const uid = (prefix: string) => `${prefix}-${nextId++}-${Math.random().toString(36).slice(2, 8)}`;

export class Game {
  code: string;
  phase: Phase = "lobby";
  caseId: string = CASES[0].id;
  players: Player[] = [];
  turnIndex = 0;
  turnPhase: TurnPhase = "roll";
  /** 2 dados de 6: anda-se ATÉ a soma (alcance, não obrigação). */
  dice: { a: number; b: number; sum: number } | null = null;
  /** Última rolagem, para a TV mostrar os dados mesmo depois do movimento. */
  lastRoll: { playerId: string; a: number; b: number; sum: number; at: number } | null = null;
  /** Último movimento, com o caminho casa a casa para animar o peão na TV. */
  lastMove: { playerId: string; path: string[]; at: number } | null = null;
  /** localId -> playerId que trancou */
  locks: Record<string, string> = {};
  log: LogEntry[] = [];
  lastAccusation: Accusation | null = null;
  winnerId: string | null = null;
  private rng: () => number;

  constructor(code: string, rng: () => number = Math.random) {
    this.code = code;
    this.rng = rng;
  }

  get gameCase(): GameCase {
    return caseById(this.caseId)!;
  }

  get currentPlayer(): Player | null {
    return this.players[this.turnIndex] ?? null;
  }

  private addLog(text: string, kind: LogEntry["kind"] = "info") {
    this.log.push({ at: Date.now(), text, kind });
    if (this.log.length > 80) this.log.shift();
  }

  // ---------- lobby ----------

  addPlayer(name: string, color?: string, token?: string): Player {
    if (token) {
      const existing = this.players.find((p) => p.token === token);
      if (existing) {
        existing.connected = true;
        return existing;
      }
    }
    if (this.phase !== "lobby") throw new GameError("A partida já começou.");
    if (this.players.length >= 6) throw new GameError("Partida cheia (máximo de 6 jogadores).");
    const cleanName = name.trim().slice(0, 24);
    if (!cleanName) throw new GameError("Informe seu nome.");
    const usedColors = new Set(this.players.map((p) => p.color));
    const chosen =
      color && PLAYER_COLORS.includes(color) && !usedColors.has(color)
        ? color
        : PLAYER_COLORS.find((c) => !usedColors.has(c))!;
    const player: Player = {
      id: uid("jogador"),
      token: uid("token"),
      name: cleanName,
      color: chosen,
      position: "holmes",
      keys: 1,
      skipNext: false,
      connected: true,
      collectedClues: [],
    };
    this.players.push(player);
    this.addLog(`${cleanName} entrou na investigação.`);
    return player;
  }

  selectCase(caseId: string) {
    if (this.phase !== "lobby") throw new GameError("O caso só pode ser escolhido no lobby.");
    if (!caseById(caseId)) throw new GameError("Caso desconhecido.");
    this.caseId = caseId;
  }

  startBriefing() {
    if (this.phase !== "lobby") throw new GameError("A partida já começou.");
    if (this.players.length < 2) throw new GameError("São necessários pelo menos 2 jogadores.");
    this.phase = "briefing";
    this.addLog(`Caso escolhido: ${this.gameCase.title}.`, "turn");
  }

  beginInvestigation() {
    if (this.phase !== "briefing") throw new GameError("A partida não está na leitura do caso.");
    this.phase = "playing";
    this.turnIndex = 0;
    this.turnPhase = "roll";
    this.addLog(`A investigação começou. Vez de ${this.currentPlayer!.name}.`, "turn");
  }

  reset() {
    this.phase = "lobby";
    this.players = [];
    this.turnIndex = 0;
    this.turnPhase = "roll";
    this.dice = null;
    this.lastRoll = null;
    this.lastMove = null;
    this.locks = {};
    this.log = [];
    this.lastAccusation = null;
    this.winnerId = null;
  }

  // ---------- turno ----------

  private requireTurn(playerId: string, phases: TurnPhase[]) {
    if (this.phase !== "playing") throw new GameError("A partida não está em andamento.");
    const current = this.currentPlayer;
    if (!current || current.id !== playerId) throw new GameError("Não é a sua vez.");
    if (!phases.includes(this.turnPhase))
      throw new GameError("Ação não permitida agora.");
    return current;
  }

  rollDice(playerId: string): { a: number; b: number; sum: number } {
    const player = this.requireTurn(playerId, ["roll"]);
    const a = 1 + Math.floor(this.rng() * 6);
    const b = 1 + Math.floor(this.rng() * 6);
    this.dice = { a, b, sum: a + b };
    this.lastRoll = { playerId: player.id, a, b, sum: a + b, at: Date.now() };
    this.turnPhase = "move";
    this.addLog(`${player.name} jogou os dados: ${a} + ${b} = ${a + b}.`, "turn");
    return this.dice;
  }

  reachableFor(player: Player): string[] {
    if (this.turnPhase !== "move" || this.dice === null) return [];
    if (this.currentPlayer?.id !== player.id) return [];
    return reachableNodes(player.position, this.dice.sum);
  }

  move(playerId: string, nodeId: string) {
    const player = this.requireTurn(playerId, ["move"]);
    if (!this.reachableFor(player).includes(nodeId))
      throw new GameError("Destino fora do alcance dos dados.");
    this.lastMove = { playerId: player.id, path: pathBetween(player.position, nodeId), at: Date.now() };
    player.position = nodeId;
    this.dice = null;

    if (!isLocation(nodeId)) {
      this.addLog(`${player.name} andou pelas ruas de Londres.`);
      this.endTurn();
      return;
    }
    const name = locationName(nodeId);
    this.addLog(`${player.name} chegou: ${name}.`);

    if (nodeId === "holmes") {
      this.turnPhase = "accuse";
      return;
    }
    const lockedBy = this.locks[nodeId];
    if (lockedBy && lockedBy !== player.id && !player.collectedClues.includes(nodeId)) {
      this.turnPhase = "key";
      return;
    }
    this.collectClue(player, nodeId);
    this.turnPhase = "clue";
  }

  private collectClue(player: Player, locationId: string) {
    if (!player.collectedClues.includes(locationId)) player.collectedClues.push(locationId);
  }

  /** Decisão após ler a pista: trancar ou não. Encerra o turno. */
  decideLock(playerId: string, lock: boolean) {
    const player = this.requireTurn(playerId, ["clue"]);
    const locationId = player.position;
    if (lock) {
      // Cada jogador mantém no máximo uma tranca: a nova substitui a antiga.
      for (const [loc, owner] of Object.entries(this.locks)) {
        if (owner === player.id) delete this.locks[loc];
      }
      this.locks[locationId] = player.id;
      this.addLog(
        `${player.name} trancou a pista de ${locationName(locationId)}. 🔒`,
        "lock",
      );
    }
    this.endTurn();
  }

  /** Chegou em local trancado por outro: usar a chave mestra ou passar. */
  decideKey(playerId: string, use: boolean) {
    const player = this.requireTurn(playerId, ["key"]);
    const locationId = player.position;
    if (!use) {
      this.addLog(`${player.name} encontrou ${locationName(locationId)} trancado e seguiu sem ler.`);
      this.endTurn();
      return;
    }
    if (player.keys <= 0) throw new GameError("Você não tem mais chave mestra.");
    player.keys -= 1;
    this.collectClue(player, locationId);
    this.addLog(
      `${player.name} usou a chave mestra em ${locationName(locationId)}. 🗝️`,
      "key",
    );
    this.turnPhase = "clue";
  }

  /** Passar a vez sem acusar (na Casa de Holmes). */
  pass(playerId: string) {
    this.requireTurn(playerId, ["accuse"]);
    this.endTurn();
  }

  accuse(playerId: string, answers: Record<string, string>): Accusation {
    const player = this.requireTurn(playerId, ["accuse", "roll"]);
    if (player.position !== "holmes")
      throw new GameError("A acusação só pode ser feita na Casa de Holmes.");
    const c = this.gameCase;
    for (const q of c.questions) {
      if (!q.options.includes(answers[q.id] ?? ""))
        throw new GameError(`Responda à pergunta: ${q.label}`);
    }
    const correct = c.questions.every((q) => answers[q.id] === c.solution[q.id]);
    const accusation: Accusation = {
      playerId: player.id,
      playerName: player.name,
      answers,
      correct,
      at: Date.now(),
    };
    this.lastAccusation = accusation;
    if (correct) {
      this.phase = "finished";
      this.winnerId = player.id;
      this.turnPhase = "done";
      this.addLog(`${player.name} desvendou o caso! 🏆`, "win");
    } else {
      player.skipNext = true;
      this.addLog(
        `${player.name} acusou — e errou. A acusação fica pública e ${player.name} perde a próxima rodada.`,
        "accusation",
      );
      this.endTurn();
    }
    return accusation;
  }

  private endTurn() {
    this.dice = null;
    const n = this.players.length;
    for (let step = 0; step < n; step++) {
      this.turnIndex = (this.turnIndex + 1) % n;
      const next = this.players[this.turnIndex];
      if (next.skipNext) {
        next.skipNext = false;
        this.addLog(`${next.name} perde esta rodada pela acusação errada.`, "accusation");
        continue;
      }
      break;
    }
    this.turnPhase = "roll";
    if (this.phase === "playing" && this.currentPlayer) {
      this.addLog(`Vez de ${this.currentPlayer.name}.`, "turn");
    }
  }

  // ---------- estados para os clientes ----------

  publicState() {
    const c = this.gameCase;
    return {
      code: this.code,
      phase: this.phase,
      cases: CASES.map((k) => ({
        id: k.id,
        title: k.title,
        difficulty: k.difficulty,
        estimatedMinutes: k.estimatedMinutes,
      })),
      caseId: this.caseId,
      case:
        this.phase === "lobby"
          ? null
          : {
              title: c.title,
              story: c.story,
              difficulty: c.difficulty,
              estimatedMinutes: c.estimatedMinutes,
              questions: c.questions,
            },
      map: {
        board: MAP.board,
        streets: MAP.streets,
        nodes: MAP.nodes,
        locations: MAP.locations,
        edges: Object.entries(MAP.adjacency).flatMap(([a, vizinhos]) =>
          vizinhos.filter((b) => a < b).map((b) => [a, b] as [string, string]),
        ),
      },
      players: this.players.map((p) => ({
        id: p.id,
        name: p.name,
        color: p.color,
        position: p.position,
        keys: p.keys,
        skipNext: p.skipNext,
        connected: p.connected,
        cluesCollected: p.collectedClues.length,
      })),
      turnPlayerId: this.phase === "playing" ? this.currentPlayer?.id ?? null : null,
      turnPhase: this.turnPhase,
      dice: this.dice,
      lastRoll: this.lastRoll,
      lastMove: this.lastMove,
      // Destinos da jogada acendem no tabuleiro da TV (informação pública:
      // posição e dados já são públicos; pista nenhuma vaza aqui).
      reachableHighlight:
        this.phase === "playing" && this.turnPhase === "move" && this.currentPlayer
          ? this.reachableFor(this.currentPlayer)
          : [],
      locks: this.locks,
      log: this.log.slice(-30),
      lastAccusation: this.lastAccusation,
      winnerId: this.winnerId,
      solutionText: this.phase === "finished" ? c.solutionText : null,
      solution: this.phase === "finished" ? c.solution : null,
    };
  }

  privateState(player: Player) {
    const c = this.gameCase;
    const isTurn = this.currentPlayer?.id === player.id && this.phase === "playing";
    const atLocation = isLocation(player.position) ? player.position : null;
    const lockedBy = atLocation ? this.locks[atLocation] : undefined;
    return {
      playerId: player.id,
      token: player.token,
      positionName: isLocation(player.position)
        ? locationName(player.position)
        : `Rua perto de ${nearestLocationName(player.position)}`,
      isTurn,
      reachable: this.reachableFor(player),
      // Destinos para a lista tocável do celular (sem mapa na ficha):
      // locais primeiro, depois ruas descritas pelo local mais perto.
      destinations:
        isTurn && this.turnPhase === "move" && this.dice
          ? reachableWithDistance(player.position, this.dice.sum).map((r) => {
              const node = nodeById(r.id)!;
              const destLoc = MAP.locations.find((l) => l.id === r.id);
              const dest = destLoc ? destLoc.entranceHouse : node;
              const fromLoc = MAP.locations.find((l) => l.id === player.position);
              const from = fromLoc ? fromLoc.entranceHouse : nodeById(player.position)!;
              return {
                id: r.id,
                kind: node.kind,
                name: node.kind === "location" ? node.name : `Rua perto de ${nearestLocationName(r.id)}`,
                distance: r.distance,
                direction: direcao(from.x, from.y, dest.x, dest.y),
                locked: Boolean(this.locks[r.id] && this.locks[r.id] !== player.id),
                clueRead: player.collectedClues.includes(r.id),
              };
            })
          : [],
      canAccuse:
        isTurn &&
        player.position === "holmes" &&
        (this.turnPhase === "accuse" || this.turnPhase === "roll"),
      pending:
        isTurn && this.turnPhase === "clue" && atLocation
          ? {
              kind: "clue" as const,
              locationId: atLocation,
              locationName: locationName(atLocation),
              text: c.clues[atLocation],
              alreadyLockedByMe: lockedBy === player.id,
            }
          : isTurn && this.turnPhase === "key" && atLocation
            ? {
                kind: "key" as const,
                locationId: atLocation,
                locationName: locationName(atLocation),
                lockedByName:
                  this.players.find((p) => p.id === lockedBy)?.name ?? "outro jogador",
                keys: player.keys,
              }
            : null,
      notebook: player.collectedClues.map((loc) => ({
        locationId: loc,
        locationName: locationName(loc),
        text: c.clues[loc],
      })),
    };
  }
}

/** Direção aproximada de um destino, para descrever casas de rua na ficha. */
function direcao(x1: number, y1: number, x2: number, y2: number): string {
  const dx = x2 - x1;
  const dy = y2 - y1;
  if (Math.abs(dx) < 24 && Math.abs(dy) < 24) return "aqui perto";
  const vertical = dy < -40 ? "norte" : dy > 40 ? "sul" : "";
  const horizontal = dx > 40 ? "leste" : dx < -40 ? "oeste" : "";
  if (vertical && horizontal) return `${vertical}-${horizontal}`;
  return vertical || horizontal;
}
