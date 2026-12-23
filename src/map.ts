import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

// Tabuleiro: a imagem de referência aprovada pelo Matheus É o tabuleiro
// (decisão dele em 23/12/2026: "Não podemos apenas usar a referência como
// tabuleiro e então fazer cálculos para adaptar o movimento dos peoes?").
//
// A pintura contínua (public/tabuleiro.webp, 1920×1080) vai em tela cheia
// na TV e o jogo é mapeado sobre ela: as casas do caminho são pontos
// (x, y) em coordenadas da imagem, seguindo as ruas pintadas — avenidas,
// diagonais, curvas, pracinha em anel, cais das Docas — ligadas como
// grafo. As entradas dos 15 locais ficam nas setinhas vermelhas da
// pintura (alguns locais têm mais de uma entrada, como as setinhas
// sugerem). Por cima da pintura só entram marcadores discretos de casa,
// destinos acesos, cadeados e peões; placas e setinhas já estão pintadas
// e não são duplicadas.

export const BOARD = {
  width: 1920,
  height: 1080,
  titleH: 90,
  /** Lado do marcador quadrado de casa desenhado sobre a rua pintada. */
  house: 46,
  /** Distância alvo entre casas vizinhas ao longo de uma rua pintada. */
  step: 100,
  /** Imagem do tabuleiro servida pelo próprio servidor. */
  image: "/tabuleiro.webp",
};

export interface EntranceDef {
  /** Casa de entrada sobre a rua pintada, junto à setinha vermelha. */
  x: number;
  y: number;
  /** Direção da setinha pintada, em graus (0 = para cima, horário). */
  angle: number;
}

export interface LocationDef {
  id: string;
  name: string;
  icon: string;
  theme: string;
  /** Contorno aproximado do bloco pintado (validação e destaque). */
  block: Array<[number, number]>;
  /** Entradas do local; a primeira é a principal (setinha da pintura). */
  entrances: EntranceDef[];
  /** Onde o peão fica dentro do bloco pintado. */
  pawn: { x: number; y: number };
  /** Onde o cadeado de pista trancada aparece sobre o bloco. */
  lock: { x: number; y: number };
}

