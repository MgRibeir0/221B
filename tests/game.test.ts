import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { Game, GameError } from "../src/game.ts";
import { MAP, distanceBetween, reachableNodes } from "../src/map.ts";
import { readFileSync } from "node:fs";
import { CASES } from "../src/cases.ts";

/** Jogo com dados controlados: cada valor é um dado (1..6); rola-se 2 por vez. */
function gameWithDice(...rolls: number[]) {
  let i = 0;
  const rng = () => (rolls[Math.min(i++, rolls.length - 1)] - 1) / 6 + 0.001;
  const game = new Game("TEST", rng);
  const a = game.addPlayer("Ana");
  const b = game.addPlayer("Beto");
  game.startBriefing();
  game.beginInvestigation();
  return { game, a, b };
}

/** Joga um turno andando até `destino` (dado precisa alcançar). */
function walkTo(game: Game, playerId: string, destino: string) {
  game.rollDice(playerId);
  game.move(playerId, destino);
}

describe("mapa", () => {
  test("15 locais, todos alcançáveis a partir da Casa de Holmes", () => {
    assert.equal(MAP.locations.length, 15);
    for (const loc of MAP.locations) {
      assert.ok(distanceBetween("holmes", loc.id) < Infinity);
    }
  });

  test("entradas seguem a distribuição aprovada e cada acesso tem seu próprio nó", () => {
    const expected: Record<string, number> = {
      museu: 1, penhores: 1, teatro: 1, banco: 1, hotel: 2,
      parque: 2, livraria: 1, charutaria: 1, farmacia: 2,
      chaveiro: 1, bar: 2, holmes: 1, docas: 1,
      carruagens: 1, scotlandyard: 1,
    };
    for (const loc of MAP.locations) {
      assert.equal(loc.entranceHouseIds.length, expected[loc.id], `entradas de ${loc.id}`);
      assert.equal(new Set(loc.entranceHouseIds).size, loc.entranceHouseIds.length, `nós distintos de ${loc.id}`);
    }
    assert.equal(MAP.streets.length, 98);
    const reached = new Set<string>(["holmes"]);
    const queue = ["holmes"];
    while (queue.length) {
      for (const next of MAP.adjacency[queue.shift()!] ?? []) {
        if (!reached.has(next)) { reached.add(next); queue.push(next); }
      }
    }
    assert.equal(reached.size, MAP.nodes.length, "grafo completo conectado");
  });

  test("alcance dos dados respeita o número de casas", () => {
    const reach = reachableNodes("holmes", 2);
    assert.ok(!(reach).includes("holmes"));
    for (const id of reach) assert.ok(distanceBetween("holmes", id) <= 2);
    // Com soma 7 já é possível alcançar um local (Bar/Scotland Yard).
    const reach7 = reachableNodes("holmes", 7);
    assert.equal(reach7.some((id) => MAP.locations.some((l) => l.id === id)), true);
  });
});

describe("caso de teste", () => {
  test("tem pista para todos os locais e solução completa", () => {
    for (const c of CASES) {
      for (const loc of MAP.locations) {
        assert.ok(c.clues[loc.id]?.length > 20);
      }
      for (const q of c.questions) {
        assert.ok((q.options).includes(c.solution[q.id]));
      }
    }
  });
});

