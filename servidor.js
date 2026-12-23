// src/server-node.ts
import { createServer } from "node:http";
import { existsSync as existsSync2, readFile } from "node:fs";
import { join } from "node:path";
import { fileURLToPath as fileURLToPath2 } from "node:url";

// src/map.ts
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
var BOARD = {
  width: 1920,
  height: 1080,
  titleH: 90,
  house: 46,
  step: 100,
  image: "/tabuleiro.webp"
};
var LOCATIONS = [
  {
    id: "museu",
    name: "Museu",
    icon: "\uD83C\uDFDB️",
    theme: "museu",
    block: [[40, 100], [575, 100], [575, 345], [40, 345]],
    entrances: [{ x: 285, y: 368, angle: 0 }],
    pawn: { x: 285, y: 262 },
    lock: { x: 92, y: 150 }
  },
  {
    id: "penhores",
    name: "Casa de Penhores",
    icon: "♟️",
    theme: "penhores",
    block: [[632, 158], [808, 158], [812, 340], [720, 362], [632, 340]],
    entrances: [{ x: 797, y: 366, angle: -35 }, { x: 610, y: 285, angle: 90 }],
    pawn: { x: 718, y: 272 },
    lock: { x: 668, y: 196 }
  },
  {
    id: "teatro",
    name: "Teatro",
    icon: "\uD83C\uDFAD",
    theme: "teatro",
    block: [[942, 108], [1192, 108], [1192, 298], [942, 298]],
    entrances: [{ x: 1060, y: 318, angle: 0 }],
    pawn: { x: 1065, y: 252 },
    lock: { x: 982, y: 148 }
  },
  {
    id: "banco",
    name: "Banco",
    icon: "\uD83C\uDFE6",
    theme: "banco",
    block: [[1268, 108], [1558, 108], [1558, 298], [1268, 298]],
    entrances: [{ x: 1400, y: 318, angle: 0 }],
    pawn: { x: 1400, y: 248 },
    lock: { x: 1308, y: 148 }
  },
  {
    id: "hotel",
    name: "Hotel",
    icon: "\uD83D\uDECE️",
    theme: "hotel",
    block: [[1642, 108], [1892, 108], [1892, 588], [1642, 588]],
    entrances: [{ x: 1593, y: 470, angle: 90 }, { x: 1593, y: 255, angle: 90 }],
    pawn: { x: 1752, y: 492 },
    lock: { x: 1682, y: 150 }
  },
  {
    id: "parque",
    name: "Parque",
    icon: "\uD83C\uDF33",
    theme: "parque",
    block: [[136, 437], [432, 420], [496, 485], [564, 558], [616, 626], [570, 708], [428, 742], [230, 708], [133, 609]],
    entrances: [{ x: 700, y: 630, angle: -90 }, { x: 596, y: 574, angle: -115 }],
    pawn: { x: 352, y: 632 },
    lock: { x: 150, y: 452 }
  },
  {
    id: "livraria",
    name: "Livraria",
    icon: "\uD83D\uDCDA",
    theme: "livraria",
    block: [[597, 429], [677, 415], [711, 448], [677, 496], [610, 481]],
    entrances: [{ x: 596, y: 574, angle: -35 }],
    pawn: { x: 652, y: 472 },
    lock: { x: 592, y: 428 }
  },
  {
    id: "charutaria",
    name: "Charutaria",
    icon: "\uD83D\uDEAC",
    theme: "charutaria",
    block: [[856, 302], [924, 366], [951, 438], [900, 483], [844, 447], [839, 372]],
    entrances: [{ x: 861, y: 516, angle: 0 }],
    pawn: { x: 892, y: 422 },
    lock: { x: 862, y: 330 }
  },
  {
    id: "farmacia",
    name: "Farmácia",
    icon: "⚗️",
    theme: "farmacia",
    block: [[1268, 348], [1558, 348], [1558, 552], [1268, 552]],
    entrances: [{ x: 1400, y: 577, angle: 0 }],
    pawn: { x: 1412, y: 478 },
    lock: { x: 1308, y: 388 }
  },
  {
    id: "chaveiro",
    name: "Chaveiro",
    icon: "\uD83D\uDDDD️",
    theme: "chaveiro",
    block: [[713, 487], [807, 482], [836, 558], [792, 635], [717, 623], [696, 548]],
    entrances: [{ x: 700, y: 630, angle: 35 }, { x: 828, y: 678, angle: -25 }],
    pawn: { x: 768, y: 568 },
    lock: { x: 725, y: 505 }
  },
  {
    id: "bar",
    name: "Bar",
    icon: "\uD83C\uDF7A",
    theme: "bar",
    block: [[1268, 612], [1558, 612], [1558, 778], [1268, 778]],
    entrances: [{ x: 1577, y: 707, angle: -90 }, { x: 1400, y: 577, angle: 180 }],
    pawn: { x: 1412, y: 738 },
    lock: { x: 1308, y: 652 }
  },
  {
    id: "holmes",
    name: "Casa de Holmes",
    icon: "221B",
    theme: "holmes",
    block: [[1622, 622], [1892, 622], [1892, 958], [1622, 958]],
    entrances: [{ x: 1750, y: 992, angle: 0 }, { x: 1565, y: 900, angle: 90 }],
    pawn: { x: 1752, y: 918 },
    lock: { x: 1662, y: 662 }
  },
  {
    id: "docas",
    name: "Docas",
    icon: "⚓",
    theme: "docas",
    block: [[0, 762], [168, 838], [318, 908], [398, 972], [398, 1080], [0, 1080]],
    entrances: [{ x: 335, y: 855, angle: 180 }],
    pawn: { x: 268, y: 905 },
    lock: { x: 70, y: 800 }
  },
  {
    id: "carruagens",
    name: "Estação de Carruagens",
    icon: "\uD83D\uDC34",
    theme: "carruagens",
    block: [[785, 752], [1190, 752], [1190, 1002], [875, 1002], [848, 902], [798, 802]],
    entrances: [{ x: 950, y: 1055, angle: 0 }, { x: 950, y: 739, angle: 180 }],
    pawn: { x: 955, y: 902 },
    lock: { x: 700, y: 795 }
  },
  {
    id: "scotlandyard",
    name: "Scotland Yard",
    icon: "\uD83D\uDEE1️",
    theme: "scotlandyard",
    block: [[1263, 830], [1563, 830], [1563, 980], [1263, 980]],
    entrances: [{ x: 1400, y: 791, angle: 180 }],
    pawn: { x: 1412, y: 928 },
    lock: { x: 1282, y: 858 }
  }
];
var STREET_PATHS = [
  [[40, 368], [285, 368], [435, 368], [530, 355], [610, 340]],
  [[610, 130], [610, 340], [607, 372]],
  [[610, 148], [730, 155], [875, 165]],
  [[875, 165], [872, 234], [832, 292], [797, 366], [757, 430], [711, 493], [659, 568], [634, 569]],
  [[607, 372], [688, 424], [757, 430]],
  [[757, 459], [815, 493], [861, 516], [930, 545], [990, 575]],
  [[435, 368], [435, 418], [515, 493], [596, 574], [700, 630], [767, 672], [786, 708]],
  [[786, 708], [828, 678], [889, 629], [990, 575]],
  [[786, 708], [731, 775], [664, 848], [603, 921], [591, 958], [603, 1006]],
  [[1032, 505], [1075, 555], [1032, 605], [990, 575], [990, 530], [1032, 505]],
  [[1032, 505], [1045, 420], [1060, 318]],
  [[1062, 505], [1125, 436], [1189, 367], [1256, 318]],
  [[1032, 605], [1008, 665], [1005, 735]],
  [[786, 708], [865, 739], [950, 739], [1005, 735], [1108, 739], [1188, 739]],
  [[875, 318], [950, 318], [1060, 318], [1256, 318], [1400, 318], [1593, 318]],
  [[875, 165], [875, 318]],
  [[1256, 120], [1256, 318]],
  [[1593, 130], [1593, 255], [1593, 318], [1593, 470], [1593, 577], [1593, 616], [1577, 707], [1565, 791], [1565, 900], [1565, 992], [1565, 1060]],
  [[1075, 555], [1188, 577], [1252, 577], [1400, 577], [1593, 577]],
  [[1593, 616], [1750, 616], [1890, 616]],
  [[1188, 577], [1188, 739], [1208, 850], [1208, 1055]],
  [[1252, 577], [1252, 700], [1262, 770], [1300, 791], [1400, 791], [1565, 791]],
  [[1565, 992], [1750, 992], [1890, 992]],
  [[40, 705], [180, 785], [335, 855], [500, 920], [603, 1006], [660, 1050], [800, 1055], [950, 1055], [1100, 1055], [1208, 1055]]
];
function pointInPolygon(x, y, points) {
  let inside = false;
  for (let i = 0, j = points.length - 1;i < points.length; j = i++) {
    const [xi, yi] = points[i];
    const [xj, yj] = points[j];
    if (yi > y !== yj > y && x < (xj - xi) * (y - yi) / (yj - yi) + xi)
      inside = !inside;
  }
  return inside;
}
function lerPontos() {
  for (const rel of ["../public/pontos.json", "./public/pontos.json"]) {
    const file = fileURLToPath(new URL(rel, import.meta.url));
    if (existsSync(file))
      return JSON.parse(readFileSync(file, "utf8"));
  }
  return null;
}
function buildMap(pontos = lerPontos()) {
  const houses = [];
  const adjacency = {};
  const MERGE = 36;
  const connect = (a, b) => {
    if (a === b)
      return;
    if (!adjacency[a].includes(b))
      adjacency[a].push(b);
    if (!adjacency[b].includes(a))
      adjacency[b].push(a);
  };
  const placeHouse = (x, y, angle) => {
    for (const h of houses) {
      if (Math.hypot(h.x - x, h.y - y) <= MERGE) {
        if (angle !== null && h.angle === 0)
          h.angle = Math.round(angle);
        return h.id;
      }
    }
    const id = `rua-${houses.length + 1}`;
    houses.push({ id, x: Math.round(x), y: Math.round(y), angle: Math.round(angle ?? 0) });
    adjacency[id] = [];
    return id;
  };
  const entranceHouseIds = new Map;
  if (pontos) {
    for (const h of pontos.houses) {
      houses.push({ id: h.id, x: h.x, y: h.y, angle: 0 });
      adjacency[h.id] = [];
    }
    for (const [a, b] of pontos.edges) {
      connect(a, b);
      const p = houses.find((h) => h.id === a);
      const q = houses.find((h) => h.id === b);
      p.angle = q.angle = Math.round(Math.atan2(q.y - p.y, q.x - p.x) * 180 / Math.PI);
    }
    for (const loc of LOCATIONS)
      entranceHouseIds.set(loc.id, pontos.locations[loc.id].entrances);
  } else
    for (const loc of LOCATIONS) {
      entranceHouseIds.set(loc.id, loc.entrances.map((e) => placeHouse(e.x, e.y, null)));
    }
  for (const path of pontos ? [] : STREET_PATHS) {
    const segs = [];
    let total = 0;
    for (let i = 0;i + 1 < path.length; i++) {
      const len = Math.hypot(path[i + 1][0] - path[i][0], path[i + 1][1] - path[i][1]);
      segs.push({ start: total, len });
      total += len;
    }
    const marks = new Set([0, total]);
    for (let d = BOARD.step;d < total; d += BOARD.step)
      marks.add(d);
    for (const s of segs)
      marks.add(s.start);
    const at = (dist) => {
      for (let i = 0;i < segs.length; i++) {
        const { start, len } = segs[i];
        if (dist <= start + len || i === segs.length - 1) {
          const t = len === 0 ? 0 : (dist - start) / len;
          const [x1, y1] = path[i];
          const [x2, y2] = path[i + 1];
          return {
            x: x1 + (x2 - x1) * t,
            y: y1 + (y2 - y1) * t,
            angle: Math.atan2(y2 - y1, x2 - x1) * 180 / Math.PI
          };
        }
      }
      const [x, y] = path[path.length - 1];
      return { x, y, angle: 0 };
    };
    let prevId = null;
    for (const m of [...marks].sort((a, b) => a - b)) {
      const p = at(m);
      const id = placeHouse(p.x, p.y, p.angle);
      if (prevId)
        connect(prevId, id);
      prevId = id;
    }
  }
  for (let round = 0;round < (pontos ? 0 : 2); round++) {
    const long = [];
    for (const a of Object.keys(adjacency)) {
      for (const b of adjacency[a]) {
        if (a >= b)
          continue;
        const ha = houses.find((h) => h.id === a);
        const hb = houses.find((h) => h.id === b);
        if (Math.hypot(ha.x - hb.x, ha.y - hb.y) > 125)
          long.push([a, b]);
      }
    }
    if (!long.length)
      break;
    for (const [a, b] of long) {
      const ha = houses.find((h) => h.id === a);
      const hb = houses.find((h) => h.id === b);
      adjacency[a] = adjacency[a].filter((n) => n !== b);
      adjacency[b] = adjacency[b].filter((n) => n !== a);
      const angle = Math.atan2(hb.y - ha.y, hb.x - ha.x) * 180 / Math.PI;
      const mid = placeHouse((ha.x + hb.x) / 2, (ha.y + hb.y) / 2, angle);
      connect(a, mid);
      connect(mid, b);
    }
  }
  for (const h of pontos ? [] : houses) {
    for (const loc of LOCATIONS) {
      if (pointInPolygon(h.x, h.y, loc.block)) {
        throw new Error(`Casa ${h.id} (${h.x},${h.y}) dentro do bloco pintado de ${loc.id}`);
      }
    }
  }
  const nodes = houses.map((h) => ({
    id: h.id,
    name: "Rua",
    x: h.x,
    y: h.y,
    kind: "street",
    angle: h.angle
  }));
  const locations = LOCATIONS.map((base) => {
    const ids = entranceHouseIds.get(base.id);
    let loc = base;
    if (pontos) {
      const p = pontos.locations[base.id];
      const entrances = ids.map((id, i) => {
        const h = houses.find((c) => c.id === id);
        return { x: h.x, y: h.y, angle: base.entrances[i]?.angle ?? 0 };
      });
      loc = { ...base, pawn: p.pawn, lock: p.lock, entrances };
    }
    nodes.push({
      id: loc.id,
      name: loc.name,
      x: loc.pawn.x,
      y: loc.pawn.y,
      kind: "location",
      angle: 0
    });
    adjacency[loc.id] = [];
    for (const id of ids)
      connect(loc.id, id);
    const main = houses.find((h) => h.id === ids[0]);
    return {
      ...loc,
      entranceHouseId: ids[0],
      entranceHouse: { x: main.x, y: main.y },
      entranceAngle: loc.entrances[0].angle,
      entranceHouseIds: ids
    };
  });
  const seen = new Set(["holmes"]);
  const queue = ["holmes"];
  while (queue.length) {
    const cur = queue.shift();
    for (const next of adjacency[cur] ?? []) {
      if (!seen.has(next)) {
        seen.add(next);
        queue.push(next);
      }
    }
  }
  if (seen.size !== nodes.length) {
    const fora = nodes.filter((n) => !seen.has(n.id)).map((n) => n.id);
    throw new Error(`Casas inalcançáveis no mapa: ${fora.join(", ")}`);
  }
  return {
    nodes,
    adjacency,
    locations,
    streets: houses,
    board: {
      width: BOARD.width,
      height: BOARD.height,
      titleH: BOARD.titleH,
      house: BOARD.house,
      step: BOARD.step,
      image: BOARD.image
    }
  };
}
var MAP = buildMap();
function nodeById(id) {
  return MAP.nodes.find((n) => n.id === id);
}
function isLocation(id) {
  return LOCATIONS.some((l) => l.id === id);
}
function locationName(id) {
  return LOCATIONS.find((l) => l.id === id)?.name ?? id;
}
function bfs(from) {
  const dist = new Map([[from, 0]]);
  const parent = new Map;
  const queue = [from];
  while (queue.length) {
    const cur = queue.shift();
    const d = dist.get(cur);
    for (const next of MAP.adjacency[cur] ?? []) {
      if (!dist.has(next)) {
        dist.set(next, d + 1);
        parent.set(next, cur);
        queue.push(next);
      }
    }
  }
  return { dist, parent };
}
function reachableNodes(from, steps) {
  return reachableWithDistance(from, steps).map((r) => r.id);
}
function reachableWithDistance(from, steps) {
  const { dist } = bfs(from);
  return [...dist.entries()].filter(([, d]) => d >= 1 && d <= steps).map(([id, distance]) => ({ id, distance })).sort((a, b) => a.distance - b.distance || a.id.localeCompare(b.id));
}
function distanceBetween(from, to) {
  if (from === to)
    return 0;
  return bfs(from).dist.get(to) ?? Infinity;
}
function pathBetween(from, to) {
  if (from === to)
    return [from];
  const { dist, parent } = bfs(from);
  if (!dist.has(to))
    return [];
  const path = [to];
  let cur = to;
  while (cur !== from) {
    cur = parent.get(cur);
    path.unshift(cur);
  }
  return path;
}
function nearestLocationName(nodeId) {
  let best = "";
  let bestDist = Infinity;
  for (const loc of LOCATIONS) {
    const d = distanceBetween(nodeId, loc.id);
    if (d < bestDist) {
      bestDist = d;
      best = loc.name;
    }
  }
  return best;
}

