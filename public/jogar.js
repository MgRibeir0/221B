// Ficha do jogador no celular: SEM mapa (o tabuleiro é a TV). Aqui fica só
// o privado: dados, destinos da jogada como lista tocável, pista, tranca,
// chave mestra, caderneta e acusação. JS conservador.

var app = document.getElementById("app");
var pub = null;
var you = null;
var CORES = ["#b03a2e", "#2471a3", "#229954", "#b7950b", "#7d3c98", "#ca6f1e"];
var corEscolhida = CORES[0];
var mostrandoAcusacao = false;

function salvo(chave) {
  try { return localStorage.getItem(chave); } catch (e) { return null; }
}
function salvar(chave, valor) {
  try { localStorage.setItem(chave, valor); } catch (e) {}
}

var ws = conectarWs(
  function (publico, voce) {
    pub = publico;
    if (voce) {
      you = voce;
      salvar("sy-token", voce.token);
      salvar("sy-codigo", publico.code);
    }
    render();
  },
  function (msg) {
    var el = document.getElementById("erro");
    if (el) mostrarErro(el, msg);
  }
);

// Reconexão automática com o mesmo jogador.
var tokenSalvo = salvo("sy-token");
var codigoSalvo = salvo("sy-codigo");
if (tokenSalvo && codigoSalvo) {
  ws.enviar({ type: "join", code: codigoSalvo, name: salvo("sy-nome") || "Jogador", token: tokenSalvo });
}

function eu() {
  if (!pub || !you) return null;
  return pub.players.filter(function (p) { return p.id === you.playerId; })[0] || null;
}

function renderEntrada() {
  var params = new URLSearchParams(location.search);
  var codigoUrl = (params.get("codigo") || "").toUpperCase();
  app.innerHTML =
    '<div class="erro" id="erro"></div>' +
    '<div class="cartao"><h1>🔍 221B</h1>' +
    "<p>Digite o código que aparece na TV, seu nome e escolha a cor do seu peão.</p>" +
    '<label>Código da partida</label>' +
    '<input id="codigo" maxlength="4" style="text-transform:uppercase;font-size:1.6rem;letter-spacing:.3em;text-align:center" value="' +
    escapar(codigoUrl || codigoSalvo || "") + '">' +
    "<label>Seu nome</label>" +
    '<input id="nome" maxlength="24" value="' + escapar(salvo("sy-nome") || "") + '">' +
    "<label>Cor do peão</label>" +
    '<div class="cores">' +
    CORES.map(function (c) {
      return '<button data-cor="' + c + '" style="background:' + c + '"' +
        (c === corEscolhida ? ' class="sel"' : "") + ' aria-label="cor"></button>';
    }).join("") +
    "</div>" +
    '<div class="acoes"><button id="entrar">Entrar na investigação</button></div>' +
    "</div>";
  app.querySelectorAll("[data-cor]").forEach(function (b) {
    b.addEventListener("click", function () {
      corEscolhida = b.dataset.cor;
      renderEntrada();
    });
  });
  document.getElementById("entrar").addEventListener("click", function () {
    var codigo = document.getElementById("codigo").value.trim().toUpperCase();
    var nome = document.getElementById("nome").value.trim();
    if (!codigo || !nome) {
      mostrarErro(document.getElementById("erro"), "Preencha código e nome.");
      return;
    }
    salvar("sy-nome", nome);
    ws.enviar({ type: "join", code: codigo, name: nome, color: corEscolhida });
  });
}

function cadernetaHtml() {
  if (!you || !you.notebook.length)
    return '<div class="cartao caderneta"><h3>📓 Caderneta</h3><p>Nenhuma pista coletada ainda.</p>' +
      anotacoesHtml() + "</div>";
  return (
    '<div class="cartao caderneta"><h3>📓 Caderneta (' + you.notebook.length + " pistas)</h3>" +
    you.notebook
      .map(function (n) {
        return "<details><summary>" + escapar(n.locationName) + '</summary><div class="pista">' +
          escapar(n.text) + "</div></details>";
      })
      .join("") +
    anotacoesHtml() +
    "</div>"
  );
}

function anotacoesHtml() {
  return (
    "<label>Suas anotações (só você vê)</label>" +
    '<textarea id="anotacoes" placeholder="Suspeitos, horários, contradições…">' +
    escapar(salvo("sy-anotacoes") || "") +
    "</textarea>"
  );
}

