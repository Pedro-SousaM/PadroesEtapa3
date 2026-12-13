import { ErroDeDominio } from "../erro-de-dominio.js";

export interface Versao {
  jogoId: number;
  plataformaId: number;
}
export interface Interesse extends Versao {
  clienteId: number;
}
export interface Reserva extends Interesse {
  id: number;
  expiraEm: Date;
}
export interface Estoque extends Versao {
  estoque: number;
  alugadas: number;
  reservas: Reserva[];
}

export const DIA = 86_400_000;
export const PRAZO_RESERVA = 15 * 60_000;

export function mesmaVersao(a: Versao, b: Versao) {
  return a.jogoId === b.jogoId && a.plataformaId === b.plataformaId;
}

export function disponiveis(oferta: Estoque) {
  return oferta.estoque - oferta.alugadas - oferta.reservas.length;
}

// Cada reserva do próprio cliente dá direito a uma cópia, mesmo se o pedido repetir o jogo.
export function conferirEstoque(
  estoques: Estoque[],
  clienteId: number,
  itens: readonly (Versao & { quantidade: number; dias: number })[],
) {
  const consumidas: Reserva[] = [];
  const restantes = new Map(estoques.map((e) => [e, disponiveis(e)]));
  for (const item of itens) {
    if (item.dias > 365) throw new ErroDeDominio("O prazo máximo é de 365 dias.");
    const oferta = estoques.find((e) => mesmaVersao(e, item));
    if (!oferta) throw new ErroDeDominio("Plataforma indisponível.");
    const reserva = oferta.reservas.find((r) => r.clienteId === clienteId);
    let saldo = restantes.get(oferta)!;
    if (reserva && !consumidas.includes(reserva)) {
      saldo++;
      consumidas.push(reserva);
    }
    if (item.quantidade > saldo) throw new ErroDeDominio("Estoque insuficiente.");
    restantes.set(oferta, saldo - item.quantidade);
  }
  return consumidas;
}

export class Avaliacao {
  readonly comentario: string;
  constructor(
    readonly clienteId: number,
    readonly jogoId: number,
    readonly nota: number,
    comentario: string,
  ) {
    if (!Number.isInteger(nota) || nota < 1 || nota > 5)
      throw new ErroDeDominio("A nota deve ser de 1 a 5.");
    this.comentario = comentario.trim();
    if (this.comentario.length > 500)
      throw new ErroDeDominio("O comentário deve ter até 500 caracteres.");
  }
}

export function conquistas(itens: Versao[]) {
  const medalhas: string[] = [];
  if (itens.length) medalhas.push("primeira");
  if (new Set(itens.map((i) => i.plataformaId)).size >= 2) medalhas.push("multiplataforma");
  if (new Set(itens.map((i) => i.jogoId)).size >= 3) medalhas.push("explorador");
  return medalhas;
}
