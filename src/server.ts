// Servidor para Bun (PC): serve as páginas /tv e /jogar e o WebSocket do
// jogo. Roda na rede local de casa. Sem dependências externas.
// Para rodar no celular (Termux/Node), veja src/server-node.ts.

import { Hub, STATIC_ROUTES, type ClientConn, type ClientData } from "./hub.ts";
import { imprimirEnderecos } from "./enderecos.ts";

const PORT = Number(process.env.PORT ?? 2212);
const HOST = process.env.HOST ?? "0.0.0.0";

const hub = new Hub();
const conns = new Map<import("bun").ServerWebSocket<ClientData>, ClientConn>();

const publicDir = new URL("../public/", import.meta.url).pathname;

async function serveFile(name: string, contentType: string) {
  const file = Bun.file(publicDir + name);
  if (!(await file.exists())) return new Response("Não encontrado", { status: 404 });
  const headers: Record<string, string> = { "content-type": contentType, "cache-control": "no-store" };
  // A imagem do tabuleiro é grande e não muda durante a partida.
  if (contentType === "image/webp") headers["cache-control"] = "public, max-age=86400";
  return new Response(file, { headers });
}

const server = Bun.serve<ClientData>({
  port: PORT,
  hostname: HOST,
  async fetch(req, server) {
    const url = new URL(req.url);
    if (url.pathname === "/ws") {
      const ok = server.upgrade(req, { data: { role: null, code: null, playerId: null } });
      return ok ? undefined : new Response("WebSocket falhou", { status: 400 });
    }
    const route = STATIC_ROUTES[url.pathname];
    if (!route) return new Response("Não encontrado", { status: 404 });
    return serveFile(route[0], route[1]);
  },
  websocket: {
    open(ws) {
      const client: ClientConn = {
        data: ws.data,
        send: (text) => ws.send(text),
      };
      // O hub troca client.data ao entrar numa partida; espelha no ws.data.
      Object.defineProperty(client, "data", {
        get: () => ws.data,
        set: (value: ClientData) => {
          ws.data = value;
        },
      });
      conns.set(ws, client);
      hub.connect(client);
    },
    message(ws, message) {
      const client = conns.get(ws);
      if (client) hub.message(client, String(message));
    },
    close(ws) {
      const client = conns.get(ws);
      conns.delete(ws);
      if (client) hub.disconnect(client);
    },
  },
});

imprimirEnderecos(server.port);
