export type TipoEvento =
  | "reservado"
  | "reservaExpirada"
  | "pago"
  | "vence"
  | "devolvido"
  | "disponivel";
export interface Evento {
  clienteId: number;
  tipo: TipoEvento;
  jogoId?: number;
  plataformaId?: number;
  locacaoId?: number;
}
export interface Observador {
  receber(evento: Evento): void;
}
