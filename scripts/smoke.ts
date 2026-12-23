// Teste de fumaça: sobe o servidor real e simula TV + 2 jogadores por
// WebSocket, do lobby até uma acusação errada (com penalidade) e uma certa.
// Uso: bun run smoke        (servidor Bun, no PC)
//      bun run smoke:node   (servidor Node compilado, como no Termux)

const RUNTIME = process.argv[2] === "node" ? "node" : "bun";
const PORT = 3457;
const proc = Bun.spawn(
  RUNTIME === "node" ? ["node", "servidor.js"] : ["bun", "run", "src/server.ts"],
  {
    env: { ...process.env, PORT: String(PORT), HOST: "127.0.0.1" },
    stdout: "pipe",
    stderr: "pipe",
  },
);
console.log("Runtime do servidor:", RUNTIME);

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

class Cliente {
  ws: WebSocket;
  ultimo: any = null;
  erros: string[] = [];
  constructor(public nome: string) {
    this.ws = new WebSocket(`ws://127.0.0.1:${PORT}/ws`);
    this.ws.onmessage = (ev) => {
      const msg = JSON.parse(String(ev.data));
      if (msg.type === "state") this.ultimo = msg;
      if (msg.type === "error") this.erros.push(msg.message);
    };
  }
  async abrir() {
    while (this.ws.readyState !== WebSocket.OPEN) await sleep(20);
  }
  enviar(msg: any) {
    this.ws.send(JSON.stringify(msg));
  }
  async esperar(cond: (c: Cliente) => boolean, descricao: string) {
    for (let i = 0; i < 200; i++) {
      if (this.ultimo && cond(this)) return;
      await sleep(25);
    }
    throw new Error(`${this.nome}: timeout esperando ${descricao}. Erros: ${this.erros.join("; ")}`);
  }
}

function assert(cond: boolean, msg: string) {
  if (!cond) throw new Error("FALHOU: " + msg);
  console.log("  ✓", msg);
}

