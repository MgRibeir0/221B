// Imprime os endereços para abrir na TV e nos celulares, incluindo o IP
// local na rede Wi-Fi — é esse IP que se digita no navegador da TV.

import { networkInterfaces } from "node:os";

export function imprimirEnderecos(port: number) {
  console.log("221B — Scotland Yard digital (protótipo)");
  console.log(`Neste aparelho:  http://localhost:${port}/tv`);
  const ips: string[] = [];
  for (const lista of Object.values(networkInterfaces())) {
    for (const iface of lista ?? []) {
      if (iface.family === "IPv4" && !iface.internal) ips.push(iface.address);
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
