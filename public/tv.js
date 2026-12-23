// Visão da TV: o tabuleiro público. Só botões grandes de anfitrião
// (escolher caso, começar, reiniciar), navegáveis pelo controle remoto.
// Os dados rolam aqui como momento de palco e o peão anda casa a casa.
// JS conservador para o navegador Tizen 2019.

var app = document.getElementById("app");
var pub = null;
var posicoesExibidas = {}; // playerId -> nodeId (durante a animação)
var ultimoMovimento = 0; // carimbo do lastMove já animado
var animando = false;
var ultimaRolagem = 0;
var dadosExibidos = null; // {a,b,sum} durante/depois da rolagem

function codigoDaUrl() {
  // Parser simples: URLSearchParams não existe em alguns navegadores antigos de TV.
  var query = (location.search || "").replace(/^\\?/, "").split("&");
  for (var i = 0; i < query.length; i++) {
    var par = query[i].split("=");
    if (decodeURIComponent((par[0] || "").replace(/\\+/g, " ")) === "codigo")
      return decodeURIComponent((par.slice(1).join("=") || "").replace(/\\+/g, " ")).toUpperCase();
  }
  return "";
}

function mostrarConexao(texto) {
  var el = document.getElementById("conexao-status");
  if (el) el.innerHTML = escapar(texto);
}

app.innerHTML =
  '<div class="centro-fundo"><div class="centro"><div class="cartao">' +
  '<h1>🔍 221B — Investigação em Londres</h1>' +
  '<p id="conexao-status">Conectando ao servidor do jogo…</p>' +
  '<p>Se esta mensagem não desaparecer, confira se o servidor está ligado e se a TV está na mesma rede Wi-Fi.</p>' +
  '</div></div></div>';

var ws = conectarWs(
  function (publico) {
    pub = publico;
    render();
  },
  function (msg) {
    var el = document.getElementById("erro");
    if (el) mostrarErro(el, msg);
    else {
      var statusEl = document.getElementById("conexao-status");
      if (statusEl) statusEl.innerHTML = escapar(msg);
    }
  },
  function (texto) { mostrarConexao(texto); }
);

// Recupera a partida se a página da TV recarregar (sem depender de URLSearchParams).
var codigoSalvo = null;
try { codigoSalvo = localStorage.getItem("sy-codigo-tv"); } catch (e) {}
var codigoUrl = codigoDaUrl();
if (codigoUrl) ws.enviar({ type: "tv_join", code: codigoUrl });
else if (codigoSalvo) ws.enviar({ type: "tv_join", code: codigoSalvo });
else ws.enviar({ type: "tv_create" });

function chipsJogadores() {
  if (!pub.players.length) return "<p>Aguardando jogadores entrarem pelo celular…</p>";
  return (
    '<div class="jogadores">' +
    pub.players
      .map(function (p) {
        var extras = [];
        if (pub.phase === "playing" || pub.phase === "finished") {
          extras.push("🗝️×" + p.keys);
          extras.push("pistas: " + p.cluesCollected);
        }
        if (!p.connected) extras.push("desconectado");
        if (p.skipNext) extras.push("perde a próxima rodada");
        return (
          '<span class="jogador-chip"><span class="peao" style="background:' +
          p.color +
          '"></span>' +
          escapar(p.name) +
          (extras.length ? " <small>(" + extras.join(" · ") + ")</small>" : "") +
          "</span>"
        );
      })
      .join("") +
    "</div>"
  );
}

function logHtml() {
  return (
    '<div class="log">' +
    pub.log
      .slice(-4)
      .map(function (e) {
        return '<div class="' + e.kind + '">' + escapar(e.text) + "</div>";
      })
      .join("") +
    "</div>"
  );
}

// Rolagem dos dados como momento de palco: as faces giram e assentam.
function animarDados(rolagem) {
  var el = document.getElementById("dados-palco");
  if (!el) return;
  var giros = 0;
  var timer = setInterval(function () {
    giros++;
    if (giros >= 9) {
      clearInterval(timer);
      dadosExibidos = { a: rolagem.a, b: rolagem.b, sum: rolagem.sum };
      el.innerHTML = dadosHtml(dadosExibidos);
      return;
    }
    el.innerHTML = dadosHtml({
      a: 1 + Math.floor(Math.random() * 6),
      b: 1 + Math.floor(Math.random() * 6),
      sum: "?",
    });
  }, 75);
}

// Peão andando casa a casa pelo caminho que o servidor calculou.
function animarPeao(movimento) {
  var mapaEl = document.getElementById("mapa");
  if (!mapaEl || !movimento.path || movimento.path.length < 2) return;
  animando = true;
  var passo = 0;
  posicoesExibidas[movimento.playerId] = movimento.path[0];
  var timer = setInterval(function () {
    passo++;
    if (passo >= movimento.path.length) {
      clearInterval(timer);
      delete posicoesExibidas[movimento.playerId];
      animando = false;
      if (pub) desenharTabuleiro(mapaEl, pub, posicoesExibidas);
      return;
    }
    posicoesExibidas[movimento.playerId] = movimento.path[passo];
    if (pub) desenharTabuleiro(mapaEl, pub, posicoesExibidas);
  }, 210);
}

