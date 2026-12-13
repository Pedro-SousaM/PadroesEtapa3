import type { RepositorioDeLocacao } from "../../../application/ports/output/repositorio-de-locacao.js";
import { ItemLocacao } from "../../../domain/entities/item-locacao.js";
import { Locacao } from "../../../domain/entities/locacao.js";
import type { Prisma } from "../../../generated/prisma/client.js";
import { ErroDeDominio } from "../../../domain/erro-de-dominio.js";
import { camposCliente, mapearCliente } from "./repositorio-de-cliente-prisma.js";

const detalhes = {
  cliente: { select: camposCliente },
  itens: { orderBy: { id: "asc" } },
} satisfies Prisma.LocacaoInclude;

type RegistroLocacao = Prisma.LocacaoGetPayload<{ include: typeof detalhes }>;

function mapearLocacao(registro: RegistroLocacao): Locacao {
  const itens = registro.itens.map(
    (i) => new ItemLocacao(i.jogoId, i.plataformaId, i.precoDiarioCentavos, i.dias, i.quantidade),
  );
  return new Locacao(mapearCliente(registro.cliente), registro.data, registro.id, itens);
}

function dadosDoItem(item: ItemLocacao) {
  const { jogoId, plataformaId, precoDiarioCentavos, dias, quantidade } = item;
  return { jogoId, plataformaId, precoDiarioCentavos, dias, quantidade };
}

export class RepositorioDeLocacaoPrisma implements RepositorioDeLocacao {
  constructor(private readonly prisma: Prisma.TransactionClient) {}

  async criar(locacao: Locacao) {
    const registro = await this.prisma.locacao.create({
      data: {
        clienteId: locacao.cliente.id,
        data: locacao.data,
        itens: { create: locacao.itens.map(dadosDoItem) },
      },
      include: detalhes,
    });
    return mapearLocacao(registro);
  }

  async adicionarItem(locacaoId: number, item: ItemLocacao) {
    const registro = await this.prisma.locacao
      .update({
        where: { id: locacaoId, pagamento: null },
        data: { itens: { create: dadosDoItem(item) } },
        include: detalhes,
      })
      .catch((erro) => {
        if (erro.code === "P2025") throw new ErroDeDominio("Locação já paga.");
        throw erro;
      });
    return mapearLocacao(registro);
  }

  async buscarPorId(id: number) {
    const registro = await this.prisma.locacao.findUnique({ where: { id }, include: detalhes });
    return registro && mapearLocacao(registro);
  }

  async listar() {
    const registros = await this.prisma.locacao.findMany({
      include: detalhes,
      orderBy: { id: "desc" },
    });
    return registros.map(mapearLocacao);
  }
}
