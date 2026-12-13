import type { RepositorioDeCliente } from "../../../application/ports/output/repositorio-de-cliente.js";
import { Cliente } from "../../../domain/entities/cliente.js";
import type { Prisma } from "../../../generated/prisma/client.js";

export const camposCliente = { id: true, nome: true, email: true, telefone: true } as const;

export function mapearCliente({ id, nome, email, telefone }: Cliente): Cliente {
  return new Cliente(id, nome, email, telefone);
}

export class RepositorioDeClientePrisma implements RepositorioDeCliente {
  constructor(private readonly prisma: Prisma.TransactionClient) {}

  async buscarPorId(id: number) {
    const cliente = await this.prisma.cliente.findUnique({ where: { id }, select: camposCliente });
    return cliente && mapearCliente(cliente);
  }

  async listar() {
    const clientes = await this.prisma.cliente.findMany({
      select: camposCliente,
      orderBy: { id: "asc" },
    });
    return clientes.map(mapearCliente);
  }
}