describe("movimento e turno", () => {
  test("não anda além do alcance do dado nem fora da vez", () => {
    const { game, a, b } = gameWithDice(1, 1);
    assert.throws(() => game.rollDice(b.id), GameError);
    const rolagem = game.rollDice(a.id);
    assert.deepEqual(rolagem, { a: 1, b: 1, sum: 2 });
    assert.deepEqual(game.dice, { a: 1, b: 1, sum: 2 });
    // Museu está longe demais para uma soma 2.
    assert.throws(() => game.move(a.id, "museu"), GameError);
    const destino = game.reachableFor(a)[0];
    game.move(a.id, destino);
    // Turno passou (ou está em decisão de pista, se caiu num local).
    if (game.turnPhase === "clue") game.decideLock(a.id, false);
    if (game.turnPhase === "accuse") game.pass(a.id);
    assert.equal(game.currentPlayer?.id, b.id);
  });

  test("chegar num local entrega a pista só para quem chegou", () => {
    // Soma 12 de Holmes alcança locais vizinhos; escolhe um alcançável.
    const { game, a, b } = gameWithDice(6, 6);
    game.rollDice(a.id);
    const locais = game
      .reachableFor(a)
      .filter((id) => MAP.locations.some((l) => l.id === id) && id !== "holmes");
    assert.ok(locais.length > 0);
    const destino = locais[0];
    game.move(a.id, destino);
    assert.equal(game.turnPhase, "clue");
    const privA = game.privateState(a);
    assert.equal(privA.pending?.kind, "clue");
    assert.ok((privA.notebook.map((n) => n.locationId)).includes(destino));
    // Beto não recebeu a pista.
    const privB = game.privateState(b);
    assert.equal(privB.notebook.length, 0);
    assert.equal(privB.pending, null);
    // Estado público nunca contém texto de pista nem solução.
    const pub = JSON.stringify(game.publicState());
    assert.ok(!(pub).includes(game.gameCase.clues[destino].slice(0, 40)));
    assert.equal(game.publicState().solution, null);
    assert.equal(game.publicState().solutionText, null);
  });
});

describe("tranca e chave mestra", () => {
  test("pista trancada só abre com a chave, que é consumida", () => {
    const { game, a, b } = gameWithDice(6, 6, 6, 6);
    // Ana vai a um local e tranca.
    game.rollDice(a.id);
    const destino = game
      .reachableFor(a)
      .filter((id) => MAP.locations.some((l) => l.id === id) && id !== "holmes")[0];
    game.move(a.id, destino);
    game.decideLock(a.id, true);
    assert.equal(game.locks[destino], a.id);

    // Beto vai ao mesmo local: cai na decisão de chave, sem ver a pista.
    game.rollDice(b.id);
    assert.ok((game.reachableFor(b)).includes(destino));
    game.move(b.id, destino);
    assert.equal(game.turnPhase, "key");
    const privB = game.privateState(b);
    assert.equal(privB.pending?.kind, "key");
    assert.ok(!(JSON.stringify(privB)).includes(game.gameCase.clues[destino].slice(0, 40)));
    assert.ok(!(b.collectedClues).includes(destino));

    // Sem usar a chave: não lê, turno passa.
    game.decideKey(b.id, false);
    assert.ok(!(b.collectedClues).includes(destino));
    assert.equal(b.keys, 1);

    // Ana e Beto saem para ruas, para o Beto poder voltar ao local.
    const paraRua = (p: typeof a) => {
      game.rollDice(p.id);
      game.move(p.id, game.reachableFor(p).find((id) => id.startsWith("rua-"))!);
    };
    paraRua(a);
    paraRua(b);
    paraRua(a);

    // Beto volta ao local trancado e usa a chave: lê e consome.
    game.rollDice(b.id);
    assert.ok((game.reachableFor(b)).includes(destino));
    game.move(b.id, destino);
    assert.equal(game.turnPhase, "key");
    game.decideKey(b.id, true);
    assert.equal(b.keys, 0);
    assert.ok((b.collectedClues).includes(destino));
    assert.equal(game.privateState(b).pending?.kind, "clue");
  });

  test("cada jogador mantém no máximo uma tranca", () => {
    const { game, a, b } = gameWithDice(6, 6, 6, 6);
    game.rollDice(a.id);
    const locais = game
      .reachableFor(a)
      .filter((id) => MAP.locations.some((l) => l.id === id) && id !== "holmes");
    game.move(a.id, locais[0]);
    game.decideLock(a.id, true);
    // Beto passa a vez andando para uma rua.
    game.rollDice(b.id);
    game.move(b.id, game.reachableFor(b).find((id) => id.startsWith("rua-"))!);
    // Ana vai a outro local e tranca: a tranca antiga some.
    game.rollDice(a.id);
    const outro = game
      .reachableFor(a)
      .filter((id) => MAP.locations.some((l) => l.id === id) && id !== "holmes" && id !== locais[0])[0];
    game.move(a.id, outro);
    game.decideLock(a.id, true);
    assert.equal(game.locks[locais[0]], undefined);
    assert.equal(game.locks[outro], a.id);
  });
});