function ligarAnotacoes() {
  var el = document.getElementById("anotacoes");
  if (el)
    el.addEventListener("input", function () {
      salvar("sy-anotacoes", el.value);
    });
}

function acusacaoHtml() {
  return (
    '<div class="cartao"><h3>⚖️ Acusação na Casa de Holmes</h3>' +
    "<p>Se errar, a acusação fica pública na TV e você perde a próxima rodada.</p>" +
    pub.case.questions
      .map(function (q) {
        return (
          "<label>" + escapar(q.label) + "</label>" +
          '<select id="resp-' + q.id + '">' +
          '<option value="">— escolha —</option>' +
          q.options
            .map(function (o) { return '<option value="' + escapar(o) + '">' + escapar(o) + "</option>"; })
            .join("") +
          "</select>"
        );
      })
      .join("") +
    '<div class="acoes" style="margin-top:1rem">' +
    '<button id="acusar">Apresentar a solução</button>' +
    '<button id="cancelar-acusacao" class="secundario">Ainda não — voltar</button>' +
    "</div></div>"
  );
}

function destinosHtml() {
  var destinos = you.destinations || [];
  var locais = destinos.filter(function (d) { return d.kind === "location"; });
  var ruas = destinos.filter(function (d) { return d.kind !== "location"; });
  var botao = function (d, classe) {
    var extras = [];
    if (d.locked) extras.push("🔒 trancado");
    if (d.clueRead) extras.push("pista já lida");
    return (
      '<button class="' + classe + '" data-destino="' + d.id + '">' +
      escapar(d.name) +
      " <small>· a " + d.distance + (d.distance === 1 ? " casa" : " casas") +
      (extras.length ? " · " + extras.join(" · ") : "") +
      "</small></button>"
    );
  };
  var html = '<div class="destinos">';
  if (locais.length) {
    html += "<h3>Locais que você alcança</h3>" +
      locais.map(function (d) { return botao(d, ""); }).join("");
  } else {
    html += "<p>Nenhum local ao alcance nesta jogada — avance pelas ruas.</p>";
  }
  if (ruas.length) {
    html +=
      '<details class="ruas"><summary>Parar numa rua (' + ruas.length +
      ' casas)</summary>' +
      ruas
        .map(function (d) {
          return (
            '<button class="rua-btn" data-destino="' + d.id + '">' +
            escapar(d.name) + " <small>· a " + d.distance +
            (d.distance === 1 ? " casa" : " casas") + ", " +
            escapar(d.direction) + "</small></button>"
          );
        })
        .join("") +
      "</details>";
  }
  return html + "</div>";
}

