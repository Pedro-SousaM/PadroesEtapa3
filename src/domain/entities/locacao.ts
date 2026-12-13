import { ErroDeDominio } from "../erro-de-dominio.js";
import type { Cliente } from "./cliente.js";
import { ItemLocacao } from "./item-locacao.js";
import type { Jogo } from "./jogo.js";

export class Locacao {
  private readonly lista: ItemLocacao[];

  constructor(
    readonly cliente: Cliente,
    readonly data = new Date(),
    readonly id: number | null = null,
    itens: readonly ItemLocacao[] = [],
  ) {
    this.lista = [...itens];
  }

  get itens(): readonly ItemLocacao[] {
    return this.lista;
  }

  adicionarJogo(jogo: Jogo, plataformaId: number, dias: number, quantidade = 1): ItemLocacao {
    const diaria = jogo.precoDiarioPara(plataformaId);
    const item = new ItemLocacao(jogo.id, plataformaId, diaria, dias, quantidade);
    if (!Number.isSafeInteger(this.calcularCustoTotal() + item.subtotalCentavos)) {
      throw new ErroDeDominio("O total ultrapassa o limite de precisão.");
    }
    this.lista.push(item);
    return item;
  }

  calcularCustoTotal(): number {
    return this.lista.reduce((total, item) => total + item.subtotalCentavos, 0);
  }
}
