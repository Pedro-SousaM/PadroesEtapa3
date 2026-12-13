import {
  DIA,
  PRAZO_RESERVA,
  conferirEstoque,
  conquistas,
  disponiveis,
  mesmaVersao,
  type Avaliacao,
  type Interesse,
} from "../../domain/entities/loja.js";
import { ErroDeDominio } from "../../domain/erro-de-dominio.js";
import { NaoEncontrado } from "../nao-encontrado.js";
import { ServicoDeLocacao } from "./servico-de-locacao.js";
import type { DadosItem } from "../ports/input/locacao-service.js";
import type { LojaService } from "../ports/input/loja-service.js";
import type { DadosDaLoja, RepositorioDaLoja } from "../ports/output/repositorio-da-loja.js";
import type { Evento, Observador } from "../ports/output/observador.js";
import type { GatewayPagamento, Metodo } from "../ports/output/gateway-pagamento.js";

export class ServicoDaLoja implements LojaService {
  constructor(
    private readonly repositorio: RepositorioDaLoja,
    private readonly gateway: GatewayPagamento,
    private readonly observadores: readonly Observador[] = [],
    private readonly relogio = () => new Date(),
  ) {}

  // As mensagens internas são atômicas com a operação. Observadores externos só recebem
  // os eventos depois que o banco confirmou a transação.
  private async executar<T>(
    clienteId: number | null,
    acao: (db: DadosDaLoja, agora: Date, eventos: Evento[]) => Promise<T>,
  ) {
    const eventos: Evento[] = [];
    const resultado = await this.repositorio.executar(async (db) => {
      if (clienteId !== null && !(await db.clientes.buscarPorId(clienteId)))
        throw new NaoEncontrado("Cliente não encontrado.");
      const agora = this.relogio();
      const valor = await acao(db, agora, eventos);
      for (const evento of eventos) await db.notificar(evento);
      return valor;
    });
    for (const evento of eventos)
      for (const observador of this.observadores) observador.receber(evento);
    return resultado;
  }

  private async avisarDisponibilidade(db: DadosDaLoja, eventos: Evento[]) {
    const pedidos = await db.avisos();
    if (!pedidos.length) return;
    const estoque = await db.estoque();
    for (const pedido of pedidos) {
      if (estoque.some((e) => mesmaVersao(e, pedido) && disponiveis(e) > 0)) {
        eventos.push({ ...pedido, tipo: "disponivel" });
        await db.alterarAviso(pedido, false);
      }
    }
  }

  async processarPrazos() {
    await this.executar(null, async (db, agora, eventos) => {
      const vencidas = await db.reservasVencidas(agora);
      for (const { id, clienteId, jogoId, plataformaId } of vencidas) {
        await db.removerReserva(id);
        eventos.push({ tipo: "reservaExpirada", clienteId, jogoId, plataformaId });
      }
      for (const item of await db.proximosPrazos(new Date(agora.getTime() + DIA))) {
        const { id, clienteId, jogoId, plataformaId, locacaoId } = item;
        const venceu = item.venceEm <= agora;
        if (!venceu && item.lembrado) continue;
        await db.marcarItem(id, venceu ? "devolvido" : "lembrado");
        eventos.push({
          tipo: venceu ? "devolvido" : "vence",
          clienteId,
          jogoId,
          plataformaId,
          locacaoId,
        });
      }
      if (eventos.length) await this.avisarDisponibilidade(db, eventos);
    });
  }

  async painel(clienteId: number) {
    await this.processarPrazos();
    return this.executar(clienteId, async (db) => {
      const estoque = await db.estoque();
      const locacoes = await db.historico(clienteId);
      return {
        estoque: estoque.map((e) => ({
          jogoId: e.jogoId,
          plataformaId: e.plataformaId,
          disponiveis: disponiveis(e),
        })),
        reservas: estoque.flatMap((e) => e.reservas.filter((r) => r.clienteId === clienteId)),
        avisos: await db.avisos(clienteId),
        locacoes,
        conquistas: conquistas(locacoes.flatMap((l) => l.itens)),
        notificacoes: await db.mensagens(clienteId),
        avaliacoes: await db.avaliacoes(),
      };
    });
  }

