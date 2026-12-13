import { describe, expect, it, vi } from "vitest";
import { NaoEncontrado } from "../src/application/nao-encontrado.js";
import type { RepositorioDeLocacao } from "../src/application/ports/output/repositorio-de-locacao.js";
import { ServicoDeLocacao } from "../src/application/services/servico-de-locacao.js";
import { Cliente } from "../src/domain/entities/cliente.js";
import { Jogo } from "../src/domain/entities/jogo.js";
import { Locacao } from "../src/domain/entities/locacao.js";
import { Plataforma } from "../src/domain/entities/plataforma.js";

function montarServico() {
  const cliente = new Cliente(1, "Ana", "ana@example.com", "98900000001");
  const jogo = new Jogo(1, "Corrida", [
    { plataforma: new Plataforma(2, "PC"), precoDiarioCentavos: 500 },
  ]);
  const locacoes: RepositorioDeLocacao = {
    criar: vi.fn(async (nova: Locacao) => new Locacao(nova.cliente, nova.data, 42, nova.itens)),
    adicionarItem: vi.fn(),
    buscarPorId: vi.fn(),
    listar: vi.fn(),
  };
  const servico = new ServicoDeLocacao(
    locacoes,
    { buscarPorId: async (id) => (id === jogo.id ? jogo : null), listar: async () => [jogo] },
    {
      buscarPorId: async (id) => (id === cliente.id ? cliente : null),
      listar: async () => [cliente],
    },
  );
  return { servico, locacoes };
}

describe("ServicoDeLocacao sem HTTP nem banco de dados", () => {
  it("persiste a locação com a data atual e usa o ID atribuído pelo repositório", async () => {
    const { servico, locacoes } = montarServico();
    const agora = new Date("2026-12-13T15:30:00.000Z");
    vi.useFakeTimers().setSystemTime(agora);
    try {
      const salva = await servico.criarLocacao(1, [{ jogoId: 1, plataformaId: 2, dias: 3 }]);
      expect(salva.id).toBe(42);
      expect(salva.data).toEqual(agora);
      expect(salva.calcularCustoTotal()).toBe(1500);
      expect(locacoes.criar).toHaveBeenCalledOnce();
    } finally {
      vi.useRealTimers();
    }
  });

  it("evita gravar uma locação parcial quando o segundo jogo não existe", async () => {
    const { servico, locacoes } = montarServico();
    await expect(
      servico.criarLocacao(1, [
        { jogoId: 1, plataformaId: 2, dias: 3 },
        { jogoId: 99, plataformaId: 2, dias: 1 },
      ]),
    ).rejects.toThrow(NaoEncontrado);
    expect(locacoes.criar).not.toHaveBeenCalled();
  });
});
