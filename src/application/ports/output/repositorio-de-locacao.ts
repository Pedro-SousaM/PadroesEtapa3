import type { ItemLocacao } from "../../../domain/entities/item-locacao.js";
import type { Locacao } from "../../../domain/entities/locacao.js";

export interface RepositorioDeLocacao {
  criar(locacao: Locacao): Promise<Locacao>;
  adicionarItem(locacaoId: number, item: ItemLocacao): Promise<Locacao>;
  buscarPorId(id: number): Promise<Locacao | null>;
  listar(): Promise<Locacao[]>;
}
