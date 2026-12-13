import type { Cliente } from "../../../domain/entities/cliente.js";

export interface RepositorioDeCliente {
  buscarPorId(id: number): Promise<Cliente | null>;
  listar(): Promise<Cliente[]>;
}