export const LOCATIONS: LocationDef[] = [
  {
    id: "museu", name: "Museu", icon: "🏛️", theme: "museu",
    block: [[40, 100], [575, 100], [575, 345], [40, 345]],
    entrances: [{ x: 285, y: 368, angle: 0 }],
    pawn: { x: 285, y: 262 }, lock: { x: 92, y: 150 },
  },
  {
    id: "penhores", name: "Casa de Penhores", icon: "♟️", theme: "penhores",
    block: [[632, 158], [808, 158], [812, 340], [720, 362], [632, 340]],
    entrances: [{ x: 690, y: 370, angle: 0 }],
    pawn: { x: 718, y: 272 }, lock: { x: 668, y: 196 },
  },
  {
    id: "teatro", name: "Teatro", icon: "🎭", theme: "teatro",
    block: [[942, 108], [1192, 108], [1192, 298], [942, 298]],
    entrances: [{ x: 1060, y: 318, angle: 0 }],
    pawn: { x: 1065, y: 252 }, lock: { x: 982, y: 148 },
  },
  {
    id: "banco", name: "Banco", icon: "🏦", theme: "banco",
    block: [[1268, 108], [1558, 108], [1558, 298], [1268, 298]],
    entrances: [{ x: 1400, y: 318, angle: 0 }],
    pawn: { x: 1400, y: 248 }, lock: { x: 1308, y: 148 },
  },
  {
    id: "hotel", name: "Hotel", icon: "🛎️", theme: "hotel",
    block: [[1642, 108], [1892, 108], [1892, 588], [1642, 588]],
    entrances: [{ x: 1593, y: 470, angle: 90 }, { x: 1593, y: 255, angle: 90 }],
    pawn: { x: 1752, y: 492 }, lock: { x: 1682, y: 150 },
  },
  {
    id: "parque", name: "Parque", icon: "🌳", theme: "parque",
    block: [[136, 437], [432, 420], [496, 485], [564, 558], [616, 626], [570, 708], [428, 742], [230, 708], [133, 609]],
    entrances: [{ x: 700, y: 630, angle: -90 }, { x: 596, y: 574, angle: -115 }],
    pawn: { x: 352, y: 632 }, lock: { x: 150, y: 452 },
  },
  {
    id: "livraria", name: "Livraria", icon: "📚", theme: "livraria",
    block: [[597, 429], [677, 415], [711, 448], [677, 496], [610, 481]],
    entrances: [{ x: 596, y: 574, angle: -35 }],
    pawn: { x: 652, y: 472 }, lock: { x: 592, y: 428 },
  },
  {
    id: "charutaria", name: "Charutaria", icon: "🚬", theme: "charutaria",
    block: [[856, 302], [924, 366], [951, 438], [900, 483], [844, 447], [839, 372]],
    entrances: [{ x: 861, y: 516, angle: 0 }],
    pawn: { x: 892, y: 422 }, lock: { x: 862, y: 330 },
  },
  {
    id: "farmacia", name: "Farmácia", icon: "⚗️", theme: "farmacia",
    block: [[1268, 348], [1558, 348], [1558, 552], [1268, 552]],
    entrances: [{ x: 1404, y: 406, angle: 90 }, { x: 1232, y: 486, angle: 0 }],
    pawn: { x: 1412, y: 478 }, lock: { x: 1308, y: 388 },
  },
  {
    id: "chaveiro", name: "Chaveiro", icon: "🗝️", theme: "chaveiro",
    block: [[713, 487], [807, 482], [836, 558], [792, 635], [717, 623], [696, 548]],
    entrances: [{ x: 790, y: 600, angle: 0 }],
    pawn: { x: 768, y: 568 }, lock: { x: 725, y: 505 },
  },
  {
    id: "bar", name: "Bar", icon: "🍺", theme: "bar",
    block: [[1268, 612], [1558, 612], [1558, 778], [1268, 778]],
    entrances: [{ x: 1577, y: 707, angle: -90 }, { x: 1400, y: 577, angle: 180 }],
    pawn: { x: 1412, y: 738 }, lock: { x: 1308, y: 652 },
  },
  {
    id: "holmes", name: "Casa de Holmes", icon: "221B", theme: "holmes",
    block: [[1622, 622], [1892, 622], [1892, 958], [1622, 958]],
    entrances: [{ x: 1750, y: 916, angle: 0 }],
    pawn: { x: 1752, y: 918 }, lock: { x: 1662, y: 662 },
  },
  {
    id: "docas", name: "Docas", icon: "⚓", theme: "docas",
    block: [[0, 762], [168, 838], [318, 908], [398, 972], [398, 1080], [0, 1080]],
    entrances: [{ x: 335, y: 855, angle: 180 }],
    pawn: { x: 268, y: 905 }, lock: { x: 70, y: 800 },
  },
  {
    id: "carruagens", name: "Estação de Carruagens", icon: "🐴", theme: "carruagens",
    block: [[785, 752], [1190, 752], [1190, 1002], [875, 1002], [848, 902], [798, 802]],
    entrances: [{ x: 844, y: 1028, angle: 0 }],
    pawn: { x: 955, y: 902 }, lock: { x: 700, y: 795 },
  },
  {
    id: "scotlandyard", name: "Scotland Yard", icon: "🛡️", theme: "scotlandyard",
    block: [[1263, 830], [1563, 830], [1563, 980], [1263, 980]],
    entrances: [{ x: 1400, y: 791, angle: 180 }],
    pawn: { x: 1412, y: 928 }, lock: { x: 1282, y: 858 },
  },
];

/**
 * Ruas pintadas como polilinhas em coordenadas da imagem (1920×1080).
 * Cada polilinha segue o centro da rua desenhada na referência: avenida
 * norte, diagonal do Parque, pracinha em anel com raios, rua leste,
 * cais das Docas e rua sul. Cruzamentos compartilham pontos para as
 * casas se fundirem e ligarem o grafo.
 */
