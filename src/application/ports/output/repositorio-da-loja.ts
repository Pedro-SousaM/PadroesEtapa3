import type {
  Interesse,
  Estoque,
  Reserva,
  Versao,
  Avaliacao,
} from "../../../domain/entities/loja.js";
import type { Evento } from "./observador.js";
import type { RepositorioDeLocacao } from "./repositorio-de-locacao.js";
import type { RepositorioDeJogo } from "./repositorio-de-jogo.js";
import type { RepositorioDeCliente } from "./repositorio-de-cliente.js";

export interface Pagamento {
  locacaoId: number;
  valorCentavos: number;
  pagoEm: Date;
  metodo: string;
  comprovante: string;
}
export interface ItemPago extends Versao {
  id: number;
  locacaoId: number;
  quantidade: number;
  dias: number;
  precoDiarioCentavos: number;
  venceEm: Date;
  devolvido: boolean;
}
export interface Historico extends Pagamento {
  itens: ItemPago[];
}
export interface Parecer extends Avaliacao {
  data: Date;
  cliente: { nome: string };
}
export interface Mensagem {
  id: number;
  tipo: string;
  jogoId: number | null;
  plataformaId: number | null;
  locacaoId: number | null;
  data: Date;
  lida: boolean;
}

// Todos os métodos de uma operação compartilham a mesma transação.
export interface DadosDaLoja {
  locacoes: RepositorioDeLocacao;
  jogos: RepositorioDeJogo;
  clientes: RepositorioDeCliente;
  estoque(): Promise<Estoque[]>;
  reservar(dados: Interesse, expiraEm: Date): Promise<Reserva>;
  removerReserva(id: number): Promise<void>;
  reservasVencidas(agora: Date): Promise<Reserva[]>;
  avisos(clienteId?: number): Promise<Interesse[]>;
  alterarAviso(dados: Interesse, ativo: boolean): Promise<void>;
  estaPaga(id: number): Promise<boolean>;
  registrarPagamento(pagamento: Pagamento, prazos: Date[]): Promise<void>;
  historico(clienteId: number): Promise<Historico[]>;
  proximosPrazos(ate: Date): Promise<(ItemPago & { clienteId: number; lembrado: boolean })[]>;
  marcarItem(id: number, acao: "lembrado" | "devolvido"): Promise<void>;
  salvarAvaliacao(dados: Avaliacao): Promise<void>;
  avaliacoes(jogoId?: number): Promise<Parecer[]>;
  notificar(evento: Evento): Promise<void>;
  mensagens(clienteId: number): Promise<Mensagem[]>;
  marcarLidas(clienteId: number): Promise<void>;
}

export interface RepositorioDaLoja {
  executar<T>(acao: (dados: DadosDaLoja) => Promise<T>): Promise<T>;
}
