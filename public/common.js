// Utilitários compartilhados entre TV e celular. JS conservador de
// propósito: a TV é uma Samsung Tizen 2019, sem sintaxe recente.

function conectarWs(aoEstado, aoErro, aoStatus) {
  var proto = location.protocol === "https:" ? "wss" : "ws";
  var ws;
  var fila = [];
  var conectado = false;

  function status(texto) {
    if (aoStatus) aoStatus(texto);
  }

  try {
    ws = new WebSocket(proto + "://" + location.host + "/ws");
  } catch (e) {
    status("Não foi possível abrir a conexão WebSocket.");
    aoErro("Falha ao iniciar a conexão com o servidor: " + (e.message || e));
    return {
      enviar: function () {},
      estado: function () { return "ERROR"; }
    };
  }

  ws.onopen = function () {
    conectado = true;
    status("Conectado ao servidor.");
    while (fila.length) {
      try { ws.send(JSON.stringify(fila.shift())); } catch (e) {
        aoErro("Não foi possível enviar os dados ao servidor.");
        break;
      }
    }
  };

  ws.onmessage = function (ev) {
    var msg;
    try { msg = JSON.parse(ev.data); }
    catch (e) {
      aoErro("O servidor enviou uma resposta inválida.");
      return;
    }
    if (msg.type === "state") aoEstado(msg.public, msg.you);
    else if (msg.type === "error") aoErro(msg.message);
  };

  ws.onerror = function () {
    status("Falha de conexão.");
    aoErro("Não foi possível conectar ao servidor. Confira o endereço e se o servidor está ligado.");
  };

  ws.onclose = function () {
    conectado = false;
    status("Conexão encerrada.");
    aoErro("Conexão perdida. Recarregue a página para reconectar.");
  };

  return {
    enviar: function (msg) {
      if (conectado && ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify(msg));
      } else if (ws.readyState === WebSocket.CONNECTING) {
        fila.push(msg);
      } else {
        aoErro("A conexão com o servidor não está disponível. Recarregue a página.");
      }
    },
    estado: function () { return ws.readyState; }
  };
}

function mostrarErro(el, texto) {
  el.textContent = texto;
  el.style.display = "block";
  clearTimeout(el._t);
  el._t = setTimeout(function () { el.style.display = "none"; }, 6000);
}

function escapar(s) {
  return String(s).replace(/[&<>"']/g, function (c) {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
  });
}

// Face de um dado desenhada com pontinhos (sem depender de fonte de emoji).
var PONTOS_DADO = {
  1: [[50, 50]],
  2: [[28, 28], [72, 72]],
  3: [[26, 26], [50, 50], [74, 74]],
  4: [[28, 28], [72, 28], [28, 72], [72, 72]],
  5: [[26, 26], [74, 26], [50, 50], [26, 74], [74, 74]],
  6: [[28, 22], [72, 22], [28, 50], [72, 50], [28, 78], [72, 78]],
};

function dadoHtml(valor, classe) {
  var pontos = PONTOS_DADO[valor] || [];
  var html = '<span class="dado-face' + (classe ? " " + classe : "") + '">';
  for (var i = 0; i < pontos.length; i++) {
    html +=
      '<span class="pip" style="left:' + pontos[i][0] + "%;top:" + pontos[i][1] + '%"></span>';
  }
  return html + "</span>";
}

function dadosHtml(dados, classe) {
  if (!dados) return "";
  return (
    '<div class="dados">' +
    dadoHtml(dados.a, classe) +
    '<span class="dados-mais">+</span>' +
    dadoHtml(dados.b, classe) +
    '<span class="dados-mais">=</span>' +
    '<span class="dados-soma">' + dados.sum + "</span>" +
    "</div>"
  );
}