describe("acusação", () => {
  const errada = {
    assassino: "Clara Vane",
    arma: "Digitalis em excesso",
    motivo: "Receber a herança",
    local: "Parque",
  };

  test("acusação errada é pública, sem eliminação, e perde a próxima rodada", () => {
    const { game, a, b } = gameWithDice(6, 6, 6);
    // Ana começa na Casa de Holmes e pode acusar direto.
    const resultado = game.accuse(a.id, errada);
    assert.equal(resultado.correct, false);
    assert.equal(game.phase, "playing"); // ninguém eliminado
    assert.deepEqual(game.lastAccusation?.answers, errada); // pública
    assert.equal(a.skipNext, true);
    // Vez do Beto; ele anda para uma rua e a vez volta para ele,
    // porque a Ana perde a rodada seguinte.
    assert.equal(game.currentPlayer?.id, b.id);
    game.rollDice(b.id);
    game.move(b.id, game.reachableFor(b).find((id) => id.startsWith("rua-"))!);
    assert.equal(game.currentPlayer?.id, b.id);
    assert.equal(a.skipNext, false);
  });

  test("acusação certa vence e revela a solução", () => {
    const { game, a } = gameWithDice(6);
    const resultado = game.accuse(a.id, { ...game.gameCase.solution });
    assert.equal(resultado.correct, true);
    assert.equal(game.phase, "finished");
    assert.equal(game.winnerId, a.id);
    assert.equal(game.publicState().solutionText, game.gameCase.solutionText);
  });

  test("não acusa fora da Casa de Holmes nem com resposta faltando", () => {
    const { game, a, b } = gameWithDice(6, 6);
    assert.throws(() => game.accuse(a.id, { assassino: "Clara Vane" }), GameError);
    game.rollDice(a.id);
    const destino = game
      .reachableFor(a)
      .filter((id) => MAP.locations.some((l) => l.id === id) && id !== "holmes")[0];
    game.move(a.id, destino);
    game.decideLock(a.id, false);
    // Agora é a vez do Beto; Ana não pode acusar de onde está.
    assert.throws(() => game.accuse(a.id, { ...game.gameCase.solution }), GameError);
    assert.equal(game.currentPlayer?.id, b.id);
  });
});

describe("lobby", () => {
  test("mínimo de 2, máximo de 6, reconexão pelo token", () => {
    const game = new Game("TEST");
    const a = game.addPlayer("Ana");
    assert.throws(() => game.startBriefing(), GameError);
    game.addPlayer("Beto");
    for (const nome of ["C", "D", "E", "F"]) game.addPlayer(nome);
    assert.throws(() => game.addPlayer("Gabi"), GameError);
    const deNovo = game.addPlayer("Ana", undefined, a.token);
    assert.equal(deNovo.id, a.id);
    assert.equal(game.players.length, 6);
  });
});