const STREET_PATHS: Array<Array<[number, number]>> = [
  // Avenida oeste, ao sul do Museu.
  [[40, 368], [285, 368], [435, 368], [530, 355], [610, 340]],
  // Museu / Penhores, e a rua ao norte da Casa de Penhores.
  [[610, 130], [610, 340], [607, 372]],
  [[610, 148], [730, 155], [875, 165]],
  // Diagonal entre Penhores e Charutaria.
  [[875, 165], [872, 234], [832, 292], [797, 366], [757, 430], [711, 493], [659, 568], [634, 569]],
  // Entre Penhores, Livraria, Charutaria e Chaveiro.
  [[607, 372], [688, 424], [757, 430]],
  [[757, 459], [815, 493], [861, 516], [930, 545], [990, 575]],
  // Borda do Parque até a esquina das Carruagens.
  [[435, 368], [435, 418], [515, 493], [596, 574], [700, 630], [767, 672], [786, 708]],
  // Chaveiro / Carruagens até a pracinha.
  [[786, 708], [828, 678], [889, 629], [990, 575]],
  // Diagonal oeste das Carruagens até o cais.
  [[786, 708], [731, 775], [664, 848], [603, 921], [591, 958], [603, 1006]],
  // Pracinha em anel.
  [[1032, 505], [1075, 555], [1032, 605], [990, 575], [990, 530], [1032, 505]],
  // Raios norte e nordeste.
  [[1032, 505], [1045, 420], [1060, 318]],
  [[1062, 505], [1125, 436], [1189, 367], [1256, 318]],
  // Raio sul até o norte das Carruagens.
  [[1032, 605], [1008, 665], [1005, 735]],
  // Norte das Carruagens.
  [[786, 708], [865, 739], [950, 739], [1005, 735], [1108, 739], [1188, 739]],
  // Avenida sob Teatro e Banco.
  [[875, 318], [950, 318], [1060, 318], [1256, 318], [1400, 318], [1593, 318]],
  [[875, 165], [875, 318]],
  [[1256, 120], [1256, 318]],
  [[1593, 130], [1593, 255], [1593, 318], [1593, 470], [1593, 577], [1593, 616], [1577, 707], [1565, 791], [1565, 900], [1565, 992], [1565, 1060]],
  // Rua entre Farmácia e Bar, e ao norte da Casa de Holmes.
  [[1075, 555], [1188, 577], [1252, 577], [1400, 577], [1593, 577]],
  [[1593, 616], [1750, 616], [1890, 616]],
  // Verticais a oeste do Bar e da Scotland Yard.
  [[1188, 577], [1188, 739], [1208, 850], [1208, 1055]],
  [[1252, 577], [1252, 700], [1262, 770], [1300, 791], [1400, 791], [1565, 791]],
  // Sul da Casa de Holmes.
  [[1565, 992], [1750, 992], [1890, 992]],
  // Cais das Docas e rua sul das Carruagens.
  [[40, 705], [180, 785], [335, 855], [500, 920], [603, 1006], [660, 1050], [800, 1055], [950, 1055], [1100, 1055], [1208, 1055]],
];

export interface StreetHouse {
  id: string;
  x: number;
  y: number;
  /** Direção da rua pintada nesta casa, em graus (o marcador gira junto). */
  angle: number;
}

export interface MapNode {
  id: string;
  name: string;
  x: number;
  y: number;
  kind: "location" | "street";
  angle: number;
}

export interface LocationOnMap extends LocationDef {
  /** Casa de rua da entrada principal (junto à setinha pintada). */
  entranceHouseId: string;
  entranceHouse: { x: number; y: number };
  entranceAngle: number;
  /** Todas as casas de entrada ligadas ao local. */
  entranceHouseIds: string[];
}

export interface GameMap {
  nodes: MapNode[];
  adjacency: Record<string, string[]>;
  locations: LocationOnMap[];
  streets: StreetHouse[];
  board: { width: number; height: number; titleH: number; house: number; step: number; image: string };
}