  async reservar(pedido: Interesse) {
    await this.processarPrazos();
    return this.executar(pedido.clienteId, async (db, agora, eventos) => {
      const oferta = (await db.estoque()).find((e) => mesmaVersao(e, pedido));
      if (!oferta) throw new ErroDeDominio("Plataforma indisponível.");
      if (oferta.reservas.some((r) => r.clienteId === pedido.clienteId))
        throw new ErroDeDominio("Você já reservou este jogo.");
      if (disponiveis(oferta) < 1) throw new ErroDeDominio("Estoque insuficiente.");
      const reserva = await db.reservar(pedido, new Date(agora.getTime() + PRAZO_RESERVA));
      eventos.push({ tipo: "reservado", ...pedido });
      return reserva;
    });
  }

  cancelar(clienteId: number, id: number) {
    return this.executar(clienteId, async (db, _, eventos) => {
      const reserva = (await db.estoque())
        .flatMap((e) => e.reservas)
        .find((r) => r.id === id && r.clienteId === clienteId);
      if (!reserva) throw new NaoEncontrado("Reserva não encontrada.");
      await db.removerReserva(id);
      await this.avisarDisponibilidade(db, eventos);
    });
  }

  async avisar(pedido: Interesse, ativo: boolean) {
    await this.processarPrazos();
    await this.executar(pedido.clienteId, async (db) => {
      const oferta = (await db.estoque()).find((e) => mesmaVersao(e, pedido));
      if (!oferta) throw new ErroDeDominio("Plataforma indisponível.");
      if (ativo && disponiveis(oferta) > 0) throw new ErroDeDominio("O jogo já está disponível.");
      await db.alterarAviso(pedido, ativo);
    });
  }

  async pagar(clienteId: number, pedido: DadosItem[] | number, metodo: Metodo) {
    await this.processarPrazos();
    return this.executar(clienteId, async (db, agora, eventos) => {
      const locacoes = new ServicoDeLocacao(db.locacoes, db.jogos, db.clientes);
      const locacao =
        typeof pedido === "number"
          ? await locacoes.buscarLocacao(pedido)
          : await locacoes.criarLocacao(clienteId, pedido);
      const locacaoId = locacao.id!;
      if (locacao.cliente.id !== clienteId) throw new NaoEncontrado("Locação não encontrada.");
      if (await db.estaPaga(locacaoId)) throw new ErroDeDominio("Locação já paga.");
      if (!locacao.itens.length) throw new ErroDeDominio("Adicione pelo menos um jogo.");
      const reservas = conferirEstoque(await db.estoque(), clienteId, locacao.itens);
      const valorCentavos = locacao.calcularCustoTotal();
      if (valorCentavos > 2_147_483_647) throw new ErroDeDominio("Valor acima do limite.");
      const comprovante = await this.gateway.autorizar(valorCentavos, metodo);
      if (!comprovante) throw new ErroDeDominio("Pagamento recusado.");
      const pagamento = { locacaoId, valorCentavos, comprovante, metodo, pagoEm: agora };
      const prazos = locacao.itens.map((i) => new Date(agora.getTime() + i.dias * DIA));
      await db.registrarPagamento(pagamento, prazos);
      for (const reserva of reservas) await db.removerReserva(reserva.id);
      eventos.push({ tipo: "pago", clienteId, locacaoId });
      return pagamento;
    });
  }

  devolver(clienteId: number, itemId: number) {
    return this.executar(clienteId, async (db, _, eventos) => {
      const item = (await db.historico(clienteId))
        .flatMap((l) => l.itens)
        .find((i) => i.id === itemId);
      if (!item || item.devolvido) throw new NaoEncontrado("Item ativo não encontrado.");
      await db.marcarItem(itemId, "devolvido");
      eventos.push({
        tipo: "devolvido",
        clienteId,
        jogoId: item.jogoId,
        plataformaId: item.plataformaId,
        locacaoId: item.locacaoId,
      });
      await this.avisarDisponibilidade(db, eventos);
    });
  }

  avaliar(avaliacao: Avaliacao) {
    return this.executar(avaliacao.clienteId, async (db) => {
      const locacoes = await db.historico(avaliacao.clienteId);
      if (!locacoes.some((l) => l.itens.some((i) => i.jogoId === avaliacao.jogoId)))
        throw new ErroDeDominio("Alugue este jogo antes de avaliar.");
      await db.salvarAvaliacao(avaliacao);
    });
  }

  listarAvaliacoes(jogoId: number) {
    return this.executar(null, async (db) => {
      if (!(await db.jogos.buscarPorId(jogoId))) throw new NaoEncontrado("Jogo não encontrado.");
      return db.avaliacoes(jogoId);
    });
  }

  marcarLidas(clienteId: number) {
    return this.executar(clienteId, (db) => db.marcarLidas(clienteId));
  }
}