// src/cases.ts
var CASES = [
  {
    id: "relogio-parque",
    title: "O Caso do Relógio do Parque",
    difficulty: "médio",
    estimatedMinutes: 45,
    story: "Londres, uma manhã de névoa. Edmund Harrow, antiquário e relojoeiro respeitado, foi encontrado morto ao amanhecer num banco do parque, o relógio de bolso parado às 23h40. Não há ferimentos visíveis. Quatro pessoas estiveram perto dele nas últimas horas: Clara Vane, sua sobrinha e herdeira; Tobias Reed, seu sócio na loja de antiguidades; o Dr. Silas Morton, seu médico; e Agnes Pike, sua governanta há vinte anos. A Scotland Yard chamou vocês. Descubram quem o matou, como, por quê — e onde o crime realmente aconteceu. Voltem à Casa de Holmes quando tiverem a solução.",
    questions: [
      {
        id: "assassino",
        label: "Quem matou Edmund Harrow?",
        options: ["Clara Vane", "Tobias Reed", "Dr. Silas Morton", "Agnes Pike"]
      },
      {
        id: "arma",
        label: "Como ele foi morto?",
        options: [
          "Arsênico no chá",
          "Digitalis em excesso",
          "Golpe com um objeto pesado",
          "Estrangulamento"
        ]
      },
      {
        id: "motivo",
        label: "Qual foi o motivo?",
        options: [
          "Esconder a falsificação de relógios antigos",
          "Receber a herança",
          "Pagar dívidas de jogo",
          "Ciúme antigo"
        ]
      },
      {
        id: "local",
        label: "Onde o crime realmente aconteceu?",
        options: ["Charutaria", "Parque", "Hotel", "Docas"]
      }
    ],
    clues: {
      holmes: "Bilhete de Watson sobre a mesa: “Quando tiver as quatro respostas, volte aqui e acuse. Errar não elimina ninguém — mas a acusação fica pública e você perde a próxima rodada. Anote tudo na caderneta.”",
      parque: "O corpo foi achado num banco, mas repare: choveu a noite toda e a lama cobre o caminho inteiro — menos os sapatos de Harrow, limpos e secos. Há marcas de arrasto da trilha até o banco e, na lama, uma moeda antiga rara, do tipo que colecionadores guardam em estojo.",
      museu: "O curador conta que Harrow doou um relógio raríssimo na semana passada e parecia preocupado: “Ele disse que descobriu que peças falsas estavam saindo da própria loja com certificado dele. Ia expor tudo, custasse a quem custasse. O sócio dele, Tobias, nem foi à cerimônia.”",
      teatro: "O porteiro lembra bem da noite: Agnes Pike assistiu à peça inteira da primeira fila e chorou no final. Tobias Reed, que tinha camarote, saiu no intervalo, por volta das 22h30, e não voltou. “Ele é canhoto, assinou o livro de presença com a mão esquerda, borrando a tinta.”",
      livraria: "Harrow encomendou um guia de avaliação de relógios antigos e deixou uma anotação na margem do pedido: “Conferir os certificados de T. antes de sexta.” Clara Vane, por outro lado, só comprou romances — três, na mesma tarde.",
      charutaria: "O dono fecha às 23h, mas naquela noite deixou Harrow e Tobias Reed usarem a sala dos fundos para “tratar de negócios”. Ouviu vozes até umas 23h30. Tobias saiu sozinho perto da meia-noite, dizendo que Harrow ficaria descansando. No cinzeiro da sala, cinza de um fumo raro, o mesmo encontrado no casaco do morto. A xícara de chá de Harrow ainda estava lá, com um resíduo esbranquiçado no fundo.",
      farmacia: "No livro de venenos consta a venda de arsênico na véspera, assinada “E. Harrow”. O farmacêutico estranhou: “O senhor Harrow comprava aqui há anos e era destro. Essa assinatura foi feita com a mão esquerda — a tinta borrou para o lado errado.”",
      banco: "O gerente, a contragosto, revela: a conta da loja está no vermelho há meses, com retiradas de Tobias Reed que Harrow desconhecia. Já Clara Vane, a herdeira, não ganharia quase nada — o seguro de vida do tio venceu no ano passado e a loja está endividada.",
      bar: "O dono do bar ri da pergunta: “Harrow aqui? Ele não bebia uma gota. Só chá, e nem era aqui.” Naquela noite, quem apareceu foi o Dr. Morton, por volta das 22h, procurando Harrow — e foi embora ao saber que ele não viria.",
      hotel: "A recepcionista confirma: Clara Vane passou a noite no hotel, jantou no salão às 23h diante de dez testemunhas e subiu para o quarto. O Dr. Morton também esteve lá a noite toda, atendendo um hóspede doente no terceiro andar — assinou o registro às 23h15 e às 2h da manhã. O quarto reservado para Harrow nem foi usado: a cama estava intacta.",
      penhores: "O penhorista mostra um relógio “antigo” com certificado assinado por Harrow — mas a máquina é moderna, uma falsificação grosseira. “Quem penhorou foi Tobias Reed, usando moedas antigas raras como parte do pagamento. O senhor Harrow veio aqui na véspera, reconheceu a peça e ficou furioso. Disse que aquilo acabava com a loja.”",
      chaveiro: "O chaveiro fez, na semana passada, uma cópia da chave da sala dos fundos da charutaria. “Quem encomendou foi Tobias Reed. Disse que era para o sócio não precisar esperar ele abrir.” A chave original de Harrow, aliás, foi encontrada no bolso do casaco dele, no parque.",
      scotlandyard: "O relatório do legista: morte por envenenamento, entre 23h30 e 23h45, compatível com o relógio parado às 23h40. Não há lama nos sapatos nem sinais de luta. “Ele não morreu no parque. Foi levado para lá já morto.”",
      carruagens: "Um cocheiro conta que, pouco antes da meia-noite, levou um homem da charutaria até as docas. O passageiro carregava um baú pesado e pagou com uma moeda antiga rara. “Ele segurava as rédeas da porta com a mão esquerda. Canhoto, com certeza.”",
      docas: "Um estivador viu, depois da meia-noite, um homem descarregar um baú de uma carruagem e arrastá-lo na direção do parque. “Pensei que fosse contrabando. Ele voltou sem o baú, apressado, e ainda me pagou para não ter visto nada — com uma moeda antiga, dessas de colecionador.”"
    },
    solution: {
      assassino: "Tobias Reed",
      arma: "Arsênico no chá",
      motivo: "Esconder a falsificação de relógios antigos",
      local: "Charutaria"
    },
    solutionText: "Tobias Reed falsificava relógios antigos e os vendia com certificados em nome de Harrow, enquanto esvaziava a conta da loja. Quando Harrow descobriu — no museu, na livraria e na casa de penhores as pistas se fecham —, Tobias preparou o crime: comprou arsênico na farmácia assinando com a mão esquerda, fez cópia da chave da sala dos fundos da charutaria e, naquela noite, serviu o chá envenenado ao sócio. Harrow morreu às 23h40, como marca o relógio. Depois, Tobias levou o corpo num baú de carruagem até as docas e o arrastou até o parque, deixando sapatos limpos demais para uma noite de lama — e uma moeda rara para trás. Clara não ganhava nada com a morte, Agnes estava no teatro e o Dr. Morton, no hotel. Caso encerrado."
  }
];
function caseById(id) {
  return CASES.find((c) => c.id === id);
}

