export type Metodo = "pix" | "cartao" | "recusar";

export interface GatewayPagamento {
  autorizar(valorCentavos: number, metodo: Metodo): Promise<string | null>;
}
