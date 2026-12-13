import type { Prisma, PrismaClient } from "../../../generated/prisma/client.js";
import type {
  DadosDaLoja,
  RepositorioDaLoja,
  Pagamento,
} from "../../../application/ports/output/repositorio-da-loja.js";
import type { Evento } from "../../../application/ports/output/observador.js";
import type { Interesse, Avaliacao } from "../../../domain/entities/loja.js";
import { RepositorioDeLocacaoPrisma } from "./repositorio-de-locacao-prisma.js";
import { RepositorioDeJogoPrisma } from "./repositorio-de-jogo-prisma.js";
import { RepositorioDeClientePrisma } from "./repositorio-de-cliente-prisma.js";

export class RepositorioDaLojaPrisma implements RepositorioDaLoja {
  constructor(private readonly prisma: PrismaClient) {}

  executar<T>(acao: (dados: DadosDaLoja) => Promise<T>) {
    return this.prisma.$transaction((tx) => acao(new DadosPrisma(tx)));
  }
}

class DadosPrisma implements DadosDaLoja {
  readonly locacoes: RepositorioDeLocacaoPrisma;
  readonly jogos: RepositorioDeJogoPrisma;
  readonly clientes: RepositorioDeClientePrisma;

  constructor(private readonly db: Prisma.TransactionClient) {
    this.locacoes = new RepositorioDeLocacaoPrisma(db);
    this.jogos = new RepositorioDeJogoPrisma(db);
    this.clientes = new RepositorioDeClientePrisma(db);
  }

  async estoque() {
    const ofertas = await this.db.jogoPlataforma.findMany({
      include: {
        reservas: true,
        itens: {
          where: { devolvido: false, venceEm: { not: null } },
          select: { quantidade: true },
        },
      },
    });
    return ofertas.map(({ jogoId, plataformaId, estoque, reservas, itens }) => ({
      jogoId,
      plataformaId,
      estoque,
      reservas,
      alugadas: itens.reduce((n, i) => n + i.quantidade, 0),
    }));
  }

  reservar(dados: Interesse, expiraEm: Date) {
    return this.db.reserva.create({ data: { ...dados, expiraEm } });
  }

  async removerReserva(id: number) {
    await this.db.reserva.delete({ where: { id } });
  }

  reservasVencidas(agora: Date) {
    return this.db.reserva.findMany({ where: { expiraEm: { lte: agora } } });
  }

  avisos(clienteId?: number) {
    return this.db.aviso.findMany({ where: { clienteId } });
  }

  async alterarAviso(dados: Interesse, ativo: boolean) {
    if (ativo)
      await this.db.aviso.upsert({
        where: { clienteId_jogoId_plataformaId: dados },
        create: dados,
        update: {},
      });
    else await this.db.aviso.deleteMany({ where: dados });
  }

  async estaPaga(locacaoId: number) {
    return (await this.db.pagamento.count({ where: { locacaoId } })) > 0;
  }

  async registrarPagamento(pagamento: Pagamento, prazos: Date[]) {
    await this.db.pagamento.create({ data: pagamento });
    const itens = await this.db.itemLocacao.findMany({
      where: { locacaoId: pagamento.locacaoId },
      orderBy: { id: "asc" },
      select: { id: true },
    });
    for (const [index, { id }] of itens.entries()) {
      await this.db.itemLocacao.update({ where: { id }, data: { venceEm: prazos[index] } });
    }
  }

  async historico(clienteId: number) {
    const registros = await this.db.pagamento.findMany({
      where: { locacao: { clienteId } },
      include: { locacao: { select: { itens: { orderBy: { id: "asc" } } } } },
      orderBy: { pagoEm: "desc" },
    });
    return registros.map(({ locacao, ...pagamento }) => ({
      ...pagamento,
      itens: locacao.itens.map(({ venceEm, ...i }) => ({ ...i, venceEm: venceEm! })),
    }));
  }

  async proximosPrazos(ate: Date) {
    const itens = await this.db.itemLocacao.findMany({
      where: { devolvido: false, venceEm: { lte: ate } },
      include: { locacao: { select: { clienteId: true } } },
    });
    return itens.map(({ locacao, venceEm, ...item }) => ({
      ...item,
      venceEm: venceEm!,
      clienteId: locacao.clienteId,
    }));
  }

  async marcarItem(id: number, acao: "lembrado" | "devolvido") {
    await this.db.itemLocacao.update({ where: { id }, data: { [acao]: true } });
  }

  async salvarAvaliacao(dados: Avaliacao) {
    const { clienteId, jogoId, nota, comentario } = dados;
    await this.db.avaliacao.upsert({
      where: { clienteId_jogoId: { clienteId, jogoId } },
      create: { clienteId, jogoId, nota, comentario },
      update: { nota, comentario },
    });
  }

  avaliacoes(jogoId?: number) {
    return this.db.avaliacao.findMany({
      where: { jogoId },
      include: { cliente: { select: { nome: true } } },
      orderBy: { data: "desc" },
    });
  }

  async notificar(evento: Evento) {
    await this.db.notificacao.create({ data: evento });
  }

  mensagens(clienteId: number) {
    return this.db.notificacao.findMany({ where: { clienteId }, orderBy: { id: "desc" } });
  }

  async marcarLidas(clienteId: number) {
    await this.db.notificacao.updateMany({
      where: { clienteId, lida: false },
      data: { lida: true },
    });
  }
}