// src/game.ts
var PLAYER_COLORS = [
  "#b03a2e",
  "#2471a3",
  "#229954",
  "#b7950b",
  "#7d3c98",
  "#ca6f1e"
];

class GameError extends Error {
}
var nextId = 1;
var uid = (prefix) => `${prefix}-${nextId++}-${Math.random().toString(36).slice(2, 8)}`;

class Game {
  code;
  phase = "lobby";
  caseId = CASES[0].id;
  players = [];
  turnIndex = 0;
  turnPhase = "roll";
  dice = null;
  lastRoll = null;
  lastMove = null;
  locks = {};
  log = [];
  lastAccusation = null;
  winnerId = null;
  rng;
  constructor(code, rng = Math.random) {
    this.code = code;
    this.rng = rng;
  }
  get gameCase() {
    return caseById(this.caseId);
  }
  get currentPlayer() {
    return this.players[this.turnIndex] ?? null;
  }
  addLog(text, kind = "info") {
    this.log.push({ at: Date.now(), text, kind });
    if (this.log.length > 80)
      this.log.shift();
  }
  addPlayer(name, color, token) {
    if (token) {
      const existing = this.players.find((p) => p.token === token);
      if (existing) {
        existing.connected = true;
        return existing;
      }
    }
    if (this.phase !== "lobby")
      throw new GameError("A partida já começou.");
    if (this.players.length >= 6)
      throw new GameError("Partida cheia (máximo de 6 jogadores).");
    const cleanName = name.trim().slice(0, 24);
    if (!cleanName)
      throw new GameError("Informe seu nome.");
    const usedColors = new Set(this.players.map((p) => p.color));
    const chosen = color && PLAYER_COLORS.includes(color) && !usedColors.has(color) ? color : PLAYER_COLORS.find((c) => !usedColors.has(c));
    const player = {
      id: uid("jogador"),
      token: uid("token"),
      name: cleanName,
      color: chosen,
      position: "holmes",
      keys: 1,
      skipNext: false,
      connected: true,
      collectedClues: []
    };
    this.players.push(player);
    this.addLog(`${cleanName} entrou na investigação.`);
    return player;
  }
  selectCase(caseId) {
    if (this.phase !== "lobby")
      throw new GameError("O caso só pode ser escolhido no lobby.");
    if (!caseById(caseId))
      throw new GameError("Caso desconhecido.");
    this.caseId = caseId;
  }
  startBriefing() {
    if (this.phase !== "lobby")
      throw new GameError("A partida já começou.");
    if (this.players.length < 2)
      throw new GameError("São necessários pelo menos 2 jogadores.");
    this.phase = "briefing";
    this.addLog(`Caso escolhido: ${this.gameCase.title}.`, "turn");
  }
  beginInvestigation() {
    if (this.phase !== "briefing")
      throw new GameError("A partida não está na leitura do caso.");
    this.phase = "playing";
    this.turnIndex = 0;
    this.turnPhase = "roll";
    this.addLog(`A investigação começou. Vez de ${this.currentPlayer.name}.`, "turn");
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
  requireTurn(playerId, phases) {
    if (this.phase !== "playing")
      throw new GameError("A partida não está em andamento.");
    const current = this.currentPlayer;
    if (!current || current.id !== playerId)
      throw new GameError("Não é a sua vez.");
    if (!phases.includes(this.turnPhase))
      throw new GameError("Ação não permitida agora.");
    return current;
  }
  rollDice(playerId) {
    const player = this.requireTurn(playerId, ["roll"]);
    const a = 1 + Math.floor(this.rng() * 6);
    const b = 1 + Math.floor(this.rng() * 6);
    this.dice = { a, b, sum: a + b };
    this.lastRoll = { playerId: player.id, a, b, sum: a + b, at: Date.now() };
    this.turnPhase = "move";
    this.addLog(`${player.name} jogou os dados: ${a} + ${b} = ${a + b}.`, "turn");
    return this.dice;
  }
  reachableFor(player) {
    if (this.turnPhase !== "move" || this.dice === null)
      return [];
    if (this.currentPlayer?.id !== player.id)
      return [];
    return reachableNodes(player.position, this.dice.sum);
  }
  move(playerId, nodeId) {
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
  collectClue(player, locationId) {
    if (!player.collectedClues.includes(locationId))
      player.collectedClues.push(locationId);
  }
  decideLock(playerId, lock) {
    const player = this.requireTurn(playerId, ["clue"]);
    const locationId = player.position;
    if (lock) {
      for (const [loc, owner] of Object.entries(this.locks)) {
        if (owner === player.id)
          delete this.locks[loc];
      }
      this.locks[locationId] = player.id;
      this.addLog(`${player.name} trancou a pista de ${locationName(locationId)}. \uD83D\uDD12`, "lock");
    }
    this.endTurn();
  }
  decideKey(playerId, use) {
    const player = this.requireTurn(playerId, ["key"]);
    const locationId = player.position;
    if (!use) {
      this.addLog(`${player.name} encontrou ${locationName(locationId)} trancado e seguiu sem ler.`);
      this.endTurn();
      return;
    }
    if (player.keys <= 0)
      throw new GameError("Você não tem mais chave mestra.");
    player.keys -= 1;
    this.collectClue(player, locationId);
    this.addLog(`${player.name} usou a chave mestra em ${locationName(locationId)}. \uD83D\uDDDD️`, "key");
    this.turnPhase = "clue";
  }
  pass(playerId) {
    this.requireTurn(playerId, ["accuse"]);
    this.endTurn();
  }
  accuse(playerId, answers) {
    const player = this.requireTurn(playerId, ["accuse", "roll"]);
    if (player.position !== "holmes")
      throw new GameError("A acusação só pode ser feita na Casa de Holmes.");
    const c = this.gameCase;
    for (const q of c.questions) {
      if (!q.options.includes(answers[q.id] ?? ""))
        throw new GameError(`Responda à pergunta: ${q.label}`);
    }
    const correct = c.questions.every((q) => answers[q.id] === c.solution[q.id]);
    const accusation = {
      playerId: player.id,
      playerName: player.name,
      answers,
      correct,
      at: Date.now()
    };
    this.lastAccusation = accusation;
    if (correct) {
      this.phase = "finished";
      this.winnerId = player.id;
      this.turnPhase = "done";
      this.addLog(`${player.name} desvendou o caso! \uD83C\uDFC6`, "win");
    } else {
      player.skipNext = true;
      this.addLog(`${player.name} acusou — e errou. A acusação fica pública e ${player.name} perde a próxima rodada.`, "accusation");
      this.endTurn();
    }
    return accusation;
  }
  endTurn() {
    this.dice = null;
    const n = this.players.length;
    for (let step = 0;step < n; step++) {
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
  publicState() {
    const c = this.gameCase;
    return {
      code: this.code,
      phase: this.phase,
      cases: CASES.map((k) => ({
        id: k.id,
        title: k.title,
        difficulty: k.difficulty,
        estimatedMinutes: k.estimatedMinutes
      })),
      caseId: this.caseId,
      case: this.phase === "lobby" ? null : {
        title: c.title,
        story: c.story,
        difficulty: c.difficulty,
        estimatedMinutes: c.estimatedMinutes,
        questions: c.questions
      },
      map: {
        board: MAP.board,
        streets: MAP.streets,
        nodes: MAP.nodes,
        locations: MAP.locations,
        edges: Object.entries(MAP.adjacency).flatMap(([a, vizinhos]) => vizinhos.filter((b) => a < b).map((b) => [a, b]))
      },
      players: this.players.map((p) => ({
        id: p.id,
        name: p.name,
        color: p.color,
        position: p.position,
        keys: p.keys,
        skipNext: p.skipNext,
        connected: p.connected,
        cluesCollected: p.collectedClues.length
      })),
      turnPlayerId: this.phase === "playing" ? this.currentPlayer?.id ?? null : null,
      turnPhase: this.turnPhase,
      dice: this.dice,
      lastRoll: this.lastRoll,
      lastMove: this.lastMove,
      reachableHighlight: this.phase === "playing" && this.turnPhase === "move" && this.currentPlayer ? this.reachableFor(this.currentPlayer) : [],
      locks: this.locks,
      log: this.log.slice(-30),
      lastAccusation: this.lastAccusation,
      winnerId: this.winnerId,
      solutionText: this.phase === "finished" ? c.solutionText : null,
      solution: this.phase === "finished" ? c.solution : null
    };
  }
  privateState(player) {
    const c = this.gameCase;
    const isTurn = this.currentPlayer?.id === player.id && this.phase === "playing";
    const atLocation = isLocation(player.position) ? player.position : null;
    const lockedBy = atLocation ? this.locks[atLocation] : undefined;
    return {
      playerId: player.id,
      token: player.token,
      positionName: isLocation(player.position) ? locationName(player.position) : `Rua perto de ${nearestLocationName(player.position)}`,
      isTurn,
      reachable: this.reachableFor(player),
      destinations: isTurn && this.turnPhase === "move" && this.dice ? reachableWithDistance(player.position, this.dice.sum).map((r) => {
        const node = nodeById(r.id);
        const destLoc = MAP.locations.find((l) => l.id === r.id);
        const dest = destLoc ? destLoc.entranceHouse : node;
        const fromLoc = MAP.locations.find((l) => l.id === player.position);
        const from = fromLoc ? fromLoc.entranceHouse : nodeById(player.position);
        return {
          id: r.id,
          kind: node.kind,
          name: node.kind === "location" ? node.name : `Rua perto de ${nearestLocationName(r.id)}`,
          distance: r.distance,
          direction: direcao(from.x, from.y, dest.x, dest.y),
          locked: Boolean(this.locks[r.id] && this.locks[r.id] !== player.id),
          clueRead: player.collectedClues.includes(r.id)
        };
      }) : [],
      canAccuse: isTurn && player.position === "holmes" && (this.turnPhase === "accuse" || this.turnPhase === "roll"),
      pending: isTurn && this.turnPhase === "clue" && atLocation ? {
        kind: "clue",
        locationId: atLocation,
        locationName: locationName(atLocation),
        text: c.clues[atLocation],
        alreadyLockedByMe: lockedBy === player.id
      } : isTurn && this.turnPhase === "key" && atLocation ? {
        kind: "key",
        locationId: atLocation,
        locationName: locationName(atLocation),
        lockedByName: this.players.find((p) => p.id === lockedBy)?.name ?? "outro jogador",
        keys: player.keys
      } : null,
      notebook: player.collectedClues.map((loc) => ({
        locationId: loc,
        locationName: locationName(loc),
        text: c.clues[loc]
      }))
    };
  }
}
function direcao(x1, y1, x2, y2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  if (Math.abs(dx) < 24 && Math.abs(dy) < 24)
    return "aqui perto";
  const vertical = dy < -40 ? "norte" : dy > 40 ? "sul" : "";
  const horizontal = dx > 40 ? "leste" : dx < -40 ? "oeste" : "";
  if (vertical && horizontal)
    return `${vertical}-${horizontal}`;
  return vertical || horizontal;
}

// src/hub.ts
var STATIC_ROUTES = {
  "/": ["tv.html", "text/html; charset=utf-8"],
  "/tv": ["tv.html", "text/html; charset=utf-8"],
  "/jogar": ["jogar.html", "text/html; charset=utf-8"],
  "/style.css": ["style.css", "text/css; charset=utf-8"],
  "/common.js": ["common.js", "text/javascript; charset=utf-8"],
  "/board.js": ["board.js", "text/javascript; charset=utf-8"],
  "/tv.js": ["tv.js", "text/javascript; charset=utf-8"],
  "/jogar.js": ["jogar.js", "text/javascript; charset=utf-8"],
  "/tabuleiro.webp": ["tabuleiro.webp", "image/webp"],
  "/pontos.json": ["pontos.json", "application/json; charset=utf-8"]
};

class Hub {
  games = new Map;
  clients = new Set;
  connect(client) {
    this.clients.add(client);
  }
  disconnect(client) {
    this.clients.delete(client);
    const game = client.data.code ? this.games.get(client.data.code) : undefined;
    if (game && client.data.playerId) {
      const player = game.players.find((p) => p.id === client.data.playerId);
      const stillConnected = [...this.clients].some((c) => c.data.code === game.code && c.data.playerId === client.data.playerId);
      if (player && !stillConnected) {
        player.connected = false;
        this.broadcast(game);
      }
    }
  }
  newCode() {
    const letters = "ABCDEFGHJKMNPQRSTUVWXYZ";
    let code = "";
    do {
      code = Array.from({ length: 4 }, () => letters[Math.floor(Math.random() * letters.length)]).join("");
    } while (this.games.has(code));
    return code;
  }
  send(client, msg) {
    client.send(JSON.stringify(msg));
  }
  broadcast(game) {
    const pub = game.publicState();
    for (const client of this.clients) {
      if (client.data.code !== game.code)
        continue;
      let you = null;
      if (client.data.role === "player" && client.data.playerId) {
        const player = game.players.find((p) => p.id === client.data.playerId);
        if (player)
          you = game.privateState(player);
      }
      this.send(client, { type: "state", public: pub, you });
    }
  }
  message(client, raw) {
    let msg;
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
          if (!game)
            throw new GameError("Partida não encontrada. Confira o código.");
          client.data = { role: "tv", code: game.code, playerId: null };
          this.broadcast(game);
          break;
        }
        case "join": {
          const game = this.games.get(String(msg.code ?? "").toUpperCase());
          if (!game)
            throw new GameError("Partida não encontrada. Confira o código da TV.");
          const player = game.addPlayer(msg.name ?? "", msg.color, msg.token);
          client.data = { role: "player", code: game.code, playerId: player.id };
          this.broadcast(game);
          break;
        }
        default: {
          const game = client.data.code ? this.games.get(client.data.code) : undefined;
          if (!game)
            throw new GameError("Você não está numa partida.");
          const isTv = client.data.role === "tv";
          const playerId = client.data.playerId ?? "";
          switch (msg.type) {
            case "host_select_case":
              if (!isTv)
                throw new GameError("Só a TV escolhe o caso.");
              game.selectCase(msg.caseId);
              break;
            case "host_start_briefing":
              if (!isTv)
                throw new GameError("Só a TV começa a partida.");
              game.startBriefing();
              break;
            case "host_begin":
              if (!isTv)
                throw new GameError("Só a TV começa a investigação.");
              game.beginInvestigation();
              break;
            case "host_reset":
              if (!isTv)
                throw new GameError("Só a TV reinicia a partida.");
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
        message: err instanceof GameError ? err.message : "Erro inesperado no servidor."
      });
    }
  }
}

// src/websocket-node.ts
import { createHash } from "node:crypto";
var GUID = "258EAFA5-E914-47DA-95CA-C5AB0DC85B11";
function frame(opcode, payload) {
  const len = payload.length;
  let header;
  if (len < 126) {
    header = Buffer.from([128 | opcode, len]);
  } else if (len <= 65535) {
    header = Buffer.alloc(4);
    header[0] = 128 | opcode;
    header[1] = 126;
    header.writeUInt16BE(len, 2);
  } else {
    header = Buffer.alloc(10);
    header[0] = 128 | opcode;
    header[1] = 127;
    header.writeBigUInt64BE(BigInt(len), 2);
  }
  return Buffer.concat([header, payload]);
}
function acceptWebSocket(req, socket, head, handlers) {
  const key = req.headers["sec-websocket-key"];
  if (!key || typeof key !== "string")
    return null;
  const accept = createHash("sha1").update(key + GUID).digest("base64");
  socket.write(`HTTP/1.1 101 Switching Protocols\r
` + `Upgrade: websocket\r
` + `Connection: Upgrade\r
` + `Sec-WebSocket-Accept: ${accept}\r
` + `\r
`);
  socket.setNoDelay(true);
  let buffer = Buffer.alloc(0);
  let fragments = [];
  let closed = false;
  const conn = {
    send(text) {
      if (!closed && socket.writable)
        socket.write(frame(1, Buffer.from(text, "utf8")));
    },
    close() {
      finish();
      try {
        socket.end(frame(8, Buffer.alloc(0)));
      } catch {}
    }
  };
  function finish() {
    if (closed)
      return;
    closed = true;
    handlers.onClose();
  }
  function handleFrame(fin, opcode, payload) {
    switch (opcode) {
      case 0:
        fragments.push(payload);
        if (fin) {
          const whole = Buffer.concat(fragments);
          fragments = [];
          handlers.onMessage(whole.toString("utf8"));
        }
        break;
      case 1:
        if (fin)
          handlers.onMessage(payload.toString("utf8"));
        else
          fragments = [payload];
        break;
      case 8:
        conn.close();
        break;
      case 9:
        if (!closed && socket.writable)
          socket.write(frame(10, payload));
        break;
      case 10:
        break;
      default:
        conn.close();
    }
  }
  function drain() {
    for (;; ) {
      if (buffer.length < 2)
        return;
      const fin = (buffer[0] & 128) !== 0;
      const opcode = buffer[0] & 15;
      const masked = (buffer[1] & 128) !== 0;
      let len = buffer[1] & 127;
      let offset = 2;
      if (len === 126) {
        if (buffer.length < offset + 2)
          return;
        len = buffer.readUInt16BE(offset);
        offset += 2;
      } else if (len === 127) {
        if (buffer.length < offset + 8)
          return;
        const big = buffer.readBigUInt64BE(offset);
        if (big > 10000000n)
          return conn.close();
        len = Number(big);
        offset += 8;
      }
      let mask = null;
      if (masked) {
        if (buffer.length < offset + 4)
          return;
        mask = buffer.subarray(offset, offset + 4);
        offset += 4;
      }
      if (buffer.length < offset + len)
        return;
      let payload = buffer.subarray(offset, offset + len);
      if (mask) {
        payload = Buffer.from(payload);
        for (let i = 0;i < payload.length; i++)
          payload[i] ^= mask[i % 4];
      }
      buffer = buffer.subarray(offset + len);
      handleFrame(fin, opcode, Buffer.from(payload));
      if (closed)
        return;
    }
  }
  socket.on("data", (chunk) => {
    buffer = Buffer.concat([buffer, chunk]);
    drain();
  });
  socket.on("error", finish);
  socket.on("close", finish);
  if (head && head.length > 0) {
    buffer = Buffer.concat([buffer, head]);
    drain();
  }
  return conn;
}

// src/enderecos.ts
import { networkInterfaces } from "node:os";
function imprimirEnderecos(port) {
  console.log("221B — Scotland Yard digital (protótipo)");
  console.log(`Neste aparelho:  http://localhost:${port}/tv`);
  const ips = [];
  for (const lista of Object.values(networkInterfaces())) {
    for (const iface of lista ?? []) {
      if (iface.family === "IPv4" && !iface.internal)
        ips.push(iface.address);
    }
  }
  if (ips.length === 0) {
    console.log("Nenhum IP de rede encontrado. Confira se o Wi-Fi está ligado.");
    return;
  }
  for (const ip of ips) {
    console.log(`Na TV:           http://${ip}:${port}/tv`);
    console.log(`Nos celulares:   http://${ip}:${port}/jogar`);
  }
  console.log("Deixe esta janela aberta durante a partida. Ctrl+C encerra.");
}

// src/server-node.ts
var PORT = Number(process.env.PORT ?? 2212);
var HOST = process.env.HOST ?? "0.0.0.0";
var publicDir = [
  fileURLToPath2(new URL("../public/", import.meta.url)),
  fileURLToPath2(new URL("./public/", import.meta.url)),
  join(process.cwd(), "public")
].find((dir) => existsSync2(dir)) ?? join(process.cwd(), "public");
var hub = new Hub;
var server = createServer((req, res) => {
  const url = new URL(req.url ?? "/", "http://localhost");
  const route = STATIC_ROUTES[url.pathname];
  if (!route) {
    res.writeHead(404, { "content-type": "text/plain; charset=utf-8" });
    return res.end("Não encontrado");
  }
  const [name, contentType] = route;
  readFile(join(publicDir, name), (err, data) => {
    if (err) {
      res.writeHead(404, { "content-type": "text/plain; charset=utf-8" });
      return res.end("Não encontrado");
    }
    const headers = { "content-type": contentType, "cache-control": "no-store" };
    if (contentType === "image/webp")
      headers["cache-control"] = "public, max-age=86400";
    res.writeHead(200, headers);
    res.end(data);
  });
});
server.on("upgrade", (req, socket, head) => {
  const url = new URL(req.url ?? "/", "http://localhost");
  if (url.pathname !== "/ws") {
    socket.destroy();
    return;
  }
  const client = {
    data: { role: null, code: null, playerId: null },
    send: () => {}
  };
  const conn = acceptWebSocket(req, socket, head, {
    onMessage: (text) => hub.message(client, text),
    onClose: () => hub.disconnect(client)
  });
  if (!conn) {
    socket.destroy();
    return;
  }
  client.send = (text) => conn.send(text);
  hub.connect(client);
});
server.listen(PORT, HOST, () => imprimirEnderecos(PORT));
