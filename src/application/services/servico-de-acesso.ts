import { validarCadastro, type Cadastro } from "../../domain/cadastro.js";
import { ErroDeDominio } from "../../domain/erro-de-dominio.js";
import { NaoAutorizado } from "../nao-autorizado.js";
import type { AcessoService, SessaoAberta } from "../ports/input/acesso-service.js";
import type { CofreDeSenha } from "../ports/output/cofre-de-senha.js";
import type { RepositorioDeAcesso } from "../ports/output/repositorio-de-acesso.js";

export class ServicoDeAcesso implements AcessoService {
  constructor(
    private readonly repositorio: RepositorioDeAcesso,
    private readonly cofre: CofreDeSenha,
  ) {}

  async cadastrar(bruto: Cadastro): Promise<SessaoAberta> {
    const dados = validarCadastro(bruto);
    if (await this.repositorio.emailEmUso(dados.email)) {
      throw new ErroDeDominio("E-mail já cadastrado.");
    }
    const { senha, ...publico } = dados;
    const cliente = await this.repositorio.criar(publico, await this.cofre.gerar(senha));
    return { token: await this.repositorio.abrirSessao(cliente.id), cliente };
  }

  async entrar(email: string, senha: string): Promise<SessaoAberta> {
    const credencial = await this.repositorio.buscarCredencial(email.trim().toLowerCase());
    const confere = await this.cofre.confere(senha, credencial?.senhaHash ?? "");
    if (!credencial || !confere) throw new NaoAutorizado("E-mail ou senha incorretos.");
    return { token: await this.repositorio.abrirSessao(credencial.cliente.id), cliente: credencial.cliente };
  }

  async atual(token: string) {
    const cliente = await this.repositorio.clienteDaSessao(token);
    if (!cliente) throw new NaoAutorizado("Sessão inválida.");
    return cliente;
  }

  sair(token: string) {
    return this.repositorio.encerrarSessao(token);
  }
}
