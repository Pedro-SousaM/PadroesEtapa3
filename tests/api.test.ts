import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { iniciarAmbienteTemporario } from "../scripts/ambiente-temporario.js";

let ambiente: Awaited<ReturnType<typeof iniciarAmbienteTemporario>>;

beforeAll(async () => {
  ambiente = await iniciarAmbienteTemporario();
}, 30_000);

afterAll(async () => {
  await ambiente?.encerrar();
});

async function requisicao(caminho: string, status: number, corpo?: unknown) {
  const resposta = await fetch(
    ambiente.base + caminho,
    corpo === undefined
      ? {}
      : {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(corpo),
        },
  );
  const dados = await resposta.json();
  expect(resposta.status, JSON.stringify(dados)).toBe(status);
  return dados;
}

const xbox = { jogoId: 1, plataformaId: 1, dias: 2 };
const pc = { jogoId: 2, plataformaId: 2, dias: 5, quantidade: 2 };

async function criarLocacao(corpo: unknown) {
  const criada = await requisicao("/locacoes", 201, corpo);
  expect(criada).toMatchObject({
    id: expect.any(Number),
    data: expect.any(String),
    totalCentavos: expect.any(Number),
  });
  return criada as { id: number; data: string; totalCentavos: number };
}

describe("API REST com Express, Prisma e SQLite", () => {
  it("lista os clientes sem credenciais e o catálogo com diárias por plataforma", async () => {
    const clientes = await requisicao("/clientes", 200);
    expect(clientes).toContainEqual({ id: 1, nome: "Ana Silva" });
    const jogos = await requisicao("/jogos", 200);
    expect(jogos).toContainEqual({
      id: 1,
      titulo: "Forza Horizon 5",
      plataformas: [
        { id: 1, nome: "Xbox", precoDiarioCentavos: 750 },
        { id: 2, nome: "PC", precoDiarioCentavos: 500 },
      ],
    });
  });

  it("cria, adiciona jogos, recarrega a locação e calcula o total pelo servidor", async () => {
    const inicio = Date.now();
    const locacao = await criarLocacao({ clienteId: 1, data: "2000-01-01" });
    expect(locacao.totalCentavos).toBe(0);
    expect(Date.parse(locacao.data)).toBeGreaterThanOrEqual(inicio);
    expect(Date.parse(locacao.data)).toBeLessThanOrEqual(Date.now());

    const rota = `/locacoes/${locacao.id}`;
    const primeira = await requisicao(rota + "/jogos", 201, { ...xbox, precoDiarioCentavos: 1 });
    expect(primeira).toHaveProperty("totalCentavos", 1500);
    const segunda = await requisicao(rota + "/jogos", 201, pc);
    expect(segunda).toEqual({
      id: locacao.id,
      clienteId: 1,
      data: locacao.data,
      itens: [
        { ...xbox, quantidade: 1, precoDiarioCentavos: 750, subtotalCentavos: 1500 },
        { ...pc, precoDiarioCentavos: 325, subtotalCentavos: 3250 },
      ],
      totalCentavos: 4750,
    });
    expect(await requisicao(rota, 200)).toEqual(segunda);
    expect(await requisicao("/locacoes", 200)).toContainEqual(segunda);
    expect(await requisicao(rota + "/total", 200)).toEqual({
      locacaoId: locacao.id,
      totalCentavos: 4750,
    });
  });

  it("aceita vários itens na criação e conserva o preço já contratado", async () => {
    const { prisma } = ambiente;
    const locacao = await criarLocacao({ clienteId: 2, itens: [xbox, pc] });
    const where = { jogoId_plataformaId: { jogoId: 1, plataformaId: 1 } };
    try {
      await prisma.jogoPlataforma.update({ where, data: { precoDiarioCentavos: 999 } });
      const total = await requisicao(`/locacoes/${locacao.id}/total`, 200);
      expect(total).toHaveProperty("totalCentavos", 4750);
      const nova = await criarLocacao({ clienteId: 1, itens: [xbox] });
      expect(nova.totalCentavos).toBe(1998);
    } finally {
      await prisma.jogoPlataforma.update({ where, data: { precoDiarioCentavos: 750 } });
    }
  });

  it("rejeita combinações indisponíveis sem gravar uma locação parcial", async () => {
    const { prisma } = ambiente;
    const antes = await prisma.locacao.count();
    const incompativel = { ...xbox, plataformaId: 3 };
    const resposta = await requisicao("/locacoes", 422, {
      clienteId: 1,
      itens: [pc, incompativel],
    });
    expect(resposta).toHaveProperty("erro", expect.stringMatching(/plataforma/));
    expect(await prisma.locacao.count()).toBe(antes);
    const locacao = await criarLocacao({ clienteId: 1, itens: [pc] });
    await requisicao(`/locacoes/${locacao.id}/jogos`, 422, incompativel);
    expect(await requisicao(`/locacoes/${locacao.id}`, 200)).toEqual(locacao);
  });

  it("distingue cliente, jogo ou locação inexistentes", async () => {
    expect(await requisicao("/locacoes", 404, { clienteId: 999 })).toHaveProperty(
      "erro",
      "Cliente não encontrado.",
    );
    const pedido = { clienteId: 1, itens: [{ ...pc, jogoId: 999 }] };
    expect(await requisicao("/locacoes", 404, pedido)).toHaveProperty(
      "erro",
      "Jogo não encontrado.",
    );
    await requisicao("/locacoes/999", 404);
    await requisicao("/locacoes/999/total", 404);
    await requisicao("/locacoes/999/jogos", 404, xbox);
  });

  it.each([
    {},
    { clienteId: "1" },
    { clienteId: 1, itens: null },
    { clienteId: 1, itens: [null] },
    { clienteId: 1, itens: [{ ...pc, dias: 0 }] },
    { clienteId: 1, itens: [{ ...pc, dias: 2.5 }] },
    { clienteId: 1, itens: [{ ...pc, quantidade: -1 }] },
    { clienteId: 1, itens: [{ ...pc, quantidade: null }] },
    { clienteId: 1, itens: [{ ...pc, plataformaId: 2 ** 31 }] },
  ])("retorna 400 para campos inválidos em %j", async (corpo) => {
    expect(await requisicao("/locacoes", 400, corpo)).toHaveProperty("erro");
  });

  it("rejeita um ID malformado e retorna JSON para erros de sintaxe", async () => {
    await requisicao("/locacoes/1abc", 400);
    const resposta = await fetch(ambiente.base + "/locacoes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{",
    });
    expect(resposta.status).toBe(400);
    expect(await resposta.json()).toEqual({ erro: "JSON inválido." });
  });
});