function render() {
  if (!pub) return;
  try { localStorage.setItem("sy-codigo-tv", pub.code); } catch (e) {}
  var html = '<div class="erro" id="erro"></div>';

  if (pub.phase === "lobby") {
    var opcoes = pub.cases
      .map(function (c) {
        return (
          '<option value="' + c.id + '"' + (c.id === pub.caseId ? " selected" : "") + ">" +
          escapar(c.title) + " — " + c.difficulty + ", ~" + c.estimatedMinutes + " min</option>"
        );
      })
      .join("");
    html +=
      '<div class="centro-fundo"><div class="centro"><div class="cartao">' +
      "<h1>🔍 221B — Investigação em Londres</h1>" +
      "<p>No celular, abra o endereço do jogo (<b>/jogar</b>) e digite o código da partida:</p>" +
      '<div class="codigo-grande">' + pub.code + "</div>" +
      "<h3>Jogadores (" + pub.players.length + "/6)</h3>" +
      chipsJogadores() +
      '<h3 style="margin-top:1rem">Caso</h3>' +
      '<select id="caso">' + opcoes + "</select>" +
      '<button id="comecar"' + (pub.players.length < 2 ? " disabled" : "") +
      ">Ler o caso e começar</button>" +
      (pub.players.length < 2 ? "<p><small>São necessários pelo menos 2 jogadores.</small></p>" : "") +
      "</div></div></div>";
    app.innerHTML = html;
    document.getElementById("caso").addEventListener("change", function (ev) {
      ws.enviar({ type: "host_select_case", caseId: ev.target.value });
    });
    document.getElementById("comecar").addEventListener("click", function () {
      ws.enviar({ type: "host_start_briefing" });
    });
    return;
  }

  if (pub.phase === "briefing") {
    html +=
      '<div class="centro-fundo"><div class="centro"><div class="cartao">' +
      "<h1>" + escapar(pub.case.title) + "</h1>" +
      '<p class="historia">' + escapar(pub.case.story) + "</p>" +
      '<p class="perguntas"><b>Para desvendar:</b> ' +
      pub.case.questions.map(function (q) { return escapar(q.label); }).join(" · ") +
      "</p>" +
      chipsJogadores() +
      '<p style="margin-top:1rem"><button id="investigar">Começar a investigação</button></p>' +
      "</div></div></div>";
    app.innerHTML = html;
    document.getElementById("investigar").addEventListener("click", function () {
      ws.enviar({ type: "host_begin" });
    });
    return;
  }

  // playing / finished: a pintura é o tabuleiro em tela cheia e a
  // interface entra em painéis discretos nas bordas, sem cobrir a cidade.
  var daVez = pub.players.filter(function (p) { return p.id === pub.turnPlayerId; })[0];
  var vencedor = pub.players.filter(function (p) { return p.id === pub.winnerId; })[0];

  var painelVez =
    '<div class="painel painel-vez"><div class="caso-titulo">' +
    escapar(pub.case.title) + "</div>" +
    (daVez
      ? '<p class="vez"><span class="peao" style="background:' + daVez.color +
        '"></span> Vez de ' + escapar(daVez.name) + "</p>"
      : "") +
    "<small>Código da partida: <b>" + pub.code + "</b></small></div>";

  var painelDados =
    '<div class="painel painel-dados"><div id="dados-palco">' +
    (pub.dice ? dadosHtml(pub.dice) : dadosExibidos ? dadosHtml(dadosExibidos) : "<small>Dados</small>") +
    "</div></div>";

  var acusacao = "";
  if (pub.lastAccusation) {
    var a = pub.lastAccusation;
    acusacao =
      "<h3>" + (a.correct ? "✅ Acusação correta" : "❌ Acusação errada") +
      " — " + escapar(a.playerName) + "</h3>" +
      pub.case.questions
        .map(function (q) {
          return "<div>" + escapar(q.label) + " <b>" + escapar(a.answers[q.id] || "") + "</b></div>";
        })
        .join("") +
      (a.correct ? "" : "<p><small>Algo aí está errado — mas não dizemos o quê. " +
        escapar(a.playerName) + " perde a próxima rodada.</small></p>");
  }

  var painelCaso =
    '<div class="painel painel-caso"><h3>Para desvendar</h3>' +
    '<p class="perguntas">' +
    pub.case.questions.map(function (q) { return escapar(q.label); }).join("<br>") +
    "</p>" + chipsJogadores() + acusacao + "</div>";

  var painelLog =
    '<div class="painel painel-log"><h3>Diário da investigação</h3>' + logHtml() + "</div>";

  var fim = "";
  if (pub.phase === "finished" && vencedor) {
    fim =
      '<div class="cartao fim-overlay"><h2>🏆 ' + escapar(vencedor.name) +
      " desvendou o caso!</h2>" +
      '<p class="historia">' + escapar(pub.solutionText) + "</p>" +
      '<button id="nova">Nova partida</button></div>';
  }

  html +=
    '<div class="tela-cheia"><div id="mapa"></div>' +
    painelVez + painelDados + painelCaso + painelLog + fim + "</div>";
  app.innerHTML = html;
  desenharTabuleiro(document.getElementById("mapa"), pub, posicoesExibidas);

  // Momentos de palco: dados novos giram; movimento novo anda casa a casa.
  if (pub.lastRoll && pub.lastRoll.at !== ultimaRolagem) {
    ultimaRolagem = pub.lastRoll.at;
    animarDados(pub.lastRoll);
  }
  if (pub.lastMove && pub.lastMove.at !== ultimoMovimento && !animando) {
    ultimoMovimento = pub.lastMove.at;
    animarPeao(pub.lastMove);
  }

  var nova = document.getElementById("nova");
  if (nova)
    nova.addEventListener("click", function () {
      ws.enviar({ type: "host_reset" });
    });
}
