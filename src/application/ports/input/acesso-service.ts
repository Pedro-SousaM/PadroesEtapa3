import type { Cliente } from "../../../domain/entities/cliente.js";
import type { Cadastro } from "../../../domain/cadastro.js";

export interface SessaoAberta {
  token: string;
  cliente: Cliente;
}

export interface AcessoService {
  cadastrar(dados: Cadastro): Promise<SessaoAberta>;
  entrar(email: string, senha: string): Promise<SessaoAberta>;
  atual(token: string): Promise<Cliente>;
  sair(token: string): Promise<void>;
}
