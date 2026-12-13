import { iniciarAmbienteTemporario } from "./ambiente-temporario.js";

type Jogo = {
  id: number;
  titulo: string;
  plataformas: { id: number; nome: string; precoDiarioCentavos: number }[];
};

type Locacao = {
  id: number;
  data: string;
  itens: {
    jogoId: number;
    plataformaId: number;
    precoDiarioCentavos: number;
    dias: number;
    quantidade: number;
    subtotalCentavos: number;
  }[];
};

const reais = (centavos: number) =>
  (centavos / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

const { base, encerrar } = await iniciarAmbienteTemporario();

async function chamar<T>(rota: string, corpo?: object, esperado = corpo ? 201 : 200): Promise<T> {
  const metodo = corpo ? "POST" : "GET";
  const resposta = await fetch(base + rota, {
    method: metodo,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(corpo),
  });
  console.log(`${metodo} ${rota} → ${resposta.status}`);
  if (resposta.status !== esperado) throw new Error(await resposta.text());
  return (await resposta.json()) as T;
}

try {
  console.log("\n1. Consultar as diárias por plataforma");
  const jogos = await chamar<Jogo[]>("/jogos");
  console.table(
    jogos.flatMap((jogo) =>
      jogo.plataformas.map((p) => ({
        Jogo: jogo.titulo,
        Plataforma: p.nome,
        Diária: reais(p.precoDiarioCentavos),
      })),
    ),
  );

  console.log("\n2. Abrir uma locação e adicionar dois jogos");
  const [cliente] = await chamar<{ id: number; nome: string }[]>("/clientes");
  const locacao = await chamar<Locacao>("/locacoes", { clienteId: cliente.id });
  const rota = `/locacoes/${locacao.id}`;
  console.log(
    `${cliente.nome} • Locação #${locacao.id} • ${new Date(locacao.data).toLocaleString("pt-BR")}`,
  );
  await chamar(rota + "/jogos", { jogoId: 1, plataformaId: 1, dias: 2 });
  await chamar(rota + "/jogos", { jogoId: 2, plataformaId: 2, dias: 5, quantidade: 2 });

  console.log("\n3. Tentar incluir Forza Horizon 5 para PS4");
  const falha = await chamar<{ erro: string }>(
    rota + "/jogos",
    { jogoId: 1, plataformaId: 3, dias: 1 },
    422,
  );
  console.log(falha.erro);

  console.log("\n4. Conferir os itens gravados e o total");
  const gravada = await chamar<Locacao>(rota);
  console.table(
    gravada.itens.map((item) => {
      const jogo = jogos.find((j) => j.id === item.jogoId)!;
      const plataforma = jogo.plataformas.find((p) => p.id === item.plataformaId)!;
      return {
        Jogo: jogo.titulo,
        Plataforma: plataforma.nome,
        Diária: reais(item.precoDiarioCentavos),
        Dias: item.dias,
        Quantidade: item.quantidade,
        Subtotal: reais(item.subtotalCentavos),
      };
    }),
  );
  const { totalCentavos } = await chamar<{ totalCentavos: number }>(rota + "/total");
  console.log(`Total da locação de ${cliente.nome} — ${reais(totalCentavos)}\n`);
} finally {
  await encerrar();
}
