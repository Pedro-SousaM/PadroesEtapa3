import { randomUUID } from "node:crypto";
import type { GatewayPagamento, Metodo } from "../../application/ports/output/gateway-pagamento.js";
import type { Evento, Observador, TipoEvento } from "../../application/ports/output/observador.js";

export class PagamentoSimulado implements GatewayPagamento {
  async autorizar(valorCentavos: number, metodo: Metodo) {
    if (metodo === "recusar" || valorCentavos <= 0) return null;
    return "SIM-" + randomUUID();
  }
}

export class EmailSimulado implements Observador {
  private readonly assuntos: Record<TipoEvento, string> = {
    reservado: "Sua cópia está reservada por 15 minutos",
    reservaExpirada: "Sua reserva expirou",
    pago: "Pagamento aprovado e locação iniciada",
    vence: "Sua locação termina nas próximas 24 horas",
    devolvido: "Devolução confirmada",
    disponivel: "O jogo que você acompanha está disponível novamente",
  };
  receber(evento: Evento) {
    const referencia = evento.jogoId
      ? "Jogo #" + evento.jogoId + " · Plataforma #" + evento.plataformaId
      : "Locação #" + evento.locacaoId;
    console.info(
      "[E-mail simulado] Cliente #" +
        evento.clienteId +
        " · " +
        this.assuntos[evento.tipo] +
        " · " +
        referencia,
    );
  }
}
