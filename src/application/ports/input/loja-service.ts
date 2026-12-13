import type { DadosItem } from "./locacao-service.js";
import type { Interesse, Avaliacao, Reserva, Versao } from "../../../domain/entities/loja.js";
import type { Historico, Mensagem, Pagamento, Parecer } from "../output/repositorio-da-loja.js";
import type { Metodo } from "../output/gateway-pagamento.js";

export interface Painel {
  estoque: (Versao & { disponiveis: number })[];
  reservas: Reserva[];
  avisos: Interesse[];
  locacoes: Historico[];
  conquistas: string[];
  notificacoes: Mensagem[];
  avaliacoes: Parecer[];
}

export interface LojaService {
  painel(clienteId: number): Promise<Painel>;
  reservar(pedido: Interesse): Promise<Reserva>;
  cancelar(clienteId: number, id: number): Promise<void>;
  avisar(pedido: Interesse, ativo: boolean): Promise<void>;
  pagar(clienteId: number, pedido: DadosItem[] | number, metodo: Metodo): Promise<Pagamento>;
  devolver(clienteId: number, itemId: number): Promise<void>;
  avaliar(avaliacao: Avaliacao): Promise<void>;
  listarAvaliacoes(jogoId: number): Promise<Parecer[]>;
  marcarLidas(clienteId: number): Promise<void>;
  processarPrazos(): Promise<void>;
}