try {
  // Espera o servidor responder HTTP.
  for (let i = 0; ; i++) {
    try {
      const r = await fetch(`http://127.0.0.1:${PORT}/tv`);
      if (r.ok) break;
    } catch {}
    if (i > 100) throw new Error("servidor não subiu");
    await sleep(50);
  }
  console.log("Servidor no ar na porta", PORT);

  // Fase 2: tabuleiro só na TV; a ficha do celular não tem mapa.
  const tvHtml = await (await fetch(`http://127.0.0.1:${PORT}/tv`)).text();
  const jogarHtml = await (await fetch(`http://127.0.0.1:${PORT}/jogar`)).text();
  const jogarJs = await (await fetch(`http://127.0.0.1:${PORT}/jogar.js`)).text();
  assert(tvHtml.includes("board.js"), "TV carrega o tabuleiro");
  assert(!jogarHtml.includes("board.js"), "celular não carrega o tabuleiro");
  assert(!jogarJs.includes("desenharTabuleiro"), "ficha do celular sem mapa");

  // A referência aprovada é o tabuleiro, servida localmente (sem
  // internet na partida) e desenhada em tela cheia na TV.
  const boardJs = await (await fetch(`http://127.0.0.1:${PORT}/board.js`)).text();
  assert(boardJs.includes("board.image"), "tabuleiro desenha a pintura de referência");
  assert(!boardJs.includes("/locais/"), "tabuleiro não usa mais ilustrações soltas");
  const img = await fetch(`http://127.0.0.1:${PORT}/tabuleiro.webp`);
  assert(img.ok && (img.headers.get("content-type") ?? "").includes("image/webp"), "imagem do tabuleiro servida");
  assert((await img.arrayBuffer()).byteLength > 100000, "imagem do tabuleiro com conteúdo");

  const tv = new Cliente("TV");
  const ana = new Cliente("Ana");
  const beto = new Cliente("Beto");
  await Promise.all([tv.abrir(), ana.abrir(), beto.abrir()]);

  tv.enviar({ type: "tv_create" });
  await tv.esperar((c) => c.ultimo.public.phase === "lobby", "lobby na TV");
  const codigo = tv.ultimo.public.code;
  console.log("Código da partida:", codigo);

  // Casas mapeadas sobre as ruas pintadas: grafo com diagonais e curvas.
  const mapa = tv.ultimo.public.map;
  const porId = new Map(mapa.nodes.map((n: any) => [n.id, n]));
  const diagonais = mapa.edges.filter(([a, b]: [string, string]) => {
    const na: any = porId.get(a);
    const nb: any = porId.get(b);
    return Math.abs(na.x - nb.x) > 15 && Math.abs(na.y - nb.y) > 15;
  }).length;
  assert(mapa.board.width === 1920 && mapa.board.image === "/tabuleiro.webp", "tabuleiro é a pintura 1920x1080");
  assert(mapa.streets.length > 90, `casas mapeadas sobre a pintura (${mapa.streets.length})`);
  assert(diagonais >= 20, `ruas diagonais e curvas no grafo (${diagonais} trechos)`);

  ana.enviar({ type: "join", code: codigo, name: "Ana", color: "#b03a2e" });
  beto.enviar({ type: "join", code: codigo, name: "Beto", color: "#2471a3" });
  await tv.esperar((c) => c.ultimo.public.players.length === 2, "2 jogadores no lobby");
  assert(true, "TV + 2 jogadores entraram");

  tv.enviar({ type: "host_start_briefing" });
  await tv.esperar((c) => c.ultimo.public.phase === "briefing", "leitura do caso");
  assert(tv.ultimo.public.case.story.length > 100, "história do caso chegou na TV");
  assert(
    tv.ultimo.public.solution === null && tv.ultimo.public.solutionText === null,
    "solução não vazou para a TV",
  );

  tv.enviar({ type: "host_begin" });
  await ana.esperar((c) => c.ultimo.public.phase === "playing", "investigação começou");

  // Joga turnos de verdade: 2 dados, movimento até a soma para um local,
  // decisão de tranca/chave, até alguém coletar pista e trancar.
  const jogadores = [ana, beto];
  let trancou = false;
  let leuPista = false;
  for (let turno = 0; turno < 30 && !(trancou && leuPista); turno++) {
    const pub = tv.ultimo.public;
    const daVez = jogadores.find((j) => j.ultimo?.you?.playerId === pub.turnPlayerId)!;
    daVez.enviar({ type: "roll" });
    await daVez.esperar((c) => c.ultimo.public.turnPhase === "move", "dados jogados");
    const dados = daVez.ultimo.public.dice;
    assert(
      dados && dados.a >= 1 && dados.a <= 6 && dados.b >= 1 && dados.b <= 6 &&
        dados.sum === dados.a + dados.b,
      `2 dados de 6 rolados (${dados?.a} + ${dados?.b} = ${dados?.sum})`,
    );
    assert(
      Array.isArray(daVez.ultimo.you.destinations) &&
        daVez.ultimo.you.destinations.length > 0,
      "destinos da jogada chegam como lista para a ficha",
    );
    const alcancaveis: string[] = daVez.ultimo.you.reachable;
    const locais = alcancaveis.filter((id) =>
      pub.map.locations.some((l: any) => l.id === id) && id !== "holmes",
    );
    const destino = locais[0] ?? alcancaveis[0];
    daVez.enviar({ type: "move", nodeId: destino });
    await sleep(120);
    const fase = tv.ultimo.public.turnPhase;
    if (fase === "clue") {
      leuPista = true;
      const outro = jogadores.find((j) => j !== daVez)!;
      assert(
        !JSON.stringify(outro.ultimo).includes(daVez.ultimo.you.pending.text.slice(0, 40)),
        "pista privada não vazou para o outro jogador",
      );
      daVez.enviar({ type: "lock", lock: !trancou });
      if (!trancou) trancou = true;
    } else if (fase === "key") {
      daVez.enviar({ type: "use_key", use: true });
      await sleep(120);
      if (tv.ultimo.public.turnPhase === "clue") daVez.enviar({ type: "lock", lock: false });
    } else if (fase === "accuse") {
      daVez.enviar({ type: "pass" });
    }
    await sleep(120);
  }
  assert(leuPista, "jogador leu pista privada ao chegar num local");
  assert(trancou, "pista foi trancada");

  // Traz quem estiver na vez de volta para Holmes acusando errado e depois
  // certo. Para simplificar, espera a vez de um jogador que esteja em
  // Holmes ou anda até lá quando os dados permitirem.
  async function acusar(cliente: Cliente, answers: Record<string, string>) {
    cliente.enviar({ type: "accuse", answers });
    await sleep(200);
  }
  const errada = {
    assassino: "Clara Vane",
    arma: "Digitalis em excesso",
    motivo: "Receber a herança",
    local: "Parque",
  };
  // A solução certa é conhecida do script porque ele lê o mesmo código do
  // caso — num jogo real, nenhum cliente a recebe antes do fim.
  const { CASES } = await import("../src/cases.ts");
  const certa = { ...CASES[0].solution };

  let acusouErrado = false;
  let venceu = false;
  for (let turno = 0; turno < 60 && !venceu; turno++) {
    const pub = tv.ultimo.public;
    if (pub.phase === "finished") break;
    const daVez = jogadores.find((j) => j.ultimo?.you?.playerId === pub.turnPlayerId)!;
    const eu = pub.players.find((p: any) => p.id === pub.turnPlayerId);
    if (eu.position === "holmes" && pub.turnPhase === "roll") {
      if (!acusouErrado) {
        await acusar(daVez, errada);
        acusouErrado = true;
        assert(tv.ultimo.public.lastAccusation?.correct === false, "acusação errada ficou pública na TV");
        assert(tv.ultimo.public.phase === "playing", "ninguém foi eliminado");
      } else {
        await acusar(daVez, certa);
        venceu = tv.ultimo.public.phase === "finished";
      }
      continue;
    }
    daVez.enviar({ type: "roll" });
    await daVez.esperar((c) => c.ultimo.public.turnPhase === "move", "dados");
    const alc: string[] = daVez.ultimo.you.reachable;
    // Prefere voltar para Holmes; senão anda para qualquer casa.
    const destino = alc.includes("holmes") ? "holmes" : alc[alc.length - 1];
    daVez.enviar({ type: "move", nodeId: destino });
    await sleep(120);
    const fase = tv.ultimo.public.turnPhase;
    if (fase === "clue") daVez.enviar({ type: "lock", lock: false });
    else if (fase === "key") {
      daVez.enviar({ type: "use_key", use: false });
    } else if (fase === "accuse") {
      if (!acusouErrado) {
        await acusar(daVez, errada);
        acusouErrado = true;
        assert(tv.ultimo.public.lastAccusation?.correct === false, "acusação errada ficou pública na TV");
      } else {
        await acusar(daVez, certa);
        venceu = tv.ultimo.public.phase === "finished";
      }
    }
    await sleep(120);
  }
  assert(acusouErrado, "houve acusação errada com penalidade");
  assert(venceu, "acusação certa encerrou a partida");
  assert(
    typeof tv.ultimo.public.solutionText === "string" && tv.ultimo.public.solutionText.length > 100,
    "solução revelada na TV no fim",
  );
  console.log("\nTeste de fumaça OK: lobby → caso → turnos → pista/tranca → acusação errada → vitória.");
} finally {
  proc.kill();
}