describe("dados e tabuleiro (fase 2)", () => {
  test("2 dados de 6, movimento ATÉ a soma (alcance, não obrigação)", () => {
    const { game, a } = gameWithDice(6, 6);
    const rolagem = game.rollDice(a.id);
    assert.equal(rolagem.sum, 12);
    // Bar fica a 7 casas neste novo traçado; pode parar nele mesmo tendo tirado 12.
    assert.equal(distanceBetween("holmes", "bar"), 7);
    game.move(a.id, "bar");
    assert.equal(a.position, "bar");
    // O caminho casa a casa fica público para animar o peão na TV.
    assert.equal(game.lastMove?.path[0], "holmes");
    assert.equal(game.lastMove?.path[game.lastMove.path.length - 1], "bar");
    assert.equal(game.lastMove?.path.length, 8);
    assert.equal(game.publicState().lastRoll?.sum, 12);
  });

  test("destinos da ficha vêm detalhados, locais e ruas, sem mapa", () => {
    const { game, a } = gameWithDice(6, 6);
    game.rollDice(a.id);
    const destinos = game.privateState(a).destinations;
    assert.ok(destinos.length > 0);
    const bar = destinos.find((d) => d.id === "bar");
    assert.equal(bar?.kind, "location");
    assert.equal(bar?.name, "Bar");
    assert.equal(bar?.distance, 7);
    const rua = destinos.find((d) => d.kind === "street");
    assert.ok(rua?.name.startsWith("Rua perto de"));
    assert.ok(rua?.direction.length > 0);
    // Destinos acendem no tabuleiro da TV (público, sem vazar pista).
    assert.ok(game.publicState().reachableHighlight.includes("bar"));
  });

  test("referência é o tabuleiro: casas mapeadas sobre a pintura", () => {
    const { board, streets, locations, nodes, adjacency } = MAP;
    assert.equal(board.width, 1920);
    assert.equal(board.height, 1080);
    assert.equal(board.image, "/tabuleiro.webp");
    assert.ok(streets.length > 90, "casas do caminho em quantidade de cidade");
    // O estado público leva o grafo e a imagem para a TV desenhar.
    const { game } = gameWithDice(6, 6);
    assert.equal(game.publicState().map.board.width, 1920);
    assert.equal(game.publicState().map.board.image, "/tabuleiro.webp");
    assert.ok(game.publicState().map.streets.length > 90);
    // Ruas pintadas variando de direção: diagonais e curvas de verdade.
    const porId = new Map(nodes.map((n) => [n.id, n]));
    let diagonais = 0;
    let arestas = 0;
    for (const [a, vizinhos] of Object.entries(adjacency)) {
      for (const b of vizinhos) {
        if (a >= b) continue;
        arestas++;
        const dx = Math.abs(porId.get(a)!.x - porId.get(b)!.x);
        const dy = Math.abs(porId.get(a)!.y - porId.get(b)!.y);
        if (dx > 15 && dy > 15) diagonais++;
      }
    }
    assert.ok(diagonais >= 20, `trechos diagonais da pintura (${diagonais}/${arestas})`);
    const angulos = new Set(streets.map((c) => Math.round(c.angle / 15) * 15));
    assert.ok(angulos.size >= 8, "marcadores girando com a direção das ruas pintadas");
    // Entradas nas setinhas pintadas: casa de rua encostada no bloco.
    for (const loc of locations) {
      assert.ok(loc.entranceHouseIds.length >= 1);
      for (const id of loc.entranceHouseIds) {
        assert.ok(streets.some((c) => c.id === id), `entrada de ${loc.id} é casa de rua`);
      }
      const d = Math.hypot(
        loc.entranceHouse.x - loc.entrances[0].x,
        loc.entranceHouse.y - loc.entrances[0].y,
      );
      assert.ok(d <= 5, `entrada principal de ${loc.id} está na setinha pintada`);
    }
    // Nenhum salto de peão desproporcional entre casas vizinhas.
    for (const [a, vizinhos] of Object.entries(adjacency)) {
      for (const b of vizinhos) {
        const na = porId.get(a)!;
        const nb = porId.get(b)!;
        if (na.kind === "street" && nb.kind === "street") {
          assert.ok(Math.hypot(na.x - nb.x, na.y - nb.y) <= 160, `salto ${a}->${b}`);
        }
      }
    }
    // Distâncias com ritmo para 2 dados (média 7): vizinhos numa rolagem
    // boa, o lado oeste é travessia de algumas rodadas.
    assert.ok(distanceBetween("holmes", "bar") <= 7);
    assert.ok(distanceBetween("holmes", "scotlandyard") <= 7);
    assert.ok(distanceBetween("holmes", "farmacia") <= 9);
    assert.ok(distanceBetween("holmes", "hotel") <= 10);
    assert.ok(distanceBetween("holmes", "museu") >= 18);
    assert.ok(distanceBetween("holmes", "parque") >= 14);
  });

  test("celular é ficha sem mapa; tabuleiro só na TV", () => {
    const jogarHtml = readFileSync(new URL("../public/jogar.html", import.meta.url), "utf8");
    const jogarJs = readFileSync(new URL("../public/jogar.js", import.meta.url), "utf8");
    const tvHtml = readFileSync(new URL("../public/tv.html", import.meta.url), "utf8");
    assert.ok(!jogarHtml.includes("board.js"));
    assert.ok(!jogarJs.includes("desenharTabuleiro"));
    assert.ok(!jogarJs.includes('id="mapa"'));
    assert.ok(tvHtml.includes("board.js"));
  });
});