function pointInPolygon(x: number, y: number, points: Array<[number, number]>): boolean {
  let inside = false;
  for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
    const [xi, yi] = points[i];
    const [xj, yj] = points[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

interface Pontos {
  houses: Array<{ id: string; x: number; y: number }>;
  edges: Array<[string, string]>;
  locations: Record<string, { entrances: string[]; pawn: { x: number; y: number }; lock: { x: number; y: number } }>;
}

// public/pontos.json (gerado pelo editor de pontos) substitui o mapa do código.
// Dois caminhos: rodando de src/ ou do servidor.js na raiz.
function lerPontos(): Pontos | null {
  for (const rel of ["../public/pontos.json", "./public/pontos.json"]) {
    const file = fileURLToPath(new URL(rel, import.meta.url));
    if (existsSync(file)) return JSON.parse(readFileSync(file, "utf8"));
  }
  return null;
}

function buildMap(pontos: Pontos | null = lerPontos()): GameMap {
  const houses: StreetHouse[] = [];
  const adjacency: Record<string, string[]> = {};
  const MERGE = 36;

  const connect = (a: string, b: string) => {
    if (a === b) return;
    if (!adjacency[a].includes(b)) adjacency[a].push(b);
    if (!adjacency[b].includes(a)) adjacency[b].push(a);
  };

  // Casa perto de uma já existente funde-se nela: é assim que cruzamentos
  // e entradas ancoradas nas setinhas ligam às ruas amostradas.
  const placeHouse = (x: number, y: number, angle: number | null): string => {
    for (const h of houses) {
      if (Math.hypot(h.x - x, h.y - y) <= MERGE) {
        if (angle !== null && h.angle === 0) h.angle = Math.round(angle);
        return h.id;
      }
    }
    const id = `rua-${houses.length + 1}`;
    houses.push({ id, x: Math.round(x), y: Math.round(y), angle: Math.round(angle ?? 0) });
    adjacency[id] = [];
    return id;
  };

  // Primeiro as casas de entrada, exatamente nas setinhas pintadas.
  const entranceHouseIds = new Map<string, string[]>();
  if (pontos) {
    for (const h of pontos.houses) {
      houses.push({ id: h.id, x: h.x, y: h.y, angle: 0 });
      adjacency[h.id] = [];
    }
    for (const [a, b] of pontos.edges) {
      connect(a, b);
      const p = houses.find((h) => h.id === a)!;
      const q = houses.find((h) => h.id === b)!;
      p.angle = q.angle = Math.round((Math.atan2(q.y - p.y, q.x - p.x) * 180) / Math.PI);
    }
    for (const loc of LOCATIONS) entranceHouseIds.set(loc.id, pontos.locations[loc.id].entrances);
  } else for (const loc of LOCATIONS) {
    entranceHouseIds.set(
      loc.id,
      loc.entrances.map((e) => placeHouse(e.x, e.y, null)),
    );
  }

  // Anda por cada rua pintada colocando casas a cada `step` pixels de
  // arco, mais os pontos de passagem (curvas e cruzamentos).
  for (const path of pontos ? [] : STREET_PATHS) {
    const segs: Array<{ start: number; len: number }> = [];
    let total = 0;
    for (let i = 0; i + 1 < path.length; i++) {
      const len = Math.hypot(path[i + 1][0] - path[i][0], path[i + 1][1] - path[i][1]);
      segs.push({ start: total, len });
      total += len;
    }
    const marks = new Set<number>([0, total]);
    for (let d = BOARD.step; d < total; d += BOARD.step) marks.add(d);
    for (const s of segs) marks.add(s.start);

    const at = (dist: number): { x: number; y: number; angle: number } => {
      for (let i = 0; i < segs.length; i++) {
        const { start, len } = segs[i];
        if (dist <= start + len || i === segs.length - 1) {
          const t = len === 0 ? 0 : (dist - start) / len;
          const [x1, y1] = path[i];
          const [x2, y2] = path[i + 1];
          return {
            x: x1 + (x2 - x1) * t,
            y: y1 + (y2 - y1) * t,
            angle: (Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI,
          };
        }
      }
      const [x, y] = path[path.length - 1];
      return { x, y, angle: 0 };
    };

    let prevId: string | null = null;
    for (const m of [...marks].sort((a, b) => a - b)) {
      const p = at(m);
      const id = placeHouse(p.x, p.y, p.angle);
      if (prevId) connect(prevId, id);
      prevId = id;
    }
  }

  // Trechos longos demais ganham uma casa no meio, sobre a mesma rua:
  // nenhum salto de peão fica desproporcional ao resto do tabuleiro.
  for (let round = 0; round < (pontos ? 0 : 2); round++) {
    const long: Array<[string, string]> = [];
    for (const a of Object.keys(adjacency)) {
      for (const b of adjacency[a]) {
        if (a >= b) continue;
        const ha = houses.find((h) => h.id === a)!;
        const hb = houses.find((h) => h.id === b)!;
        if (Math.hypot(ha.x - hb.x, ha.y - hb.y) > 125) long.push([a, b]);
      }
    }
    if (!long.length) break;
    for (const [a, b] of long) {
      const ha = houses.find((h) => h.id === a)!;
      const hb = houses.find((h) => h.id === b)!;
      adjacency[a] = adjacency[a].filter((n) => n !== b);
      adjacency[b] = adjacency[b].filter((n) => n !== a);
      const angle = (Math.atan2(hb.y - ha.y, hb.x - ha.x) * 180) / Math.PI;
      const mid = placeHouse((ha.x + hb.x) / 2, (ha.y + hb.y) / 2, angle);
      connect(a, mid);
      connect(mid, b);
    }
  }

  // Sanidade do mapeamento: casa de rua nunca cai dentro de um bloco
  // pintado (o contorno é aproximado e já vem encolhido nas bordas).
  for (const h of pontos ? [] : houses) {
    for (const loc of LOCATIONS) {
      if (pointInPolygon(h.x, h.y, loc.block)) {
        throw new Error(`Casa ${h.id} (${h.x},${h.y}) dentro do bloco pintado de ${loc.id}`);
      }
    }
  }

  const nodes: MapNode[] = houses.map((h) => ({
    id: h.id, name: "Rua", x: h.x, y: h.y, kind: "street" as const, angle: h.angle,
  }));

  const locations: LocationOnMap[] = LOCATIONS.map((base) => {
    const ids = entranceHouseIds.get(base.id)!;
    let loc = base;
    if (pontos) {
      const p = pontos.locations[base.id];
      const entrances = ids.map((id, i) => {
        const h = houses.find((c) => c.id === id)!;
        return { x: h.x, y: h.y, angle: base.entrances[i]?.angle ?? 0 };
      });
      loc = { ...base, pawn: p.pawn, lock: p.lock, entrances };
    }
    nodes.push({
      id: loc.id, name: loc.name, x: loc.pawn.x, y: loc.pawn.y, kind: "location", angle: 0,
    });
    adjacency[loc.id] = [];
    for (const id of ids) connect(loc.id, id);
    const main = houses.find((h) => h.id === ids[0])!;
    return {
      ...loc,
      entranceHouseId: ids[0],
      entranceHouse: { x: main.x, y: main.y },
      entranceAngle: loc.entrances[0].angle,
      entranceHouseIds: ids,
    };
  });

  // A cidade inteira tem que ser alcançável a partir da Casa de Holmes.
  const seen = new Set<string>(["holmes"]);
  const queue = ["holmes"];
  while (queue.length) {
    const cur = queue.shift()!;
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
      image: BOARD.image,
    },
  };
}

export const MAP: GameMap = buildMap();

export function nodeById(id: string): MapNode | undefined {
  return MAP.nodes.find((n) => n.id === id);
}

export function isLocation(id: string): boolean {
  return LOCATIONS.some((l) => l.id === id);
}

export function locationName(id: string): string {
  return LOCATIONS.find((l) => l.id === id)?.name ?? id;
}

function bfs(from: string) {
  const dist = new Map<string, number>([[from, 0]]);
  const parent = new Map<string, string>();
  const queue = [from];
  while (queue.length) {
    const cur = queue.shift()!;
    const d = dist.get(cur)!;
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

/** Nós alcançáveis a partir de `from` andando de 1 até `steps` casas. */
export function reachableNodes(from: string, steps: number): string[] {
  return reachableWithDistance(from, steps).map((r) => r.id);
}

/** Como reachableNodes, mas com a distância de cada destino, ordenado. */
export function reachableWithDistance(from: string, steps: number): Array<{ id: string; distance: number }> {
  const { dist } = bfs(from);
  return [...dist.entries()]
    .filter(([, d]) => d >= 1 && d <= steps)
    .map(([id, distance]) => ({ id, distance }))
    .sort((a, b) => a.distance - b.distance || a.id.localeCompare(b.id));
}

/** Distância mínima (em casas) entre dois nós. */
export function distanceBetween(from: string, to: string): number {
  if (from === to) return 0;
  return bfs(from).dist.get(to) ?? Infinity;
}

/** Caminho mais curto de `from` até `to`, incluindo os dois extremos. */
export function pathBetween(from: string, to: string): string[] {
  if (from === to) return [from];
  const { dist, parent } = bfs(from);
  if (!dist.has(to)) return [];
  const path = [to];
  let cur = to;
  while (cur !== from) {
    cur = parent.get(cur)!;
    path.unshift(cur);
  }
  return path;
}

/** Nome do local mais perto de um nó (para descrever casas de rua). */
export function nearestLocationName(nodeId: string): string {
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
