import { ErroDeDominio } from "../erro-de-dominio.js";

export class ItemLocacao {
  constructor(
    readonly jogoId: number,
    readonly plataformaId: number,
    readonly precoDiarioCentavos: number,
    readonly dias: number,
    readonly quantidade = 1,
  ) {
    if (!Number.isSafeInteger(dias) || dias < 1) {
      throw new ErroDeDominio("O número de dias deve ser um inteiro positivo.");
    }
    if (!Number.isSafeInteger(quantidade) || quantidade < 1) {
      throw new ErroDeDominio("A quantidade deve ser um inteiro positivo.");
    }
    if (!Number.isSafeInteger(precoDiarioCentavos) || precoDiarioCentavos < 0) {
      throw new ErroDeDominio("A diária deve ser um valor não negativo em centavos.");
    }
    if (!Number.isSafeInteger(this.subtotalCentavos)) {
      throw new ErroDeDominio("O subtotal ultrapassa o limite de precisão.");
    }
  }

  get subtotalCentavos(): number {
    return this.precoDiarioCentavos * this.dias * this.quantidade;
  }
}
