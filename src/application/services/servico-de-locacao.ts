import { Locacao } from "../../domain/entities/locacao.js";
import { NaoEncontrado } from "../nao-encontrado.js";
import type { DadosItem, LocacaoService } from "../ports/input/locacao-service.js";
import type { RepositorioDeCliente } from "../ports/output/repositorio-de-cliente.js";
import type { RepositorioDeJogo } from "../ports/output/repositorio-de-jogo.js";
import type { RepositorioDeLocacao } from "../ports/output/repositorio-de-locacao.js";

export class ServicoDeLocacao implements LocacaoService {
  constructor(
    private readonly locacoes: RepositorioDeLocacao,
    private readonly jogos: RepositorioDeJogo,
    private readonly clientes: RepositorioDeCliente,
  ) {}

  async criarLocacao(clienteId: number, itens: readonly DadosItem[] = []): Promise<Locacao> {
    const cliente = await this.clientes.buscarPorId(clienteId);
    if (!cliente) throw new NaoEncontrado("Cliente não encontrado.");

    const locacao = new Locacao(cliente);
    for (const item of itens) {
      await this.incluirJogo(locacao, item);
    }
    return this.locacoes.criar(locacao);
  }

  async adicionarJogoALocacao(locacaoId: number, dados: DadosItem): Promise<Locacao> {
    const locacao = await this.buscarLocacao(locacaoId);
    const item = await this.incluirJogo(locacao, dados);
    return this.locacoes.adicionarItem(locacaoId, item);
  }

  private async incluirJogo(locacao: Locacao, dados: DadosItem) {
    const jogo = await this.jogos.buscarPorId(dados.jogoId);
    if (!jogo) throw new NaoEncontrado("Jogo não encontrado.");
    return locacao.adicionarJogo(jogo, dados.plataformaId, dados.dias, dados.quantidade);
  }

  async calcularCustoTotal(locacaoId: number): Promise<number> {
    const locacao = await this.buscarLocacao(locacaoId);
    return locacao.calcularCustoTotal();
  }

  async buscarLocacao(locacaoId: number): Promise<Locacao> {
    const locacao = await this.locacoes.buscarPorId(locacaoId);
    if (!locacao) throw new NaoEncontrado("Locação não encontrada.");
    return locacao;
  }

  listarLocacoes() {
    return this.locacoes.listar();
  }

  listarJogos() {
    return this.jogos.listar();
  }

  listarClientes() {
    return this.clientes.listar();
  }
}
