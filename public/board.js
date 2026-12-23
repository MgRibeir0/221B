// Tabuleiro da TV: a imagem de referência aprovada É o tabuleiro
// (decisão do Matheus em 23/12/2026). A pintura vai em tela cheia e o
// jogo é desenhado por cima dela, nas coordenadas mapeadas em
// src/map.ts: destinos acesos, cadeados e peões cônicos. Placas e setinhas já
// estão na pintura e não são duplicadas. JS conservador (Tizen 2019).

function ret(x, y, w, h, fill, extra) {
  return (
    '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h +
    '" fill="' + fill + '"' + (extra || "") + "/>"
  );
}

function pontosSvg(points) {
  var s = "";
  for (var i = 0; i < points.length; i++) {
    s += (i ? " " : "") + points[i][0] + "," + points[i][1];
  }
  return s;
}

// Marcador de casa sobre a rua pintada: pedra clara semitransparente, na
// mesma luz da pintura, contorno nítido (grade bem definida) girando
// junto com a direção da rua. Discreto o bastante para não parecer
// adesivo, definido o bastante para contar as casas do sofá.
// As casas já estão pintadas na imagem: nada é desenhado sobre elas,
// só um realce pequeno nos destinos alcançáveis.
function casaSvg(casa) {
  return (
    '<circle class="destino-aceso" cx="' + casa.x + '" cy="' + casa.y +
    '" r="15" fill="rgba(232,185,62,.75)" stroke="#fff6e0" stroke-width="3"/>'
  );
}

function peaoSvg(x, y, cor, inicial, daVez) {
  var svg = "";
  if (daVez) {
    svg +=
      '<ellipse class="halo-vez" cx="' + x + '" cy="' + (y + 30) + '" rx="37" ry="13" ' +
      'fill="none" stroke="#e8b93e" stroke-width="6"/>';
  }
  svg +=
    '<ellipse cx="' + x + '" cy="' + (y + 31) + '" rx="26" ry="10" fill="rgba(0,0,0,.45)"/>' +
    '<path d="M' + (x - 24) + "," + (y + 30) + " Q" + (x - 16) + "," + (y - 10) + " " +
    (x - 9) + "," + (y - 22) + " L" + (x + 9) + "," + (y - 22) + " Q" + (x + 16) +
    "," + (y - 10) + " " + (x + 24) + "," + (y + 30) + ' Z" fill="' + cor +
    '" stroke="#fff6e0" stroke-width="3.5"/>' +
    '<circle cx="' + x + '" cy="' + (y - 32) + '" r="16" fill="' + cor +
    '" stroke="#fff6e0" stroke-width="3.5"/>' +
    '<text x="' + x + '" y="' + (y + 19) + '" text-anchor="middle" font-family="Georgia, serif" ' +
    'font-weight="bold" font-size="23" fill="#ffffff">' + escapar(inicial) + "</text>";
  return svg;
}

function cadeadoSvg(loc, corDono) {
  var x = loc.lock.x;
  var y = loc.lock.y;
  return (
    '<circle cx="' + x + '" cy="' + y + '" r="27" fill="' + corDono +
    '" stroke="#fff6e0" stroke-width="4.5"/>' +
    '<path d="M' + (x - 10) + "," + (y - 2) + " v-7 a10,10 0 0 1 20,0 v7" +
    '" fill="none" stroke="#fff6e0" stroke-width="5"/>' +
    ret(x - 13, y - 3, 26, 21, "#fff6e0", ' rx="3"') +
    '<circle cx="' + x + '" cy="' + (y + 7) + '" r="4" fill="#2b2118"/>'
  );
}

// Desenha o tabuleiro inteiro. posicoesExibidas (opcional) permite à TV
// animar o peão casa a casa sem mudar o estado real da partida.
function desenharTabuleiro(el, pub, posicoesExibidas) {
  var board = pub.map.board;
  var nodes = {};
  var i, j;
  for (i = 0; i < pub.map.nodes.length; i++) nodes[pub.map.nodes[i].id] = pub.map.nodes[i];

  var alcancaveis = {};
  var listaAlc = pub.reachableHighlight || [];
  for (i = 0; i < listaAlc.length; i++) alcancaveis[listaAlc[i]] = true;

  var svg =
    '<svg class="tabuleiro" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 ' +
    board.width + " " + board.height +
    '" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Tabuleiro de Londres">';

  // A pintura aprovada, em tela cheia: ela é o tabuleiro.
  svg +=
    '<image href="' + board.image + '" xlink:href="' + board.image +
    '" x="0" y="0" width="' + board.width + '" height="' + board.height +
    '" preserveAspectRatio="none"/>';

  // Destinos que são locais acendendo sobre o bloco pintado.
  for (i = 0; i < pub.map.locations.length; i++) {
    var locAlc = pub.map.locations[i];
    if (!alcancaveis[locAlc.id]) continue;
    svg +=
      '<polygon points="' + pontosSvg(locAlc.block) +
      '" class="destino-aceso" fill="rgba(232,185,62,.12)" ' +
      'stroke="#e8b93e" stroke-width="5" stroke-linejoin="round"/>';
  }

  // Casas do caminho sobre as ruas pintadas; destinos acendendo.
  for (i = 0; i < pub.map.streets.length; i++) {
    var casa = pub.map.streets[i];
    if (alcancaveis[casa.id]) svg += casaSvg(casa);
  }

  // Cadeados das pistas trancadas, na cor de quem trancou.
  for (i = 0; i < pub.map.locations.length; i++) {
    var locLock = pub.map.locations[i];
    var donoId = pub.locks[locLock.id];
    if (!donoId) continue;
    var dono = null;
    for (j = 0; j < pub.players.length; j++)
      if (pub.players[j].id === donoId) dono = pub.players[j];
    svg += cadeadoSvg(locLock, dono ? dono.color : "#54453a");
  }

  // Peões cônicos (deslocados quando vários estão na mesma casa).
  var porNo = {};
  for (i = 0; i < pub.players.length; i++) {
    var p = pub.players[i];
    var pos = (posicoesExibidas && posicoesExibidas[p.id]) || p.position;
    if (!porNo[pos]) porNo[pos] = [];
    porNo[pos].push(p);
  }
  for (var nodeId in porNo) {
    var no = nodes[nodeId];
    if (!no) continue;
    var ps = porNo[nodeId];
    for (i = 0; i < ps.length; i++) {
      var ang = (i / Math.max(ps.length, 1)) * Math.PI * 2 - Math.PI / 2;
      var raio = ps.length > 1 ? 30 : 0;
      var px = no.x + Math.cos(ang) * raio;
      var py = no.y + Math.sin(ang) * raio * 0.72;
      svg += peaoSvg(px, py, ps[i].color, ps[i].name.slice(0, 1).toUpperCase(), pub.turnPlayerId === ps[i].id);
    }
  }

  svg += "</svg>";
  el.innerHTML = svg;
}
