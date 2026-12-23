// Casos do jogo. Conteúdo original, escrito para este projeto.
// Nunca copiar casos da Grow. Clássicos de Holmes adaptados entram aqui
// nas próximas fases (domínio público).

export interface CaseQuestion {
  id: string;
  label: string;
  options: string[];
}

export interface GameCase {
  id: string;
  title: string;
  difficulty: "fácil" | "médio" | "difícil";
  estimatedMinutes: number;
  /** História lida em voz alta para todos no início. */
  story: string;
  questions: CaseQuestion[];
  /** Pista privada de cada local, por id de local do mapa. */
  clues: Record<string, string>;
  /** Respostas corretas, por id de pergunta. Nunca vai para o cliente
   *  antes do fim da partida. */
  solution: Record<string, string>;
  /** Texto de revelação, mostrado na TV quando alguém acerta. */
  solutionText: string;
}

export const CASES: GameCase[] = [
  {
    id: "relogio-parque",
    title: "O Caso do Relógio do Parque",
    difficulty: "médio",
    estimatedMinutes: 45,
    story:
      "Londres, uma manhã de névoa. Edmund Harrow, antiquário e relojoeiro respeitado, foi encontrado morto ao amanhecer num banco do parque, o relógio de bolso parado às 23h40. Não há ferimentos visíveis. Quatro pessoas estiveram perto dele nas últimas horas: Clara Vane, sua sobrinha e herdeira; Tobias Reed, seu sócio na loja de antiguidades; o Dr. Silas Morton, seu médico; e Agnes Pike, sua governanta há vinte anos. A Scotland Yard chamou vocês. Descubram quem o matou, como, por quê — e onde o crime realmente aconteceu. Voltem à Casa de Holmes quando tiverem a solução.",
    questions: [
      {
        id: "assassino",
        label: "Quem matou Edmund Harrow?",
        options: ["Clara Vane", "Tobias Reed", "Dr. Silas Morton", "Agnes Pike"],
      },
      {
        id: "arma",
        label: "Como ele foi morto?",
        options: [
          "Arsênico no chá",
          "Digitalis em excesso",
          "Golpe com um objeto pesado",
          "Estrangulamento",
        ],
      },
      {
        id: "motivo",
        label: "Qual foi o motivo?",
        options: [
          "Esconder a falsificação de relógios antigos",
          "Receber a herança",
          "Pagar dívidas de jogo",
          "Ciúme antigo",
        ],
      },
      {
        id: "local",
        label: "Onde o crime realmente aconteceu?",
        options: ["Charutaria", "Parque", "Hotel", "Docas"],
      },
    ],
    clues: {
      holmes:
        "Bilhete de Watson sobre a mesa: “Quando tiver as quatro respostas, volte aqui e acuse. Errar não elimina ninguém — mas a acusação fica pública e você perde a próxima rodada. Anote tudo na caderneta.”",
      parque:
        "O corpo foi achado num banco, mas repare: choveu a noite toda e a lama cobre o caminho inteiro — menos os sapatos de Harrow, limpos e secos. Há marcas de arrasto da trilha até o banco e, na lama, uma moeda antiga rara, do tipo que colecionadores guardam em estojo.",
      museu:
        "O curador conta que Harrow doou um relógio raríssimo na semana passada e parecia preocupado: “Ele disse que descobriu que peças falsas estavam saindo da própria loja com certificado dele. Ia expor tudo, custasse a quem custasse. O sócio dele, Tobias, nem foi à cerimônia.”",
      teatro:
        "O porteiro lembra bem da noite: Agnes Pike assistiu à peça inteira da primeira fila e chorou no final. Tobias Reed, que tinha camarote, saiu no intervalo, por volta das 22h30, e não voltou. “Ele é canhoto, assinou o livro de presença com a mão esquerda, borrando a tinta.”",
      livraria:
        "Harrow encomendou um guia de avaliação de relógios antigos e deixou uma anotação na margem do pedido: “Conferir os certificados de T. antes de sexta.” Clara Vane, por outro lado, só comprou romances — três, na mesma tarde.",
      charutaria:
        "O dono fecha às 23h, mas naquela noite deixou Harrow e Tobias Reed usarem a sala dos fundos para “tratar de negócios”. Ouviu vozes até umas 23h30. Tobias saiu sozinho perto da meia-noite, dizendo que Harrow ficaria descansando. No cinzeiro da sala, cinza de um fumo raro, o mesmo encontrado no casaco do morto. A xícara de chá de Harrow ainda estava lá, com um resíduo esbranquiçado no fundo.",
      farmacia:
        "No livro de venenos consta a venda de arsênico na véspera, assinada “E. Harrow”. O farmacêutico estranhou: “O senhor Harrow comprava aqui há anos e era destro. Essa assinatura foi feita com a mão esquerda — a tinta borrou para o lado errado.”",
      banco:
        "O gerente, a contragosto, revela: a conta da loja está no vermelho há meses, com retiradas de Tobias Reed que Harrow desconhecia. Já Clara Vane, a herdeira, não ganharia quase nada — o seguro de vida do tio venceu no ano passado e a loja está endividada.",
      bar:
        "O dono do bar ri da pergunta: “Harrow aqui? Ele não bebia uma gota. Só chá, e nem era aqui.” Naquela noite, quem apareceu foi o Dr. Morton, por volta das 22h, procurando Harrow — e foi embora ao saber que ele não viria.",
      hotel:
        "A recepcionista confirma: Clara Vane passou a noite no hotel, jantou no salão às 23h diante de dez testemunhas e subiu para o quarto. O Dr. Morton também esteve lá a noite toda, atendendo um hóspede doente no terceiro andar — assinou o registro às 23h15 e às 2h da manhã. O quarto reservado para Harrow nem foi usado: a cama estava intacta.",
      penhores:
        "O penhorista mostra um relógio “antigo” com certificado assinado por Harrow — mas a máquina é moderna, uma falsificação grosseira. “Quem penhorou foi Tobias Reed, usando moedas antigas raras como parte do pagamento. O senhor Harrow veio aqui na véspera, reconheceu a peça e ficou furioso. Disse que aquilo acabava com a loja.”",
      chaveiro:
        "O chaveiro fez, na semana passada, uma cópia da chave da sala dos fundos da charutaria. “Quem encomendou foi Tobias Reed. Disse que era para o sócio não precisar esperar ele abrir.” A chave original de Harrow, aliás, foi encontrada no bolso do casaco dele, no parque.",
      scotlandyard:
        "O relatório do legista: morte por envenenamento, entre 23h30 e 23h45, compatível com o relógio parado às 23h40. Não há lama nos sapatos nem sinais de luta. “Ele não morreu no parque. Foi levado para lá já morto.”",
      carruagens:
        "Um cocheiro conta que, pouco antes da meia-noite, levou um homem da charutaria até as docas. O passageiro carregava um baú pesado e pagou com uma moeda antiga rara. “Ele segurava as rédeas da porta com a mão esquerda. Canhoto, com certeza.”",
      docas:
        "Um estivador viu, depois da meia-noite, um homem descarregar um baú de uma carruagem e arrastá-lo na direção do parque. “Pensei que fosse contrabando. Ele voltou sem o baú, apressado, e ainda me pagou para não ter visto nada — com uma moeda antiga, dessas de colecionador.”",
    },
    solution: {
      assassino: "Tobias Reed",
      arma: "Arsênico no chá",
      motivo: "Esconder a falsificação de relógios antigos",
      local: "Charutaria",
    },
    solutionText:
      "Tobias Reed falsificava relógios antigos e os vendia com certificados em nome de Harrow, enquanto esvaziava a conta da loja. Quando Harrow descobriu — no museu, na livraria e na casa de penhores as pistas se fecham —, Tobias preparou o crime: comprou arsênico na farmácia assinando com a mão esquerda, fez cópia da chave da sala dos fundos da charutaria e, naquela noite, serviu o chá envenenado ao sócio. Harrow morreu às 23h40, como marca o relógio. Depois, Tobias levou o corpo num baú de carruagem até as docas e o arrastou até o parque, deixando sapatos limpos demais para uma noite de lama — e uma moeda rara para trás. Clara não ganhava nada com a morte, Agnes estava no teatro e o Dr. Morton, no hotel. Caso encerrado.",
  },
];

export function caseById(id: string): GameCase | undefined {
  return CASES.find((c) => c.id === id);
}