function render() {
  if (!pub || !you || !eu()) {
    renderEntrada();
    return;
  }
  var jogador = eu();
  var html = '<div class="erro" id="erro"></div>';
  html +=
    '<div class="cartao"><span class="peao" style="background:' + jogador.color + '"></span> ' +
    "<b>" + escapar(jogador.name) + "</b> · 🗝️ chave mestra × " + jogador.keys +
    " · pistas: " + you.notebook.length +
    (you.positionName ? "<br><small>Você está em: <b>" + escapar(you.positionName) + "</b> — acompanhe seu peão no tabuleiro da TV.</small>" : "") +
    "</div>";

  if (pub.phase === "lobby") {
    html += '<div class="cartao"><h2>Aguardando começar…</h2><p>Quando todos entrarem, quem está na TV lê o caso e começa. Código: <b>' +
      pub.code + "</b></p></div>";
    app.innerHTML = html;
    return;
  }

  if (pub.phase === "briefing") {
    html += '<div class="cartao"><h2>' + escapar(pub.case.title) + '</h2><p class="historia" style="font-size:1.1rem">' +
      escapar(pub.case.story) + "</p><p>Olhem para a TV: a investigação já vai começar.</p></div>";
    app.innerHTML = html;
    return;
  }

  if (pub.phase === "finished") {
    var vencedor = pub.players.filter(function (p) { return p.id === pub.winnerId; })[0];
    html += '<div class="cartao"><h2>🏆 ' + escapar(vencedor ? vencedor.name : "") +
      ' desvendou o caso!</h2><p class="historia" style="font-size:1.1rem">' +
      escapar(pub.solutionText) + "</p></div>" + cadernetaHtml();
    app.innerHTML = html;
    ligarAnotacoes();
    return;
  }

  // playing
  var daVez = pub.players.filter(function (p) { return p.id === pub.turnPlayerId; })[0];
  if (mostrandoAcusacao && you.canAccuse) {
    html += acusacaoHtml();
  } else if (you.isTurn) {
    mostrandoAcusacao = false;
    if (pub.turnPhase === "roll") {
      html += '<div class="cartao"><h2>Sua vez!</h2><div class="acoes">' +
        '<button id="dado">🎲 Jogar os dados</button>' +
        (you.canAccuse ? '<button id="abrir-acusacao" class="secundario">⚖️ Acusar agora (você está na Casa de Holmes)</button>' : "") +
        "</div></div>";
    } else if (pub.turnPhase === "move") {
      html += '<div class="cartao"><h2>Você pode andar até ' + pub.dice.sum +
        " casas</h2>" + dadosHtml(pub.dice) +
        "<p>Escolha o destino — seu peão anda no tabuleiro da TV para todos verem.</p>" +
        destinosHtml() + "</div>";
    } else if (pub.turnPhase === "clue" && you.pending) {
      html += '<div class="cartao"><h2>Pista — ' + escapar(you.pending.locationName) + "</h2>" +
        '<div class="pista">' + escapar(you.pending.text) + "</div>" +
        "<p>Guardar na caderneta é automático. Quer <b>trancar</b> esta pista? Quem chegar aqui depois só lê usando a chave mestra. Você mantém uma tranca por vez.</p>" +
        '<div class="acoes"><button id="trancar">🔒 Trancar a pista</button>' +
        '<button id="nao-trancar" class="secundario">Deixar aberta e passar a vez</button></div></div>';
    } else if (pub.turnPhase === "key" && you.pending) {
      html += '<div class="cartao"><h2>🔒 ' + escapar(you.pending.locationName) + " está trancado</h2>" +
        "<p>" + escapar(you.pending.lockedByName) + " trancou a pista daqui. Você tem " +
        you.pending.keys + " chave(s) mestra.</p>" +
        '<div class="acoes">' +
        '<button id="usar-chave"' + (you.pending.keys <= 0 ? " disabled" : "") + ">🗝️ Usar a chave mestra e ler</button>" +
        '<button id="sem-chave" class="secundario">Não usar — passar a vez</button></div></div>';
    } else if (pub.turnPhase === "accuse") {
      html += '<div class="cartao"><h2>Você voltou à Casa de Holmes</h2>' +
        "<p>Já desvendou o caso?</p>" +
        '<div class="acoes"><button id="abrir-acusacao">⚖️ Apresentar a solução</button>' +
        '<button id="passar" class="secundario">Ainda não — passar a vez</button></div></div>';
    }
  } else {
    html += '<div class="cartao"><h2>Vez de ' + escapar(daVez ? daVez.name : "") + "</h2>" +
      "<p>Acompanhe pelo tabuleiro na TV. Sua caderneta está aqui embaixo.</p></div>";
  }

  html += cadernetaHtml();
  app.innerHTML = html;
  ligarAnotacoes();

  app.querySelectorAll("[data-destino]").forEach(function (b) {
    b.addEventListener("click", function () {
      ws.enviar({ type: "move", nodeId: b.dataset.destino });
    });
  });
  var ligar = function (id, fn) {
    var el = document.getElementById(id);
    if (el) el.addEventListener("click", fn);
  };
  ligar("dado", function () { ws.enviar({ type: "roll" }); });
  ligar("trancar", function () { ws.enviar({ type: "lock", lock: true }); });
  ligar("nao-trancar", function () { ws.enviar({ type: "lock", lock: false }); });
  ligar("usar-chave", function () { ws.enviar({ type: "use_key", use: true }); });
  ligar("sem-chave", function () { ws.enviar({ type: "use_key", use: false }); });
  ligar("passar", function () { ws.enviar({ type: "pass" }); });
  ligar("abrir-acusacao", function () { mostrandoAcusacao = true; render(); });
  ligar("cancelar-acusacao", function () { mostrandoAcusacao = false; render(); });
  ligar("acusar", function () {
    var answers = {};
    var faltou = false;
    pub.case.questions.forEach(function (q) {
      var el = document.getElementById("resp-" + q.id);
      answers[q.id] = el ? el.value : "";
      if (!answers[q.id]) faltou = true;
    });
    if (faltou) {
      mostrarErro(document.getElementById("erro"), "Responda às quatro perguntas.");
      return;
    }
    mostrandoAcusacao = false;
    ws.enviar({ type: "accuse", answers: answers });
  });
}

renderEntrada();
