// Servidor para Node (o runtime do Termux, no celular): serve as páginas
// /tv e /jogar e o WebSocket do jogo, sem dependências externas.
// No celular, o comando é um só:  node servidor.js
// (servidor.js é este arquivo compilado para JS puro, na raiz do projeto;
//  em Node 22.18+ também roda direto da fonte: node src/server-node.ts)

import { createServer } from "node:http";
import { existsSync, readFile } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { Hub, STATIC_ROUTES, type ClientConn } from "./hub.ts";
import { acceptWebSocket } from "./websocket-node.ts";
import { imprimirEnderecos } from "./enderecos.ts";

const PORT = Number(process.env.PORT ?? 2212);
const HOST = process.env.HOST ?? "0.0.0.0";

// A pasta public/ fica ao lado da raiz do projeto. Da fonte (src/) ela está
// um nível acima; do servidor.js compilado (raiz), está ao lado.
const publicDir = [
  fileURLToPath(new URL("../public/", import.meta.url)),
  fileURLToPath(new URL("./public/", import.meta.url)),
  join(process.cwd(), "public"),
].find((dir) => existsSync(dir)) ?? join(process.cwd(), "public");

const hub = new Hub();

const server = createServer((req, res) => {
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
    const headers: Record<string, string> = { "content-type": contentType, "cache-control": "no-store" };
    if (contentType === "image/webp") headers["cache-control"] = "public, max-age=86400";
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
  const client: ClientConn = {
    data: { role: null, code: null, playerId: null },
    send: () => {},
  };
  const conn = acceptWebSocket(req, socket, head, {
    onMessage: (text) => hub.message(client, text),
    onClose: () => hub.disconnect(client),
  });
  if (!conn) {
    socket.destroy();
    return;
  }
  client.send = (text) => conn.send(text);
  hub.connect(client);
});

server.listen(PORT, HOST, () => imprimirEnderecos(PORT));
