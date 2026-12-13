import type { Cliente } from "../../../domain/entities/cliente.js";
import type { Jogo } from "../../../domain/entities/jogo.js";
import type { Locacao } from "../../../domain/entities/locacao.js";

export interface DadosItem {
  jogoId: number;
  plataformaId: number;
  dias: number;
  quantidade?: number;
}

export interface LocacaoService {
  criarLocacao(clienteId: number, itens?: readonly DadosItem[]): Promise<Locacao>;
  adicionarJogoALocacao(locacaoId: number, item: DadosItem): Promise<Locacao>;
  calcularCustoTotal(locacaoId: number): Promise<number>;
  buscarLocacao(locacaoId: number): Promise<Locacao>;
  listarLocacoes(): Promise<Locacao[]>;
  listarJogos(): Promise<Jogo[]>;
  listarClientes(): Promise<Cliente[]>;
}
