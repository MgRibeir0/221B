// Servidor WebSocket mínimo (RFC 6455) para o Node, sem dependências.
// Cobre o que o jogo usa: mensagens de texto (com fragmentação), ping/pong
// e fechamento. É o equivalente ao WebSocket nativo do Bun.serve.

import { createHash } from "node:crypto";
import type { IncomingMessage } from "node:http";
import type { Socket } from "node:net";

const GUID = "258EAFA5-E914-47DA-95CA-C5AB0DC85B11";

export interface WsHandlers {
  onMessage(text: string): void;
  onClose(): void;
}

export interface WsConnection {
  send(text: string): void;
  close(): void;
}

/** Monta um frame do servidor (sem máscara, como manda o protocolo). */
function frame(opcode: number, payload: Buffer): Buffer {
  const len = payload.length;
  let header: Buffer;
  if (len < 126) {
    header = Buffer.from([0x80 | opcode, len]);
  } else if (len <= 0xffff) {
    header = Buffer.alloc(4);
    header[0] = 0x80 | opcode;
    header[1] = 126;
    header.writeUInt16BE(len, 2);
  } else {
    header = Buffer.alloc(10);
    header[0] = 0x80 | opcode;
    header[1] = 127;
    header.writeBigUInt64BE(BigInt(len), 2);
  }
  return Buffer.concat([header, payload]);
}

/**
 * Completa o handshake de upgrade e passa a falar WebSocket no socket.
 * Devolve null se o pedido não for um upgrade válido.
 */
export function acceptWebSocket(
  req: IncomingMessage,
  socket: Socket,
  head: Buffer,
  handlers: WsHandlers,
): WsConnection | null {
  const key = req.headers["sec-websocket-key"];
  if (!key || typeof key !== "string") return null;
  const accept = createHash("sha1").update(key + GUID).digest("base64");
  socket.write(
    "HTTP/1.1 101 Switching Protocols\r\n" +
      "Upgrade: websocket\r\n" +
      "Connection: Upgrade\r\n" +
      `Sec-WebSocket-Accept: ${accept}\r\n` +
      "\r\n",
  );
  socket.setNoDelay(true);

  let buffer = Buffer.alloc(0);
  let fragments: Buffer[] = [];
  let closed = false;

  const conn: WsConnection = {
    send(text: string) {
      if (!closed && socket.writable) socket.write(frame(0x1, Buffer.from(text, "utf8")));
    },
    close() {
      finish();
      try {
        socket.end(frame(0x8, Buffer.alloc(0)));
      } catch {}
    },
  };

  function finish() {
    if (closed) return;
    closed = true;
    handlers.onClose();
  }

  function handleFrame(fin: boolean, opcode: number, payload: Buffer) {
    switch (opcode) {
      case 0x0: // continuação de mensagem fragmentada
        fragments.push(payload);
        if (fin) {
          const whole = Buffer.concat(fragments);
          fragments = [];
          handlers.onMessage(whole.toString("utf8"));
        }
        break;
      case 0x1: // texto
        if (fin) handlers.onMessage(payload.toString("utf8"));
        else fragments = [payload];
        break;
      case 0x8: // fechamento pedido pelo cliente
        conn.close();
        break;
      case 0x9: // ping -> pong com o mesmo payload
        if (!closed && socket.writable) socket.write(frame(0xa, payload));
        break;
      case 0xa: // pong: nada a fazer
        break;
      default: // binário e afins: o jogo só fala texto
        conn.close();
    }
  }

  function drain() {
    for (;;) {
      if (buffer.length < 2) return;
      const fin = (buffer[0] & 0x80) !== 0;
      const opcode = buffer[0] & 0x0f;
      const masked = (buffer[1] & 0x80) !== 0;
      let len = buffer[1] & 0x7f;
      let offset = 2;
      if (len === 126) {
        if (buffer.length < offset + 2) return;
        len = buffer.readUInt16BE(offset);
        offset += 2;
      } else if (len === 127) {
        if (buffer.length < offset + 8) return;
        const big = buffer.readBigUInt64BE(offset);
        if (big > 10_000_000n) return conn.close(); // mensagem absurda: encerra
        len = Number(big);
        offset += 8;
      }
      let mask: Buffer | null = null;
      if (masked) {
        if (buffer.length < offset + 4) return;
        mask = buffer.subarray(offset, offset + 4);
        offset += 4;
      }
      if (buffer.length < offset + len) return;
      let payload = buffer.subarray(offset, offset + len);
      if (mask) {
        payload = Buffer.from(payload);
        for (let i = 0; i < payload.length; i++) payload[i] ^= mask[i % 4];
      }
      buffer = buffer.subarray(offset + len);
      handleFrame(fin, opcode, Buffer.from(payload));
      if (closed) return;
    }
  }

  socket.on("data", (chunk: Buffer) => {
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
