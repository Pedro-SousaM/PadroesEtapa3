import type { Cliente } from "../../../domain/entities/cliente.js";

export interface NovoCliente {
  nome: string;
  email: string;
  telefone: string;
}

export interface Credencial {
  cliente: Cliente;
  senhaHash: string;
}

export interface RepositorioDeAcesso {
  buscarCredencial(email: string): Promise<Credencial | null>;
  emailEmUso(email: string): Promise<boolean>;
  criar(dados: NovoCliente, senhaHash: string): Promise<Cliente>;
  abrirSessao(clienteId: number): Promise<string>;
  clienteDaSessao(token: string): Promise<Cliente | null>;
  encerrarSessao(token: string): Promise<void>;
}
